import { useEffect, useState } from 'react';
import './App.css';

const API_BASE = 'https://spliteasy-api-zlkf.onrender.com/api';

function App() {
    const [people, setPeople] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [personName, setPersonName] = useState('');
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [paidBy, setPaidBy] = useState('');
    const [editingId, setEditingId] = useState(null);

    const fetchData = async () => {
        try {
            setError('');
            const [peopleRes, expensesRes] = await Promise.all([
                fetch(`${API_BASE}/people`),
                fetch(`${API_BASE}/expenses`)
            ]);

            const peopleData = await peopleRes.json();
            const expensesData = await expensesRes.json();

            setPeople(peopleData);
            setExpenses(expensesData);

            if (peopleData.length > 0 && !paidBy) {
                setPaidBy(peopleData[0].name);
            }
        } catch (err) {
            setError('Cannot connect to server. Make sure backend is running on port 5000.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAddPerson = async (e) => {
        e.preventDefault();
        if (!personName.trim()) return;

        try {
            setError('');
            const res = await fetch(`${API_BASE}/people`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: personName.trim() })
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'Failed to add person');
                return;
            }

            setPersonName('');
            if (!paidBy) setPaidBy(data.name);
            fetchData();
        } catch (err) {
            setError('Error adding person');
        }
    };

    const handleDeletePerson = async (id) => {
        try {
            setError('');
            const res = await fetch(`${API_BASE}/people/${id}`, {
                method: 'DELETE'
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'Failed to delete person');
                return;
            }

            fetchData();
        } catch (err) {
            setError('Error deleting person');
        }
    };

    const handleSaveExpense = async (e) => {
        e.preventDefault();
        const numericAmount = parseFloat(amount);

        if (!description.trim() || isNaN(numericAmount) || numericAmount <= 0 || !paidBy) {
            setError('Please enter a valid description, positive amount, and payer.');
            return;
        }

        try {
            setError('');
            const url = editingId ? `${API_BASE}/expenses/${editingId}` : `${API_BASE}/expenses`;
            const method = editingId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    description: description.trim(),
                    amount: numericAmount,
                    paidBy
                })
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'Failed to save expense');
                return;
            }

            setDescription('');
            setAmount('');
            setEditingId(null);
            fetchData();
        } catch (err) {
            setError('Error saving expense');
        }
    };

    const startEditExpense = (expense) => {
        setEditingId(expense._id);
        setDescription(expense.description);
        setAmount(expense.amount.toString());
        setPaidBy(expense.paidBy);
        setError('');
    };

    const cancelEdit = () => {
        setEditingId(null);
        setDescription('');
        setAmount('');
        setError('');
    };

    const handleDeleteExpense = async (id) => {
        try {
            setError('');
            const res = await fetch(`${API_BASE}/expenses/${id}`, {
                method: 'DELETE'
            });

            if (!res.ok) {
                const data = await res.json();
                setError(data.error || 'Failed to delete expense');
                return;
            }

            if (editingId === id) cancelEdit();
            fetchData();
        } catch (err) {
            setError('Error deleting expense');
        }
    };

    const totalSpent = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const equalShare = people.length > 0 ? totalSpent / people.length : 0;

    const balances = people.map((person) => {
        const paid = expenses
            .filter((exp) => exp.paidBy.toLowerCase() === person.name.toLowerCase())
            .reduce((sum, exp) => sum + exp.amount, 0);

        return {
            name: person.name,
            paid,
            net: paid - equalShare
        };
    });

    const calculateSettlements = () => {
        const debtors = balances
            .filter((b) => b.net < -0.01)
            .map((b) => ({ name: b.name, amount: -b.net }));
        const creditors = balances
            .filter((b) => b.net > 0.01)
            .map((b) => ({ name: b.name, amount: b.net }));

        const settlements = [];
        let i = 0;
        let j = 0;

        while (i < debtors.length && j < creditors.length) {
            const payAmount = Math.min(debtors[i].amount, creditors[j].amount);
            settlements.push({
                from: debtors[i].name,
                to: creditors[j].name,
                amount: payAmount
            });

            debtors[i].amount -= payAmount;
            creditors[j].amount -= payAmount;

            if (debtors[i].amount < 0.01) i++;
            if (creditors[j].amount < 0.01) j++;
        }

        return settlements;
    };

    const settlements = calculateSettlements();

    if (loading) return <div className="container"><p>Loading SplitEasy...</p></div>;

    return (
        <div className="container">
            <header className="header">
                <h1>SplitEasy</h1>
                <p>Full-Stack Group Expense Tracker &amp; Equal Split Calculator</p>
            </header>

            {error && (
                <div className="error-banner">
                    <span>{error}</span>
                    <button onClick={() => setError('')}>✕</button>
                </div>
            )}

            <section className="summary-grid">
                <div className="summary-card">
                    <span className="label">Total Group Spend</span>
                    <h2>₹{totalSpent.toFixed(2)}</h2>
                </div>
                <div className="summary-card">
                    <span className="label">Members</span>
                    <h2>{people.length}</h2>
                </div>
                <div className="summary-card">
                    <span className="label">Equal Share / Person</span>
                    <h2>₹{equalShare.toFixed(2)}</h2>
                </div>
            </section>

            <div className="main-grid">
                <div className="column">
                    <div className="card">
                        <h3>1. Group Members</h3>
                        <form onSubmit={handleAddPerson} className="inline-form">
                            <input
                                type="text"
                                placeholder="Enter member name..."
                                value={personName}
                                onChange={(e) => setPersonName(e.target.value)}
                            />
                            <button type="submit" className="btn-primary">Add</button>
                        </form>

                        {people.length === 0 ? (
                            <p className="muted">No members yet. Add someone to start splitting!</p>
                        ) : (
                            <ul className="list">
                                {people.map((person) => (
                                    <li key={person._id} className="list-item">
                                        <span>{person.name}</span>
                                        <button
                                            onClick={() => handleDeletePerson(person._id)}
                                            className="btn-danger-sm"
                                            title="Remove member"
                                        >
                                            Remove
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="card">
                        <h3>2. Member Balances</h3>
                        {balances.length === 0 ? (
                            <p className="muted">Add members to view balances.</p>
                        ) : (
                            <ul className="list">
                                {balances.map((b) => (
                                    <li key={b.name} className="list-item">
                                        <div>
                                            <strong>{b.name}</strong>
                                            <div className="subtext">Paid: ₹{b.paid.toFixed(2)}</div>
                                        </div>
                                        <span className={b.net >= 0 ? 'badge-positive' : 'badge-negative'}>
                                            {b.net >= 0
                                                ? `Gets ₹${b.net.toFixed(2)}`
                                                : `Owes ₹${Math.abs(b.net).toFixed(2)}`}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="card">
                        <h3>3. How to Settle Up</h3>
                        {settlements.length === 0 ? (
                            <p className="muted">All settled up!</p>
                        ) : (
                            <ul className="list">
                                {settlements.map((s, idx) => (
                                    <li key={idx} className="list-item settlement-row">
                                        <span>
                                            <strong>{s.from}</strong> pays <strong>{s.to}</strong>
                                        </span>
                                        <span className="amount-tag">₹{s.amount.toFixed(2)}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                <div className="column">
                    <div className="card">
                        <h3>{editingId ? 'Edit Expense' : 'Add New Expense'}</h3>
                        <form onSubmit={handleSaveExpense} className="stack-form">
                            <input
                                type="text"
                                placeholder="Description (e.g., Dinner, Cab, Groceries)"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            />
                            <input
                                type="number"
                                step="0.01"
                                placeholder="Amount (₹)"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                            />
                            <select
                                value={paidBy}
                                onChange={(e) => setPaidBy(e.target.value)}
                                disabled={people.length === 0}
                            >
                                {people.length === 0 ? (
                                    <option value="">Add a member first</option>
                                ) : (
                                    people.map((p) => (
                                        <option key={p._id} value={p.name}>
                                            Paid by {p.name}
                                        </option>
                                    ))
                                )}
                            </select>

                            <div className="form-actions">
                                <button
                                    type="submit"
                                    className="btn-primary"
                                    disabled={people.length === 0}
                                >
                                    {editingId ? 'Update Expense' : 'Add Expense'}
                                </button>
                                {editingId && (
                                    <button type="button" onClick={cancelEdit} className="btn-secondary">
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>

                    <div className="card">
                        <h3>Expense History ({expenses.length})</h3>
                        {expenses.length === 0 ? (
                            <p className="muted">No expenses recorded yet.</p>
                        ) : (
                            <ul className="list">
                                {expenses.map((exp) => (
                                    <li key={exp._id} className="list-item expense-item">
                                        <div>
                                            <strong>{exp.description}</strong>
                                            <div className="subtext">
                                                Paid by <strong>{exp.paidBy}</strong> •{' '}
                                                {new Date(exp.date).toLocaleDateString('en-IN', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric'
                                                })}
                                            </div>
                                        </div>
                                        <div className="expense-right">
                                            <span className="amount-tag">₹{exp.amount.toFixed(2)}</span>
                                            <div className="action-btns">
                                                <button
                                                    onClick={() => startEditExpense(exp)}
                                                    className="btn-edit-sm"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteExpense(exp._id)}
                                                    className="btn-danger-sm"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
export default App;