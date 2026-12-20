const API_BASE = 'http://localhost:5000/api';

function getHeaders() {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
}

export async function apiRequest(endpoint, options = {}) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: { ...getHeaders(), ...options.headers }
    });

    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.error || 'Request failed');
    }
    return data;
}

// Auth
export const loginUser = (email, password) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });

export const registerUser = (name, email, password) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });

// Groups
export const getGroups = () => apiRequest('/groups');
export const createGroup = (name, members) =>
    apiRequest('/groups', { method: 'POST', body: JSON.stringify({ name, members }) });
export const deleteGroup = (id) =>
    apiRequest(`/groups/${id}`, { method: 'DELETE' });
export const getGroupSummary = (id) => apiRequest(`/groups/${id}/summary`);

// Expenses
export const getExpenses = (groupId) => apiRequest(`/expenses/${groupId}`);
export const addExpense = (payload) =>
    apiRequest('/expenses', { method: 'POST', body: JSON.stringify(payload) });
export const deleteExpense = (id) =>
    apiRequest(`/expenses/${id}`, { method: 'DELETE' });