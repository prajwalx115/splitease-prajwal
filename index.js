require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Expense = require('C:/Internship/Week1 Spliteasy/server/expense.js');
const Person = require('./models/Person');

const app = express();

// Middleware (must come before routes)
app.use(cors());
app.use(express.json());

// Helper: Escape regex special characters for safe case-insensitive lookup
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Basic health-check route
app.get('/', (req, res) => {
    res.send('SplitEasy API is running...');
});

// ==================== PEOPLE ROUTES ====================

// 1. GET /api/people — List all people (200)
app.get('/api/people', async (req, res) => {
    try {
        const people = await Person.find().sort({ name: 1 });
        res.status(200).json(people);
    } catch (err) {
        res.status(500).json({ error: 'Server error fetching people' });
    }
});

// 2. POST /api/people — Add a person (201)
app.post('/api/people', async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ error: 'Person name is required' });
        }

        const trimmedName = name.trim();

        // Case-insensitive duplicate check
        const existingPerson = await Person.findOne({
            name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' }
        });

        if (existingPerson) {
            return res.status(400).json({ error: `${existingPerson.name} already exists` });
        }

        const newPerson = await Person.create({ name: trimmedName });
        res.status(201).json(newPerson);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// 3. DELETE /api/people/:id — Delete a person if they have no expenses (200)
app.delete('/api/people/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).json({ error: 'Person not found' });
        }

        const person = await Person.findById(id);
        if (!person) {
            return res.status(404).json({ error: 'Person not found' });
        }

        // Block deletion if this person has any recorded expenses
        const hasExpenses = await Expense.exists({
            paidBy: { $regex: `^${escapeRegex(person.name)}$`, $options: 'i' }
        });

        if (hasExpenses) {
            return res.status(400).json({
                error: `Cannot delete ${person.name} because they still have recorded expenses`
            });
        }

        await Person.findByIdAndDelete(id);
        res.status(200).json({ message: 'Person deleted successfully', id });
    } catch (err) {
        res.status(500).json({ error: 'Server error deleting person' });
    }
});

// ==================== EXPENSE ROUTES ====================

// 4. GET /api/expenses — List all expenses, newest first (200)
app.get('/api/expenses', async (req, res) => {
    try {
        const expenses = await Expense.find().sort({ date: -1, _id: -1 });
        res.status(200).json(expenses);
    } catch (err) {
        res.status(500).json({ error: 'Server error fetching expenses' });
    }
});

// 5. POST /api/expenses — Add an expense (201)
app.post('/api/expenses', async (req, res) => {
    try {
        const { description, amount, paidBy, date } = req.body;

        if (!description || typeof description !== 'string' || !description.trim()) {
            return res.status(400).json({ error: 'Description is required' });
        }
        if (amount === undefined || typeof amount !== 'number' || amount <= 0) {
            return res.status(400).json({ error: 'Amount must be greater than 0' });
        }
        if (!paidBy || typeof paidBy !== 'string' || !paidBy.trim()) {
            return res.status(400).json({ error: 'paidBy is required' });
        }

        // Cross-collection check: paidBy must match an existing Person
        const validPerson = await Person.findOne({
            name: { $regex: `^${escapeRegex(paidBy.trim())}$`, $options: 'i' }
        });

        if (!validPerson) {
            return res.status(400).json({ error: `Unknown person: "${paidBy.trim()}" does not exist` });
        }

        const newExpense = await Expense.create({
            description: description.trim(),
            amount,
            paidBy: validPerson.name,
            ...(date && { date })
        });

        res.status(201).json(newExpense);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// 6. PUT /api/expenses/:id — Edit an expense (200)
app.put('/api/expenses/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).json({ error: 'Expense not found' });
        }

        const { description, amount, paidBy, date } = req.body;

        if (!description || typeof description !== 'string' || !description.trim()) {
            return res.status(400).json({ error: 'Description is required' });
        }
        if (amount === undefined || typeof amount !== 'number' || amount <= 0) {
            return res.status(400).json({ error: 'Amount must be greater than 0' });
        }
        if (!paidBy || typeof paidBy !== 'string' || !paidBy.trim()) {
            return res.status(400).json({ error: 'paidBy is required' });
        }

        // Cross-collection check: paidBy must match an existing Person
        const validPerson = await Person.findOne({
            name: { $regex: `^${escapeRegex(paidBy.trim())}$`, $options: 'i' }
        });

        if (!validPerson) {
            return res.status(400).json({ error: `Unknown person: "${paidBy.trim()}" does not exist` });
        }

        const updatedExpense = await Expense.findByIdAndUpdate(
            id,
            {
                description: description.trim(),
                amount,
                paidBy: validPerson.name,
                ...(date && { date })
            },
            { new: true, runValidators: true }
        );

        if (!updatedExpense) {
            return res.status(404).json({ error: 'Expense not found' });
        }

        res.status(200).json(updatedExpense);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// 7. DELETE /api/expenses/:id — Delete an expense (200)
app.delete('/api/expenses/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).json({ error: 'Expense not found' });
        }

        const deletedExpense = await Expense.findByIdAndDelete(id);

        if (!deletedExpense) {
            return res.status(404).json({ error: 'Expense not found' });
        }

        res.status(200).json({ message: 'Expense deleted successfully', id });
    } catch (err) {
        res.status(500).json({ error: 'Server error deleting expense' });
    }
});

// Connect to MongoDB Atlas and start server
const PORT = process.env.PORT || 5000;

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log('✅ Connected to MongoDB Atlas');
        app.listen(PORT, () => {
            console.log(`🚀 Server running on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('❌ MongoDB connection error:', err.message);
    });