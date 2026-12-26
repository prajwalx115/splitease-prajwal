import { useEffect, useState } from 'react';
import SettleUp from './components/SettleUp';
import './App.css';

const API_BASE = import.meta.env.VITE_API_URL || 'https://spliteasy-api-zlkf.onrender.com';

export default function App() {
    const [token, setToken] = useState(() => localStorage.getItem('token') || '');
    const [isRegister, setIsRegister] = useState(false);

    // Auth form state
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [authError, setAuthError] = useState('');
    const [authLoading, setAuthLoading] = useState(false);

    // Groups & expenses state
    const [groups, setGroups] = useState([]);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // New group form
    const [groupName, setGroupName] = useState('');
    const [membersInput, setMembersInput] = useState('');

    // New expense form
    const [expTitle, setExpTitle] = useState('');
    const [expAmount, setExpAmount] = useState('');
    const [expPaidBy, setExpPaidBy] = useState('');

    // Fetch groups whenever token changes
    useEffect(() => {
        if (!token) {
            setGroups([]);
            setSelectedGroup(null);
            setExpenses([]);
            return;
        }
        fetchGroups();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]);

    // Fetch expenses whenever selected group changes
    useEffect(() => {
        if (!token || !selectedGroup) {
            setExpenses([]);
            return;
        }
        fetchExpenses(selectedGroup._id);
        if (selectedGroup.members?.length > 0) {
            setExpPaidBy(selectedGroup.members[0]);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedGroup]);

    async function apiFetch(path, options = {}) {
        const res = await fetch(`${API_BASE}${path}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                ...(options.headers || {})
            }
        });

        if (res.status === 401) {
            handleLogout();
            throw new Error('Session expired. Please log in again.');
        }

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.message || 'Request failed');
        }
        return data;
    }

    async function handleAuthSubmit(e) {
        e.preventDefault();
        setAuthError('');
        setAuthLoading(true);
        try {
            const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
            const body = isRegister ? { name, email, password } : { email, password };
            const res = await fetch(`${API_BASE}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.message || 'Authentication failed');
            }
            if (!data.token) {
                throw new Error('No token received from server');
            }
            localStorage.setItem('token', data.token);
            setToken(data.token);
            setName('');
            setEmail('');
            setPassword('');
        } catch (err) {
            setAuthError(err.message);
        } finally {
            setAuthLoading(false);
        }
    }

    function handleLogout() {
        localStorage.removeItem('token');
        setToken('');
        setGroups([]);
        setSelectedGroup(null);
        setExpenses([]);
        setError('');
    }

    async function fetchGroups() {
        setLoading(true);
        setError('');
        try {
            const data = await apiFetch('/api/groups');
            setGroups(data);
            if (data.length > 0 && !selectedGroup) {
                setSelectedGroup(data[0]);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleCreateGroup(e) {
        e.preventDefault();
        setError('');
        const members = membersInput
            .split(',')
            .map((m) => m.trim())
            .filter(Boolean);

        if (!groupName.trim()) {
            setError('Group name is required.');
            return;
        }

        try {
            const created = await apiFetch('/api/groups', {
                method: 'POST',
                body: JSON.stringify({ name: groupName.trim(), members })
            });
            setGroups((prev) => [created, ...prev]);
            setSelectedGroup(created);
            setGroupName('');
            setMembersInput('');
        } catch (err) {
            setError(err.message);
        }
    }

    async function handleDeleteGroup(groupId) {
        setError('');
        try {
            await apiFetch(`/api/groups/${groupId}`, { method: 'DELETE' });
            const remaining = groups.filter((g) => g._id !== groupId);
            setGroups(remaining);
            setSelectedGroup(remaining[0] || null);
        } catch (err) {
            setError(err.message);
        }
    }

    async function fetchExpenses(groupId) {
        setLoading(true);
        setError('');
        try {
            const data = await apiFetch(`/api/expenses?groupId=${groupId}`);
            setExpenses(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleAddExpense(e) {
        e.preventDefault();
        if (!selectedGroup) return;
        setError('');

        const amountNum = Number(expAmount);
        if (!expTitle.trim() || !amountNum || amountNum <= 0 || !expPaidBy) {
            setError('Please enter a valid description, amount, and payer.');
            return;
        }

        try {
            const created = await apiFetch('/api/expenses', {
                method: 'POST',
                body: JSON.stringify({
                    group: selectedGroup._id,
                    title: expTitle.trim(),
                    amount: amountNum,
                    paidBy: expPaidBy
                })
            });
            setExpenses((prev) => [created, ...prev]);
            setExpTitle('');
            setExpAmount('');
        } catch (err) {
            setError(err.message);
        }
    }

    async function handleDeleteExpense(expenseId) {
        setError('');
        try {
            await apiFetch(`/api/expenses/${expenseId}`, { method: 'DELETE' });
            setExpenses((prev) => prev.filter((exp) => exp._id !== expenseId));
        } catch (err) {
            setError(err.message);
        }
    }

    // Logged-out view -> Always send to login screen
    if (!token) {
        return (
            <div className="app-container auth-wrapper">
                <div className="card auth-card">
                    <h1>SplitEasy</h1>
                    <p className="subtitle">
                        {isRegister ? 'Create your account' : 'Sign in to manage shared expenses'}
                    </p>

                    {authError && <p className="error-box">{authError}</p>}

                    <form onSubmit={handleAuthSubmit} className="stack-form">
                        {isRegister && (
                            <input
                                type="text"
                                placeholder="Full name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        )}
                        <input
                            type="email"
                            placeholder="Email address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                        <button type="submit" disabled={authLoading}>
                            {authLoading ? 'Please wait...' : isRegister ? 'Register' : 'Login'}
                        </button>
                    </form>

                    <button
                        type="button"
                        className="link-btn"
                        onClick={() => {
                            setIsRegister((v) => !v);
                            setAuthError('');
                        }}
                    >
                        {isRegister ? 'Already have an account? Login' : "Don't have an account? Register"}
                    </button>
                </div>
            </div>
        );
    }

    // Logged-in dashboard view
    return (
        <div className="app-container">
            <header className="topbar">
                <h1>SplitEasy</h1>
                <button type="button" className="secondary-btn" onClick={handleLogout}>
                    Logout
                </button>
            </header>

            {error && <p className="error-box">{error}</p>}

            <main className="layout">
                {/* Sidebar: Groups */}
                <aside className="card">
                    <h2>Groups</h2>
                    <form onSubmit={handleCreateGroup} className="stack-form">
                        <input
                            type="text"
                            placeholder="Group name (e.g., Goa Trip)"
                            value={groupName}
                            onChange={(e) => setGroupName(e.target.value)}
                            required
                        />
                        <input
                            type="text"
                            placeholder="Members (comma separated: Aman, Riya, Karan)"
                            value={membersInput}
                            onChange={(e) => setMembersInput(e.target.value)}
                        />
                        <button type="submit">Create Group</button>
                    </form>

                    {loading && groups.length === 0 ? (
                        <p className="muted">Loading groups...</p>
                    ) : groups.length === 0 ? (
                        <p className="muted">No groups yet. Create one above!</p>
                    ) : (
                        <ul className="group-list">
                            {groups.map((g) => (
                                <li
                                    key={g._id}
                                    className={selectedGroup?._id === g._id ? 'group-item active' : 'group-item'}
                                >
                                    <button
                                        type="button"
                                        className="group-select"
                                        onClick={() => setSelectedGroup(g)}
                                    >
                                        <strong>{g.name}</strong>
                                        <span>{g.members?.join(', ') || 'No members'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="danger-btn"
                                        onClick={() => handleDeleteGroup(g._id)}
                                    >
                                        ×
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </aside>

                {/* Main Panel: Selected Group Details + Expenses + SettleUp */}
                <section className="main-panel">
                    {!selectedGroup ? (
                        <div className="card">
                            <p className="muted">Select or create a group to add expenses and settle up.</p>
                        </div>
                    ) : (
                        <>
                            <div className="card">
                                <h2>{selectedGroup.name}</h2>
                                <p className="subtitle">
                                    Members: {selectedGroup.members?.join(', ') || 'None'}
                                </p>

                                <form onSubmit={handleAddExpense} className="inline-form">
                                    <input
                                        type="text"
                                        placeholder="Expense (e.g., Dinner)"
                                        value={expTitle}
                                        onChange={(e) => setExpTitle(e.target.value)}
                                        required
                                    />
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        placeholder="Amount"
                                        value={expAmount}
                                        onChange={(e) => setExpAmount(e.target.value)}
                                        required
                                    />
                                    <select
                                        value={expPaidBy}
                                        onChange={(e) => setExpPaidBy(e.target.value)}
                                        required
                                    >
                                        <option value="">Paid by...</option>
                                        {(selectedGroup.members || []).map((m) => (
                                            <option key={m} value={m}>
                                                {m}
                                            </option>
                                        ))}
                                    </select>
                                    <button type="submit">Add Expense</button>
                                </form>

                                <h3>Expenses</h3>
                                {loading ? (
                                    <p className="muted">Loading expenses...</p>
                                ) : expenses.length === 0 ? (
                                    <p className="muted">No expenses added yet.</p>
                                ) : (
                                    <ul className="expense-list">
                                        {expenses.map((exp) => (
                                            <li key={exp._id} className="expense-item">
                                                <div>
                                                    <strong>{exp.title || exp.description}</strong>
                                                    <span className="muted"> — paid by {exp.paidBy}</span>
                                                </div>
                                                <div className="expense-right">
                                                    <strong>₹{Number(exp.amount).toFixed(2)}</strong>
                                                    <button
                                                        type="button"
                                                        className="danger-btn"
                                                        onClick={() => handleDeleteExpense(exp._id)}
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            {/* Safely rendered SettleUp component */}
                            <SettleUp groupId={selectedGroup._id} refreshKey={expenses.length} />
                        </>
                    )}
                </section>
            </main>
        </div>
    );
}