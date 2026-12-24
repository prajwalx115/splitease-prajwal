const express = require('express');
const mongoose = require('mongoose');
const Group = require('../models/Group');
const Expense = require('../models/Expense');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Protect all group routes with JWT auth middleware
router.use(authMiddleware);

// GET /api/groups — List only the logged-in user's groups
router.get('/', async (req, res) => {
    try {
        const groups = await Group.find({ owner: req.user.id }).sort({ createdAt: -1 });
        res.json(groups);
    } catch (err) {
        console.error('Get groups error:', err);
        res.status(500).json({ error: 'Server error fetching groups' });
    }
});

// POST /api/groups — Create a new group (2 to 6 unique members)
router.post('/', async (req, res) => {
    try {
        const { name, members } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ error: 'Group name is required' });
        }

        if (!Array.isArray(members)) {
            return res.status(400).json({ error: 'Members must be an array of names' });
        }

        const cleanedMembers = members
            .map((m) => (typeof m === 'string' ? m.trim() : ''))
            .filter(Boolean);

        if (cleanedMembers.length < 2 || cleanedMembers.length > 6) {
            return res.status(400).json({ error: 'A group must have between 2 and 6 members' });
        }

        // Prevent case-insensitive duplicate member names within the same group
        const uniqueLower = new Set(cleanedMembers.map((m) => m.toLowerCase()));
        if (uniqueLower.size !== cleanedMembers.length) {
            return res.status(400).json({ error: 'Member names in a group must be unique' });
        }

        const group = await Group.create({
            name: name.trim(),
            owner: req.user.id,
            members: cleanedMembers
        });

        res.status(201).json(group);
    } catch (err) {
        console.error('Create group error:', err);
        res.status(500).json({ error: err.message || 'Server error creating group' });
    }
});

// DELETE /api/groups/:id — Delete a group (and its expenses) only if owned by req.user
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).json({ error: 'Group not found' });
        }

        // Filter by BOTH _id and owner so another user's group returns 404
        const group = await Group.findOne({ _id: id, owner: req.user.id });
        if (!group) {
            return res.status(404).json({ error: 'Group not found' });
        }

        await Expense.deleteMany({ group: group._id });
        await group.deleteOne();

        res.json({ message: 'Group and its expenses deleted' });
    } catch (err) {
        console.error('Delete group error:', err);
        res.status(500).json({ error: 'Server error deleting group' });
    }
});

// GET /api/groups/:id/summary — Calculate balances & minimal settlements
router.get('/:id/summary', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).json({ error: 'Group not found' });
        }

        const group = await Group.findOne({ _id: id, owner: req.user.id });
        if (!group) {
            return res.status(404).json({ error: 'Group not found' });
        }

        const expenses = await Expense.find({ group: id, owner: req.user.id });

        // Initialize balances for every group member
        const balances = {};
        group.members.forEach((m) => {
            balances[m] = 0;
        });

        let totalSpent = 0;

        expenses.forEach((exp) => {
            totalSpent += exp.amount;
            const splitCount = exp.splitAmong.length;
            if (splitCount === 0) return;

            const share = exp.amount / splitCount;

            // Credit the payer
            balances[exp.paidBy] = (balances[exp.paidBy] || 0) + exp.amount;

            // Debit everyone in the split
            exp.splitAmong.forEach((member) => {
                balances[member] = (balances[member] || 0) - share;
            });
        });

        // Round balances to 2 decimal places
        const roundedBalances = {};
        const debtors = [];
        const creditors = [];

        Object.entries(balances).forEach(([member, amt]) => {
            const rounded = Math.round(amt * 100) / 100;
            roundedBalances[member] = rounded;
            if (rounded < -0.01) debtors.push({ member, amount: -rounded });
            if (rounded > 0.01) creditors.push({ member, amount: rounded });
        });

        // Compute minimal settlement transactions
        const settlements = [];
        let i = 0;
        let j = 0;

        while (i < debtors.length && j < creditors.length) {
            const pay = Math.min(debtors[i].amount, creditors[j].amount);
            settlements.push({
                from: debtors[i].member,
                to: creditors[j].member,
                amount: Math.round(pay * 100) / 100
            });

            debtors[i].amount -= pay;
            creditors[j].amount -= pay;

            if (debtors[i].amount < 0.01) i++;
            if (creditors[j].amount < 0.01) j++;
        }

        res.json({
            groupName: group.name,
            totalSpent: Math.round(totalSpent * 100) / 100,
            expenseCount: expenses.length,
            balances: roundedBalances,
            settlements
        });
    } catch (err) {
        console.error('Summary error:', err);
        res.status(500).json({ error: 'Server error calculating summary' });
    }
});

module.exports = router;