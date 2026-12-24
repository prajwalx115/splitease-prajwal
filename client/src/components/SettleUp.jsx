import { useEffect, useState } from 'react';
import './SettleUp.css';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function SettleUp({ groupId, refreshKey }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!groupId) return;

        let cancelled = false;
        async function fetchSettlements() {
            setLoading(true);
            setError('');
            try {
                const token = localStorage.getItem('token');
                const res = await fetch(`${API_BASE}/api/groups/${groupId}/settlements`, {
                    headers: {
                        Authorization: token ? `Bearer ${token}` : ''
                    }
                });

                if (!res.ok) {
                    const errBody = await res.json().catch(() => ({}));
                    throw new Error(errBody.message || 'Failed to load settlements');
                }

                const json = await res.json();
                if (!cancelled) {
                    setData(json);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || 'Something went wrong');
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        fetchSettlements();
        return () => {
            cancelled = true;
        };
    }, [groupId, refreshKey]);

    if (loading) {
        return (
            <section className="settle-card">
                <h3>Settle Up</h3>
                <p className="settle-muted">Calculating settlements...</p>
            </section>
        );
    }

    if (error) {
        return (
            <section className="settle-card">
                <h3>Settle Up</h3>
                <p className="settle-error">{error}</p>
            </section>
        );
    }

    if (!data) return null;

    const { total, sharePerPerson, balances = {}, payments = [] } = data;

    return (
        <section className="settle-card">
            <div className="settle-header">
                <h3>Settle Up</h3>
                <div className="settle-summary">
                    <span>Total: <strong>₹{Number(total).toFixed(2)}</strong></span>
                    <span>Share/person: <strong>₹{Number(sharePerPerson).toFixed(2)}</strong></span>
                </div>
            </div>

            {payments.length === 0 ? (
                <div className="settle-empty">
                    All settled! Nobody owes anything.
                </div>
            ) : (
                <ul className="settle-list">
                    {payments.map((p, idx) => (
                        <li key={`${p.from}-${p.to}-${idx}`} className="settle-item">
                            <span>
                                <strong>{p.from}</strong> pays <strong>{p.to}</strong>
                            </span>
                            <span className="settle-amount">₹{Number(p.amount).toFixed(2)}</span>
                        </li>
                    ))}
                </ul>
            )}

            {Object.keys(balances).length > 0 && (
                <div className="settle-balances">
                    <h4>Member Balances</h4>
                    <div className="balance-grid">
                        {Object.entries(balances).map(([member, amount]) => {
                            const isPositive = amount > 0;
                            const isNegative = amount < 0;
                            return (
                                <div key={member} className="balance-row">
                                    <span>{member}</span>
                                    <span
                                        className={
                                            isPositive
                                                ? 'balance-pos'
                                                : isNegative
                                                    ? 'balance-neg'
                                                    : 'balance-zero'
                                        }
                                    >
                                        {isPositive ? `+₹${amount.toFixed(2)}` : isNegative ? `-₹${Math.abs(amount).toFixed(2)}` : '₹0.00'}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </section>
    );
}