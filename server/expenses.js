const express = require('express');
const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const Group = require('../models/Group');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Protect all expense routes
router.use(authMiddleware);

// GET /api/expenses/:groupId — List all expenses for a group owned by the logged-in user
router.get('/:groupId', async (req, res) => {
    try {
        const { groupId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(groupId)) {
            return res.status(404).json({ error: 'Group not found' });
        }

        const group = await Group.findOne({ _id: groupId, owner: req.user.id });
        if (!group) {
            return res.status(404).json({ error: 'Group not found' });
        }

        const expenses = await Expense.find({ group: groupId, owner: req.user.id }).sort({ date: -1 });
        res.json(expenses);
    } catch (err) {
        console.error('Get expenses error:', err);
        res.status(500).json({ error: 'Server error fetching expenses' });
    }
});

// POST /api/expenses — Add a new expense to a group owned by the logged-in user
router.post('/', async (req, res) => {
    try {
        const { groupId, description, amount, paidBy, splitAmong, date } = req.body;

        if (!groupId || !mongoose.Types.ObjectId.isValid(groupId)) {
            return res.status(400).json({ error: 'A valid groupId is required' });
        }

        if (!description || !description.trim() || !amount || !paidBy) {
            return res.status(400).json({ error: 'Description, amount, and paidBy are required' });
        }

        const group = await Group.findOne({ _id: groupId, owner: req.user.id });
        if (!group) {
            return res.status(404).json({ error: 'Group not found' });
        }

        const numericAmount = Number(amount);
        if (isNaN(numericAmount) || numericAmount <= 0) {
            return res.status(400).json({ error: 'Amount must be a positive number' });
        }

        const cleanedSplit = Array.isArray(splitAmong) && splitAmong.length > 0
            ? splitAmong.map((m) => m.trim()).filter(Boolean)
            : group.members;

        const expense = await Expense.create({
            group: group._id,
            owner: req.user.id,
            description: description.trim(),
            amount: numericAmount,
            paidBy: paidBy.trim(),
            splitAmong: cleanedSplit,
            date: date ? new Date(date) : Date.now()
        });

        res.status(201).json(expense);
    } catch (err) {
        console.error('Create expense error:', err);
        res.status(500).json({ error: err.message || 'Server error creating expense' });
    }
});

// DELETE /api/expenses/:id — Delete an expense only if owned by req.user
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).json({ error: 'Expense not found' });
        }

        const expense = await Expense.findOneAndDelete({ _id: id, owner: req.user.id });
        if (!expense) {
            return res.status(404).json({ error: 'Expense not found' });
        }

        res.json({ message: 'Expense deleted' });
    } catch (err) {
        console.error('Delete expense error:', err);
        res.status(500).json({ error: 'Server error deleting expense' });
    }
});

module.exports = router;