const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Group = require('../models/Group');
const Expense = require('../models/Expense');
const { calculateSettlements } = require('../utils/calculateSettlements');

// GET /api/groups - Get all groups owned by the logged-in user
router.get('/', auth, async (req, res) => {
    try {
        const groups = await Group.find({ owner: req.user.id }).sort({ createdAt: -1 });
        res.json(groups);
    } catch (err) {
        console.error('Get groups error:', err);
        res.status(500).json({ message: 'Server error fetching groups' });
    }
});

// POST /api/groups - Create a new group
router.post('/', auth, async (req, res) => {
    try {
        const { name, members } = req.body;
        if (!name || !name.trim()) {
            return res.status(400).json({ message: 'Group name is required' });
        }

        const cleanMembers = Array.isArray(members)
            ? members.map((m) => String(m).trim()).filter(Boolean)
            : [];

        const group = new Group({
            name: name.trim(),
            members: cleanMembers,
            owner: req.user.id
        });

        await group.save();
        res.status(201).json(group);
    } catch (err) {
        console.error('Create group error:', err);
        res.status(500).json({ message: 'Server error creating group' });
    }
});

// GET /api/groups/:id - Get a single group (with ownership check)
router.get('/:id', auth, async (req, res) => {
    try {
        const group = await Group.findOne({ _id: req.params.id, owner: req.user.id });
        if (!group) {
            return res.status(404).json({ message: 'Group not found' });
        }
        res.json(group);
    } catch (err) {
        console.error('Get single group error:', err);
        res.status(500).json({ message: 'Server error fetching group' });
    }
});

// DELETE /api/groups/:id - Delete a group and its expenses
router.delete('/:id', auth, async (req, res) => {
    try {
        const group = await Group.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
        if (!group) {
            return res.status(404).json({ message: 'Group not found' });
        }
        await Expense.deleteMany({ group: group._id });
        res.json({ message: 'Group deleted successfully' });
    } catch (err) {
        console.error('Delete group error:', err);
        res.status(500).json({ message: 'Server error deleting group' });
    }
});

// GET /api/groups/:id/summary - Summary & settlement overview
router.get('/:id/summary', auth, async (req, res) => {
    try {
        const group = await Group.findOne({ _id: req.params.id, owner: req.user.id });
        if (!group) {
            return res.status(404).json({ message: 'Group not found' });
        }

        const expenses = await Expense.find({ group: group._id });
        const result = calculateSettlements(group.members, expenses);
        res.json(result);
    } catch (err) {
        console.error('Summary error:', err);
        res.status(500).json({ message: 'Server error calculating summary' });
    }
});

// GET /api/groups/:id/settlements - Week 4 Settle-up route
router.get('/:id/settlements', auth, async (req, res) => {
    try {
        const group = await Group.findOne({ _id: req.params.id, owner: req.user.id });
        if (!group) {
            return res.status(404).json({ message: 'Group not found' });
        }

        const expenses = await Expense.find({ group: group._id });
        const result = calculateSettlements(group.members, expenses);
        res.json(result);
    } catch (err) {
        console.error('Settlements error:', err);
        res.status(500).json({ message: 'Server error calculating settlements' });
    }
});

module.exports = router;