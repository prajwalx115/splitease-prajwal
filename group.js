<<<<<<< HEAD
// 1. Fetch the group info created in group-form.html
const rawGroup = localStorage.getItem('spliteasy_group');
if (!rawGroup) {
    window.location.href = 'group-form.html';
}
let savedGroup = JSON.parse(rawGroup);

// 2. State: Members, Extra Expenses & Direct Member Payments
let members = JSON.parse(localStorage.getItem('spliteasy_members')) || [];
let expenses = JSON.parse(localStorage.getItem('spliteasy_expenses')) || [];
let payments = JSON.parse(localStorage.getItem('spliteasy_payments')) || [];

// Default split mode from group-form.html ('fixed' or 'income')
let currentSplitMode = savedGroup.splitMode === 'income' ? 'income' : 'fixed';

// 3. Populate / Refresh Group Box Header
function updateGroupHeaderDisplay() {
    document.getElementById('displayGroupName').textContent = savedGroup.name;
    document.getElementById('navGroupBadge').textContent = savedGroup.name;
    document.getElementById('displayHouseNo').textContent = `Rented House No: ${savedGroup.houseNo}`;
    document.getElementById('displayMonthlyRent').textContent = `₹${Number(savedGroup.monthlyRent).toLocaleString('en-IN')}`;
    document.getElementById('displaySplitMode').textContent =
        savedGroup.splitMode === 'income' ? 'Dynamic (Salary/Pocket Money)' : 'Fixed / Equal Split';
}

updateGroupHeaderDisplay();
setActiveSplitToggle(currentSplitMode);

// 4. Edit Group Modal Controls
const editGroupModal = document.getElementById('editGroupModal');
const editGroupForm = document.getElementById('editGroupForm');

function openEditGroupModal() {
    document.getElementById('editGroupName').value = savedGroup.name || '';
    document.getElementById('editHouseNo').value = savedGroup.houseNo || '';
    document.getElementById('editMonthlyRent').value = savedGroup.monthlyRent || 0;
    document.getElementById('editSplitMode').value = savedGroup.splitMode === 'income' ? 'income' : 'fixed';

    editGroupModal.classList.add('open');
    editGroupModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => document.getElementById('editGroupName').focus(), 50);
}

function closeEditGroupModal() {
    editGroupModal.classList.remove('open');
    editGroupModal.setAttribute('aria-hidden', 'true');
}

document.getElementById('openEditGroupBtn').addEventListener('click', openEditGroupModal);
document.getElementById('closeEditGroupBtn').addEventListener('click', closeEditGroupModal);
document.getElementById('cancelEditGroupBtn').addEventListener('click', closeEditGroupModal);
editGroupModal.addEventListener('click', (e) => {
    if (e.target === editGroupModal) closeEditGroupModal();
});

editGroupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const newName = document.getElementById('editGroupName').value.trim();
    const newHouseNo = document.getElementById('editHouseNo').value.trim();
    const newRent = parseFloat(document.getElementById('editMonthlyRent').value);
    const newSplitMode = document.getElementById('editSplitMode').value;

    if (!newName || !newHouseNo || isNaN(newRent) || newRent < 0) return;

    savedGroup = {
        ...savedGroup,
        name: newName,
        houseNo: newHouseNo,
        monthlyRent: newRent,
        splitMode: newSplitMode
    };

    localStorage.setItem('spliteasy_group', JSON.stringify(savedGroup));
    updateGroupHeaderDisplay();
    setActiveSplitToggle(newSplitMode === 'income' ? 'income' : 'fixed');
    closeEditGroupModal();
    renderAll();
});

// 5. Add Member Modal Controls
const addMemberModal = document.getElementById('addMemberModal');
const modalMemberForm = document.getElementById('modalMemberForm');

function openAddMemberModal() {
    addMemberModal.classList.add('open');
    addMemberModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => document.getElementById('modalMemberName').focus(), 50);
}

function closeAddMemberModal() {
    addMemberModal.classList.remove('open');
    addMemberModal.setAttribute('aria-hidden', 'true');
    modalMemberForm.reset();
}

document.getElementById('closeModalBtn').addEventListener('click', closeAddMemberModal);
document.getElementById('cancelModalBtn').addEventListener('click', closeAddMemberModal);
addMemberModal.addEventListener('click', (e) => {
    if (e.target === addMemberModal) closeAddMemberModal();
});

modalMemberForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('modalMemberName').value.trim();
    const role = document.getElementById('modalMemberRole').value.trim() || 'Member';
    const income = parseFloat(document.getElementById('modalMemberIncome').value) || 0;

    if (!name) return;

    members.push({
        id: 'm' + Date.now(),
        name,
        role,
        income
    });

    closeAddMemberModal();
    renderAll();
});

// 6. Record Payment Modal Controls
const recordPaymentModal = document.getElementById('recordPaymentModal');
const recordPaymentForm = document.getElementById('recordPaymentForm');

function openPaymentModal(memberId, suggestedAmount, expenseId = '', expenseTitle = '') {
    const member = members.find(m => m.id === memberId);
    if (!member) return;

    document.getElementById('payMemberId').value = memberId;
    document.getElementById('payExpenseId').value = expenseId;

    if (expenseId && expenseTitle) {
        document.getElementById('payModalTitle').textContent = `Pay Share — ${member.name}`;
        document.getElementById('payModalSubtitle').textContent =
            `Paying share for "${expenseTitle}" (₹${suggestedAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}).`;
    } else {
        document.getElementById('payModalTitle').textContent = `Record Payment — ${member.name}`;
        document.getElementById('payModalSubtitle').textContent =
            suggestedAmount > 0
                ? `${member.name} currently owes ₹${suggestedAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}.`
                : `Log a payment made by ${member.name}.`;
    }

    const amtInput = document.getElementById('payAmount');
    amtInput.value = suggestedAmount > 0 ? Math.round(suggestedAmount * 100) / 100 : '';

    recordPaymentModal.classList.add('open');
    recordPaymentModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => amtInput.focus(), 50);
}

function closePaymentModal() {
    recordPaymentModal.classList.remove('open');
    recordPaymentModal.setAttribute('aria-hidden', 'true');
    recordPaymentForm.reset();
    document.getElementById('payExpenseId').value = '';
}

document.getElementById('closePayModalBtn').addEventListener('click', closePaymentModal);
document.getElementById('cancelPayModalBtn').addEventListener('click', closePaymentModal);
recordPaymentModal.addEventListener('click', (e) => {
    if (e.target === recordPaymentModal) closePaymentModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (addMemberModal.classList.contains('open')) closeAddMemberModal();
        if (recordPaymentModal.classList.contains('open')) closePaymentModal();
        if (editGroupModal.classList.contains('open')) closeEditGroupModal();
    }
});

recordPaymentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const memberId = document.getElementById('payMemberId').value;
    const expenseId = document.getElementById('payExpenseId').value || null;
    const amount = parseFloat(document.getElementById('payAmount').value);
    const method = document.getElementById('payMethod').value;

    if (!memberId || amount <= 0) return;

    const expObj = expenseId ? expenses.find(ex => ex.id === expenseId) : null;

    payments.push({
        id: 'p' + Date.now(),
        memberId,
        expenseId,
        expenseTitle: expObj ? expObj.title : null,
        amount,
        method
    });

    closePaymentModal();
    renderAll();
});

// Delete Member Handler
function deleteMember(memberId) {
    members = members.filter(m => m.id !== memberId);
    payments = payments.filter(p => p.memberId !== memberId);
    expenses = expenses
        .map(exp => ({
            ...exp,
            participants: exp.participants.filter(pid => pid !== memberId)
        }))
        .filter(exp => exp.participants.length > 0 && (exp.paidBy === 'ALL' || exp.paidBy !== memberId));

    renderAll();
}

// 7. Core Split Math
function calculateExpenseShares(amount, participantIds, mode) {
    const activeMembers = members.filter(m => participantIds.includes(m.id));
    if (activeMembers.length === 0 || amount <= 0) return {};

    const shares = {};
    if (mode === 'income') {
        const totalIncome = activeMembers.reduce((sum, m) => sum + (Number(m.income) || 0), 0);
        if (totalIncome > 0) {
            activeMembers.forEach(m => {
                shares[m.id] = amount * ((Number(m.income) || 0) / totalIncome);
            });
            return shares;
        }
    }
    const equal = amount / activeMembers.length;
    activeMembers.forEach(m => {
        shares[m.id] = equal;
    });
    return shares;
}

function computeBalances() {
    const stats = {};
    const allMemberIds = members.map(m => m.id);
    const monthlyRent = Number(savedGroup.monthlyRent) || 0;
    const rentMode = savedGroup.splitMode === 'income' ? 'income' : 'fixed';

    // Automatically divide group Monthly Rent among all current members
    const rentShares = calculateExpenseShares(monthlyRent, allMemberIds, rentMode);

    members.forEach(m => {
        const autoRentShare = rentShares[m.id] || 0;
        const directPaid = payments
            .filter(p => p.memberId === m.id)
            .reduce((sum, p) => sum + Number(p.amount), 0);

        stats[m.id] = {
            ...m,
            rentShare: autoRentShare,
            paid: directPaid,
            share: autoRentShare,
            net: 0,
            remainingIncome: 0
        };
    });

    // Add extra expenses ONLY to each participant's Share/Owed
    expenses.forEach(exp => {
        const shares = calculateExpenseShares(Number(exp.amount), exp.participants, exp.mode);
        Object.entries(shares).forEach(([memberId, shareAmt]) => {
            if (stats[memberId]) {
                stats[memberId].share += shareAmt;
            }
        });
    });

    // Final Net Balance & Remaining Salary/Pocket Money
    Object.values(stats).forEach(s => {
        s.net = s.paid - s.share;
        s.remainingIncome = (Number(s.income) || 0) - s.share;
    });
    return stats;
}

// 8. Render Functions
function renderAll() {
    localStorage.setItem('spliteasy_members', JSON.stringify(members));
    localStorage.setItem('spliteasy_expenses', JSON.stringify(expenses));
    localStorage.setItem('spliteasy_payments', JSON.stringify(payments));

    const stats = computeBalances();
    const monthlyRent = members.length > 0 ? (Number(savedGroup.monthlyRent) || 0) : 0;
    const extraSpend = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const totalSpend = monthlyRent + extraSpend;

    document.getElementById('displayTotalSpend').textContent = `₹${totalSpend.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
    document.getElementById('displayMemberCount').textContent = members.length;
    document.getElementById('expenseCountBadge').textContent = `${expenses.length} ${expenses.length === 1 ? 'expense' : 'expenses'}`;

    renderOverallChart(stats);
    renderMemberBalances(stats);
    renderFormOptions();
    renderExtraExpensesWithCharts();
    updateLivePreview();
}

function renderOverallChart(stats) {
    const container = document.getElementById('expenseChartContainer');
    const values = Object.values(stats);

    if (values.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); font-size: 0.9rem; text-align: center; padding: 14px 0;">Click the dashed <strong>+</strong> button below to add members—rent will divide automatically and appear here.</p>`;
        return;
    }

    const maxVal = Math.max(...values.map(v => Math.max(v.paid, v.share)), 1);

    container.innerHTML = values.map(v => {
        const paidPct = (v.paid / maxVal) * 100;
        const sharePct = (v.share / maxVal) * 100;
        return `
                    <div class="chart-member-box">
                        <div class="chart-item-header">
                            <span>${escapeHtml(v.name)}</span>
                            <span style="color: var(--text-muted); font-weight: 600; font-size: 0.78rem;">
                                Paid ₹${v.paid.toLocaleString('en-IN', { maximumFractionDigits: 0 })} / Share ₹${v.share.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </span>
                        </div>
                        <div class="chart-bars">
                            <div class="bar-track" title="Total Paid: ₹${v.paid.toFixed(0)}">
                                <div class="bar-fill-paid" style="width: ${paidPct}%"></div>
                            </div>
                            <div class="bar-track" title="Total Share: ₹${v.share.toFixed(0)}">
                                <div class="bar-fill-share" style="width: ${sharePct}%"></div>
                            </div>
                        </div>
                    </div>
                `;
    }).join('');
}

function renderMemberBalances(stats) {
    const container = document.getElementById('memberListContainer');
    if (members.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); font-size: 0.9rem; text-align: center; padding: 12px 0;">No members yet. Click the dashed <strong>+</strong> button on the right to add members!</p>`;
        return;
    }

    container.innerHTML = members.map(m => {
        const s = stats[m.id];
        const netRounded = Math.round(s.net * 100) / 100;
        const owedAmount = netRounded < -0.5 ? Math.abs(netRounded) : 0;

        let badgeClass = 'balance-zero';
        let badgeText = 'Settled ₹0';

        if (netRounded > 0.5) {
            badgeClass = 'balance-pos';
            badgeText = `Gets back ₹${netRounded.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
        } else if (netRounded < -0.5) {
            badgeClass = 'balance-neg';
            badgeText = `Owes ₹${owedAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
        }

        const remSalary = s.remainingIncome;
        const remClass = remSalary >= 0 ? 'safe' : 'low';

        const memberPayments = payments.filter(p => p.memberId === m.id);
        const paymentBadgesHtml = memberPayments.length > 0
            ? `<div class="payment-history-strip">
                        ${memberPayments.map(p => `
                            <span class="payment-pill">✓ Paid ₹${Number(p.amount).toLocaleString('en-IN')}${p.expenseTitle ? ` (${escapeHtml(p.expenseTitle)})` : ''} via ${escapeHtml(p.method)}</span>
                        `).join('')}
                       </div>`
            : '';

        return `
                    <div class="member-item">
                        <div class="member-top-row">
                            <div class="member-left">
                                <div class="avatar">${m.name.charAt(0).toUpperCase()}</div>
                                <div class="member-info">
                                    <h4>${escapeHtml(m.name)} <span style="font-size: 0.72rem; font-weight: 600; color: var(--primary);">• ${escapeHtml(m.role || 'Member')}</span></h4>
                                    <p>Salary/Pocket Money: ₹${Number(m.income).toLocaleString('en-IN')}/mo • Auto Rent: ₹${s.rentShare.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
                                </div>
                            </div>
                            <div class="member-right">
                                <span class="balance-tag ${badgeClass}">${badgeText}</span>
                                <button type="button" class="btn-del-member" onclick="deleteMember('${m.id}')" title="Delete member">&times;</button>
                            </div>
                        </div>

                        <!-- Remaining Salary Box + Mark Paid Button -->
                        <div class="member-finance-grid">
                            <div class="finance-box">
                                <span class="finance-box__label">Total Share / Paid</span>
                                <span class="finance-box__val">₹${s.share.toLocaleString('en-IN', { maximumFractionDigits: 0 })} / ₹${s.paid.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                            </div>
                            <div class="finance-box">
                                <span class="finance-box__label">Remaining Salary / Pocket Money</span>
                                <span class="finance-box__val ${remClass}">₹${remSalary.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                            </div>
                            <button type="button" class="btn-pay-now" onclick="openPaymentModal('${m.id}', ${owedAmount})">
                                + Mark Paid
                            </button>
                        </div>

                        ${paymentBadgesHtml}
                    </div>
                `;
    }).join('');
}

function renderFormOptions() {
    const paidBySelect = document.getElementById('expPaidBy');
    const currentVal = paidBySelect.value;

    if (members.length === 0) {
        paidBySelect.innerHTML = `<option value="" disabled selected>Add members first...</option>`;
    } else {
        const allOption = `<option value="ALL">All</option>`;
        const memberOptions = members.map(m =>
            `<option value="${m.id}">${escapeHtml(m.name)}</option>`
        ).join('');

        paidBySelect.innerHTML = allOption + memberOptions;

        if (currentVal === 'ALL' || members.some(m => m.id === currentVal)) {
            paidBySelect.value = currentVal;
        }
    }

    const checkGrid = document.getElementById('splitCheckboxes');
    const memberTiles = members.map(m => `
                <label class="member-tile checked">
                    <input type="checkbox" value="${m.id}" checked />
                    <div class="member-tile__avatar">${m.name.charAt(0).toUpperCase()}</div>
                    <span class="member-tile__name">${escapeHtml(m.name)}</span>
                    <span class="member-tile__sub">₹${Number(m.income).toLocaleString('en-IN')}</span>
                </label>
            `).join('');

    const dashedAddButton = `
                <button type="button" class="add-member-card-btn" onclick="openAddMemberModal()" title="Add another member">
                    <span class="add-member-card-btn__circle" aria-hidden="true">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="12" y1="5" x2="12" y2="19"></line>
                            <line x1="5" y1="12" x2="19" y2="12"></line>
                        </svg>
                    </span>
                    <span class="add-member-card-btn__label">Add Member</span>
                </button>
            `;

    checkGrid.innerHTML = memberTiles + dashedAddButton;
}

function renderExtraExpensesWithCharts() {
    const container = document.getElementById('expenseListContainer');
    if (expenses.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); font-size: 0.9rem; text-align: center; padding: 12px 0;">Monthly rent is split automatically above. Use the form on the right to add extra expenses—each will generate its own chart here!</p>`;
        return;
    }

    container.innerHTML = expenses.slice().reverse().map(exp => {
        const payer = exp.paidBy === 'ALL'
            ? 'All (Divided Amongst All)'
            : (members.find(m => m.id === exp.paidBy)?.name || 'Unknown');
        const modeLabel = exp.mode === 'income' ? 'Dynamic (By Income)' : 'Equal Split';
        const totalAmount = Number(exp.amount) || 0;
        const shares = calculateExpenseShares(totalAmount, exp.participants, exp.mode);

        const individualChartBars = exp.participants.map(pid => {
            const member = members.find(m => m.id === pid);
            if (!member) return '';
            const shareAmt = shares[pid] || 0;
            const pct = totalAmount > 0 ? (shareAmt / totalAmount) * 100 : 0;

            const paidForThisExp = payments
                .filter(p => p.memberId === pid && p.expenseId === exp.id)
                .reduce((sum, p) => sum + Number(p.amount), 0);
            const remainingForThisExp = Math.max(0, shareAmt - paidForThisExp);
            const isSettled = remainingForThisExp <= 0.5;

            const actionButtonHtml = isSettled
                ? `<span class="mini-paid-tag">✓ Paid</span>`
                : `<button type="button" class="btn-mini-make-paid" onclick="openPaymentModal('${pid}', ${remainingForThisExp}, '${exp.id}', '${escapeJsString(exp.title)}')">Make Paid</button>`;

            return `
                        <div class="mini-bar-row">
                            <div class="mini-bar-meta">
                                <span>${escapeHtml(member.name)}</span>
                                <span class="mini-bar-right">
                                    <span style="color: ${isSettled ? 'var(--green)' : 'var(--primary)'};">
                                        ₹${shareAmt.toLocaleString('en-IN', { maximumFractionDigits: 2 })} (${pct.toFixed(1)}%)
                                    </span>
                                    ${actionButtonHtml}
                                </span>
                            </div>
                            <div class="mini-bar-track">
                                <div class="mini-bar-fill ${isSettled ? 'settled' : ''}" style="width: ${pct}%"></div>
                            </div>
                        </div>
                    `;
        }).join('');

        return `
                    <div class="expense-item">
                        <div class="expense-item-top">
                            <div>
                                <div class="expense-title">${escapeHtml(exp.title)}</div>
                                <div class="expense-sub">Assigned to <strong>${escapeHtml(payer)}</strong> • Split among ${exp.participants.length} members</div>
                                <span class="expense-mode-pill">${modeLabel}</span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div class="expense-amount">₹${totalAmount.toLocaleString('en-IN')}</div>
                                <button class="btn-del-exp" onclick="deleteExpense('${exp.id}')" title="Delete expense">&times;</button>
                            </div>
                        </div>

                        <div class="mini-expense-chart">
                            <div class="mini-chart-title">Expense Split Chart — ${escapeHtml(exp.title)}</div>
                            ${individualChartBars}
                        </div>
                    </div>
                `;
    }).join('');
}

// 9. Interactive Handlers
function setActiveSplitToggle(mode) {
    currentSplitMode = mode;
    document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    updateLivePreview();
}

document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => setActiveSplitToggle(btn.dataset.mode));
});

document.getElementById('splitCheckboxes').addEventListener('change', (e) => {
    if (e.target.type === 'checkbox') {
        e.target.closest('.member-tile').classList.toggle('checked', e.target.checked);
        updateLivePreview();
    }
});

document.getElementById('expAmount').addEventListener('input', updateLivePreview);

function getSelectedParticipants() {
    return Array.from(document.querySelectorAll('#splitCheckboxes input:checked')).map(cb => cb.value);
}

function updateLivePreview() {
    const amount = parseFloat(document.getElementById('expAmount').value) || 0;
    const participantIds = getSelectedParticipants();
    const previewEl = document.getElementById('liveSplitPreview');

    if (amount <= 0 || participantIds.length === 0) {
        previewEl.innerHTML = `<span style="color: var(--text-muted);">Add members and enter an amount above to preview shares.</span>`;
        return;
    }

    const shares = calculateExpenseShares(amount, participantIds, currentSplitMode);
    previewEl.innerHTML = participantIds.map(id => {
        const m = members.find(mem => mem.id === id);
        const share = shares[id] || 0;
        return `
                    <div class="preview-row">
                        <span><strong>${escapeHtml(m.name)}</strong></span>
                        <span style="color: var(--primary); font-weight: 700;">₹${share.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                    </div>
                `;
    }).join('');
}

// Add New Expense
document.getElementById('expenseForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('expTitle').value.trim();
    const amount = parseFloat(document.getElementById('expAmount').value);
    const paidBy = document.getElementById('expPaidBy').value;
    const participants = getSelectedParticipants();

    if (!title || amount <= 0 || !paidBy || participants.length === 0) {
        alert('Please add at least one member, enter an expense description, and a valid amount.');
        return;
    }

    expenses.push({
        id: 'e' + Date.now(),
        title,
        amount,
        paidBy,
        mode: currentSplitMode,
        participants
    });

    document.getElementById('expTitle').value = '';
    document.getElementById('expAmount').value = '';
    renderAll();
});

function deleteExpense(id) {
    expenses = expenses.filter(e => e.id !== id);
    payments = payments.filter(p => p.expenseId !== id);
    renderAll();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function escapeJsString(text) {
    return String(text).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// Initial Render
=======
// 1. Fetch the group info created in group-form.html
const rawGroup = localStorage.getItem('spliteasy_group');
if (!rawGroup) {
    window.location.href = 'group-form.html';
}
let savedGroup = JSON.parse(rawGroup);

// 2. State: Members, Extra Expenses & Direct Member Payments
let members = JSON.parse(localStorage.getItem('spliteasy_members')) || [];
let expenses = JSON.parse(localStorage.getItem('spliteasy_expenses')) || [];
let payments = JSON.parse(localStorage.getItem('spliteasy_payments')) || [];

// Default split mode from group-form.html ('fixed' or 'income')
let currentSplitMode = savedGroup.splitMode === 'income' ? 'income' : 'fixed';

// 3. Populate / Refresh Group Box Header
function updateGroupHeaderDisplay() {
    document.getElementById('displayGroupName').textContent = savedGroup.name;
    document.getElementById('navGroupBadge').textContent = savedGroup.name;
    document.getElementById('displayHouseNo').textContent = `Rented House No: ${savedGroup.houseNo}`;
    document.getElementById('displayMonthlyRent').textContent = `₹${Number(savedGroup.monthlyRent).toLocaleString('en-IN')}`;
    document.getElementById('displaySplitMode').textContent =
        savedGroup.splitMode === 'income' ? 'Dynamic (Salary/Pocket Money)' : 'Fixed / Equal Split';
}

updateGroupHeaderDisplay();
setActiveSplitToggle(currentSplitMode);

// 4. Edit Group Modal Controls
const editGroupModal = document.getElementById('editGroupModal');
const editGroupForm = document.getElementById('editGroupForm');

function openEditGroupModal() {
    document.getElementById('editGroupName').value = savedGroup.name || '';
    document.getElementById('editHouseNo').value = savedGroup.houseNo || '';
    document.getElementById('editMonthlyRent').value = savedGroup.monthlyRent || 0;
    document.getElementById('editSplitMode').value = savedGroup.splitMode === 'income' ? 'income' : 'fixed';

    editGroupModal.classList.add('open');
    editGroupModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => document.getElementById('editGroupName').focus(), 50);
}

function closeEditGroupModal() {
    editGroupModal.classList.remove('open');
    editGroupModal.setAttribute('aria-hidden', 'true');
}

document.getElementById('openEditGroupBtn').addEventListener('click', openEditGroupModal);
document.getElementById('closeEditGroupBtn').addEventListener('click', closeEditGroupModal);
document.getElementById('cancelEditGroupBtn').addEventListener('click', closeEditGroupModal);
editGroupModal.addEventListener('click', (e) => {
    if (e.target === editGroupModal) closeEditGroupModal();
});

editGroupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const newName = document.getElementById('editGroupName').value.trim();
    const newHouseNo = document.getElementById('editHouseNo').value.trim();
    const newRent = parseFloat(document.getElementById('editMonthlyRent').value);
    const newSplitMode = document.getElementById('editSplitMode').value;

    if (!newName || !newHouseNo || isNaN(newRent) || newRent < 0) return;

    savedGroup = {
        ...savedGroup,
        name: newName,
        houseNo: newHouseNo,
        monthlyRent: newRent,
        splitMode: newSplitMode
    };

    localStorage.setItem('spliteasy_group', JSON.stringify(savedGroup));
    updateGroupHeaderDisplay();
    setActiveSplitToggle(newSplitMode === 'income' ? 'income' : 'fixed');
    closeEditGroupModal();
    renderAll();
});

// 5. Add Member Modal Controls
const addMemberModal = document.getElementById('addMemberModal');
const modalMemberForm = document.getElementById('modalMemberForm');

function openAddMemberModal() {
    addMemberModal.classList.add('open');
    addMemberModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => document.getElementById('modalMemberName').focus(), 50);
}

function closeAddMemberModal() {
    addMemberModal.classList.remove('open');
    addMemberModal.setAttribute('aria-hidden', 'true');
    modalMemberForm.reset();
}

document.getElementById('closeModalBtn').addEventListener('click', closeAddMemberModal);
document.getElementById('cancelModalBtn').addEventListener('click', closeAddMemberModal);
addMemberModal.addEventListener('click', (e) => {
    if (e.target === addMemberModal) closeAddMemberModal();
});

modalMemberForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('modalMemberName').value.trim();
    const role = document.getElementById('modalMemberRole').value.trim() || 'Member';
    const income = parseFloat(document.getElementById('modalMemberIncome').value) || 0;

    if (!name) return;

    members.push({
        id: 'm' + Date.now(),
        name,
        role,
        income
    });

    closeAddMemberModal();
    renderAll();
});

// 6. Record Payment Modal Controls
const recordPaymentModal = document.getElementById('recordPaymentModal');
const recordPaymentForm = document.getElementById('recordPaymentForm');

function openPaymentModal(memberId, suggestedAmount, expenseId = '', expenseTitle = '') {
    const member = members.find(m => m.id === memberId);
    if (!member) return;

    document.getElementById('payMemberId').value = memberId;
    document.getElementById('payExpenseId').value = expenseId;

    if (expenseId && expenseTitle) {
        document.getElementById('payModalTitle').textContent = `Pay Share — ${member.name}`;
        document.getElementById('payModalSubtitle').textContent =
            `Paying share for "${expenseTitle}" (₹${suggestedAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}).`;
    } else {
        document.getElementById('payModalTitle').textContent = `Record Payment — ${member.name}`;
        document.getElementById('payModalSubtitle').textContent =
            suggestedAmount > 0
                ? `${member.name} currently owes ₹${suggestedAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}.`
                : `Log a payment made by ${member.name}.`;
    }

    const amtInput = document.getElementById('payAmount');
    amtInput.value = suggestedAmount > 0 ? Math.round(suggestedAmount * 100) / 100 : '';

    recordPaymentModal.classList.add('open');
    recordPaymentModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => amtInput.focus(), 50);
}

function closePaymentModal() {
    recordPaymentModal.classList.remove('open');
    recordPaymentModal.setAttribute('aria-hidden', 'true');
    recordPaymentForm.reset();
    document.getElementById('payExpenseId').value = '';
}

document.getElementById('closePayModalBtn').addEventListener('click', closePaymentModal);
document.getElementById('cancelPayModalBtn').addEventListener('click', closePaymentModal);
recordPaymentModal.addEventListener('click', (e) => {
    if (e.target === recordPaymentModal) closePaymentModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (addMemberModal.classList.contains('open')) closeAddMemberModal();
        if (recordPaymentModal.classList.contains('open')) closePaymentModal();
        if (editGroupModal.classList.contains('open')) closeEditGroupModal();
    }
});

recordPaymentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const memberId = document.getElementById('payMemberId').value;
    const expenseId = document.getElementById('payExpenseId').value || null;
    const amount = parseFloat(document.getElementById('payAmount').value);
    const method = document.getElementById('payMethod').value;

    if (!memberId || amount <= 0) return;

    const expObj = expenseId ? expenses.find(ex => ex.id === expenseId) : null;

    payments.push({
        id: 'p' + Date.now(),
        memberId,
        expenseId,
        expenseTitle: expObj ? expObj.title : null,
        amount,
        method
    });

    closePaymentModal();
    renderAll();
});

// Delete Member Handler
function deleteMember(memberId) {
    members = members.filter(m => m.id !== memberId);
    payments = payments.filter(p => p.memberId !== memberId);
    expenses = expenses
        .map(exp => ({
            ...exp,
            participants: exp.participants.filter(pid => pid !== memberId)
        }))
        .filter(exp => exp.participants.length > 0 && (exp.paidBy === 'ALL' || exp.paidBy !== memberId));

    renderAll();
}

// 7. Core Split Math
function calculateExpenseShares(amount, participantIds, mode) {
    const activeMembers = members.filter(m => participantIds.includes(m.id));
    if (activeMembers.length === 0 || amount <= 0) return {};

    const shares = {};
    if (mode === 'income') {
        const totalIncome = activeMembers.reduce((sum, m) => sum + (Number(m.income) || 0), 0);
        if (totalIncome > 0) {
            activeMembers.forEach(m => {
                shares[m.id] = amount * ((Number(m.income) || 0) / totalIncome);
            });
            return shares;
        }
    }
    const equal = amount / activeMembers.length;
    activeMembers.forEach(m => {
        shares[m.id] = equal;
    });
    return shares;
}

function computeBalances() {
    const stats = {};
    const allMemberIds = members.map(m => m.id);
    const monthlyRent = Number(savedGroup.monthlyRent) || 0;
    const rentMode = savedGroup.splitMode === 'income' ? 'income' : 'fixed';

    // Automatically divide group Monthly Rent among all current members
    const rentShares = calculateExpenseShares(monthlyRent, allMemberIds, rentMode);

    members.forEach(m => {
        const autoRentShare = rentShares[m.id] || 0;
        const directPaid = payments
            .filter(p => p.memberId === m.id)
            .reduce((sum, p) => sum + Number(p.amount), 0);

        stats[m.id] = {
            ...m,
            rentShare: autoRentShare,
            paid: directPaid,
            share: autoRentShare,
            net: 0,
            remainingIncome: 0
        };
    });

    // Add extra expenses ONLY to each participant's Share/Owed
    expenses.forEach(exp => {
        const shares = calculateExpenseShares(Number(exp.amount), exp.participants, exp.mode);
        Object.entries(shares).forEach(([memberId, shareAmt]) => {
            if (stats[memberId]) {
                stats[memberId].share += shareAmt;
            }
        });
    });

    // Final Net Balance & Remaining Salary/Pocket Money
    Object.values(stats).forEach(s => {
        s.net = s.paid - s.share;
        s.remainingIncome = (Number(s.income) || 0) - s.share;
    });
    return stats;
}

// 8. Render Functions
function renderAll() {
    localStorage.setItem('spliteasy_members', JSON.stringify(members));
    localStorage.setItem('spliteasy_expenses', JSON.stringify(expenses));
    localStorage.setItem('spliteasy_payments', JSON.stringify(payments));

    const stats = computeBalances();
    const monthlyRent = members.length > 0 ? (Number(savedGroup.monthlyRent) || 0) : 0;
    const extraSpend = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const totalSpend = monthlyRent + extraSpend;

    document.getElementById('displayTotalSpend').textContent = `₹${totalSpend.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
    document.getElementById('displayMemberCount').textContent = members.length;
    document.getElementById('expenseCountBadge').textContent = `${expenses.length} ${expenses.length === 1 ? 'expense' : 'expenses'}`;

    renderOverallChart(stats);
    renderMemberBalances(stats);
    renderFormOptions();
    renderExtraExpensesWithCharts();
    updateLivePreview();
}

function renderOverallChart(stats) {
    const container = document.getElementById('expenseChartContainer');
    const values = Object.values(stats);

    if (values.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); font-size: 0.9rem; text-align: center; padding: 14px 0;">Click the dashed <strong>+</strong> button below to add members—rent will divide automatically and appear here.</p>`;
        return;
    }

    const maxVal = Math.max(...values.map(v => Math.max(v.paid, v.share)), 1);

    container.innerHTML = values.map(v => {
        const paidPct = (v.paid / maxVal) * 100;
        const sharePct = (v.share / maxVal) * 100;
        return `
                    <div class="chart-member-box">
                        <div class="chart-item-header">
                            <span>${escapeHtml(v.name)}</span>
                            <span style="color: var(--text-muted); font-weight: 600; font-size: 0.78rem;">
                                Paid ₹${v.paid.toLocaleString('en-IN', { maximumFractionDigits: 0 })} / Share ₹${v.share.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </span>
                        </div>
                        <div class="chart-bars">
                            <div class="bar-track" title="Total Paid: ₹${v.paid.toFixed(0)}">
                                <div class="bar-fill-paid" style="width: ${paidPct}%"></div>
                            </div>
                            <div class="bar-track" title="Total Share: ₹${v.share.toFixed(0)}">
                                <div class="bar-fill-share" style="width: ${sharePct}%"></div>
                            </div>
                        </div>
                    </div>
                `;
    }).join('');
}

function renderMemberBalances(stats) {
    const container = document.getElementById('memberListContainer');
    if (members.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); font-size: 0.9rem; text-align: center; padding: 12px 0;">No members yet. Click the dashed <strong>+</strong> button on the right to add members!</p>`;
        return;
    }

    container.innerHTML = members.map(m => {
        const s = stats[m.id];
        const netRounded = Math.round(s.net * 100) / 100;
        const owedAmount = netRounded < -0.5 ? Math.abs(netRounded) : 0;

        let badgeClass = 'balance-zero';
        let badgeText = 'Settled ₹0';

        if (netRounded > 0.5) {
            badgeClass = 'balance-pos';
            badgeText = `Gets back ₹${netRounded.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
        } else if (netRounded < -0.5) {
            badgeClass = 'balance-neg';
            badgeText = `Owes ₹${owedAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
        }

        const remSalary = s.remainingIncome;
        const remClass = remSalary >= 0 ? 'safe' : 'low';

        const memberPayments = payments.filter(p => p.memberId === m.id);
        const paymentBadgesHtml = memberPayments.length > 0
            ? `<div class="payment-history-strip">
                        ${memberPayments.map(p => `
                            <span class="payment-pill">✓ Paid ₹${Number(p.amount).toLocaleString('en-IN')}${p.expenseTitle ? ` (${escapeHtml(p.expenseTitle)})` : ''} via ${escapeHtml(p.method)}</span>
                        `).join('')}
                       </div>`
            : '';

        return `
                    <div class="member-item">
                        <div class="member-top-row">
                            <div class="member-left">
                                <div class="avatar">${m.name.charAt(0).toUpperCase()}</div>
                                <div class="member-info">
                                    <h4>${escapeHtml(m.name)} <span style="font-size: 0.72rem; font-weight: 600; color: var(--primary);">• ${escapeHtml(m.role || 'Member')}</span></h4>
                                    <p>Salary/Pocket Money: ₹${Number(m.income).toLocaleString('en-IN')}/mo • Auto Rent: ₹${s.rentShare.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
                                </div>
                            </div>
                            <div class="member-right">
                                <span class="balance-tag ${badgeClass}">${badgeText}</span>
                                <button type="button" class="btn-del-member" onclick="deleteMember('${m.id}')" title="Delete member">&times;</button>
                            </div>
                        </div>

                        <!-- Remaining Salary Box + Mark Paid Button -->
                        <div class="member-finance-grid">
                            <div class="finance-box">
                                <span class="finance-box__label">Total Share / Paid</span>
                                <span class="finance-box__val">₹${s.share.toLocaleString('en-IN', { maximumFractionDigits: 0 })} / ₹${s.paid.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                            </div>
                            <div class="finance-box">
                                <span class="finance-box__label">Remaining Salary / Pocket Money</span>
                                <span class="finance-box__val ${remClass}">₹${remSalary.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                            </div>
                            <button type="button" class="btn-pay-now" onclick="openPaymentModal('${m.id}', ${owedAmount})">
                                + Mark Paid
                            </button>
                        </div>

                        ${paymentBadgesHtml}
                    </div>
                `;
    }).join('');
}

function renderFormOptions() {
    const paidBySelect = document.getElementById('expPaidBy');
    const currentVal = paidBySelect.value;

    if (members.length === 0) {
        paidBySelect.innerHTML = `<option value="" disabled selected>Add members first...</option>`;
    } else {
        const allOption = `<option value="ALL">All</option>`;
        const memberOptions = members.map(m =>
            `<option value="${m.id}">${escapeHtml(m.name)}</option>`
        ).join('');

        paidBySelect.innerHTML = allOption + memberOptions;

        if (currentVal === 'ALL' || members.some(m => m.id === currentVal)) {
            paidBySelect.value = currentVal;
        }
    }

    const checkGrid = document.getElementById('splitCheckboxes');
    const memberTiles = members.map(m => `
                <label class="member-tile checked">
                    <input type="checkbox" value="${m.id}" checked />
                    <div class="member-tile__avatar">${m.name.charAt(0).toUpperCase()}</div>
                    <span class="member-tile__name">${escapeHtml(m.name)}</span>
                    <span class="member-tile__sub">₹${Number(m.income).toLocaleString('en-IN')}</span>
                </label>
            `).join('');

    const dashedAddButton = `
                <button type="button" class="add-member-card-btn" onclick="openAddMemberModal()" title="Add another member">
                    <span class="add-member-card-btn__circle" aria-hidden="true">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="12" y1="5" x2="12" y2="19"></line>
                            <line x1="5" y1="12" x2="19" y2="12"></line>
                        </svg>
                    </span>
                    <span class="add-member-card-btn__label">Add Member</span>
                </button>
            `;

    checkGrid.innerHTML = memberTiles + dashedAddButton;
}

function renderExtraExpensesWithCharts() {
    const container = document.getElementById('expenseListContainer');
    if (expenses.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); font-size: 0.9rem; text-align: center; padding: 12px 0;">Monthly rent is split automatically above. Use the form on the right to add extra expenses—each will generate its own chart here!</p>`;
        return;
    }

    container.innerHTML = expenses.slice().reverse().map(exp => {
        const payer = exp.paidBy === 'ALL'
            ? 'All (Divided Amongst All)'
            : (members.find(m => m.id === exp.paidBy)?.name || 'Unknown');
        const modeLabel = exp.mode === 'income' ? 'Dynamic (By Income)' : 'Equal Split';
        const totalAmount = Number(exp.amount) || 0;
        const shares = calculateExpenseShares(totalAmount, exp.participants, exp.mode);

        const individualChartBars = exp.participants.map(pid => {
            const member = members.find(m => m.id === pid);
            if (!member) return '';
            const shareAmt = shares[pid] || 0;
            const pct = totalAmount > 0 ? (shareAmt / totalAmount) * 100 : 0;

            const paidForThisExp = payments
                .filter(p => p.memberId === pid && p.expenseId === exp.id)
                .reduce((sum, p) => sum + Number(p.amount), 0);
            const remainingForThisExp = Math.max(0, shareAmt - paidForThisExp);
            const isSettled = remainingForThisExp <= 0.5;

            const actionButtonHtml = isSettled
                ? `<span class="mini-paid-tag">✓ Paid</span>`
                : `<button type="button" class="btn-mini-make-paid" onclick="openPaymentModal('${pid}', ${remainingForThisExp}, '${exp.id}', '${escapeJsString(exp.title)}')">Make Paid</button>`;

            return `
                        <div class="mini-bar-row">
                            <div class="mini-bar-meta">
                                <span>${escapeHtml(member.name)}</span>
                                <span class="mini-bar-right">
                                    <span style="color: ${isSettled ? 'var(--green)' : 'var(--primary)'};">
                                        ₹${shareAmt.toLocaleString('en-IN', { maximumFractionDigits: 2 })} (${pct.toFixed(1)}%)
                                    </span>
                                    ${actionButtonHtml}
                                </span>
                            </div>
                            <div class="mini-bar-track">
                                <div class="mini-bar-fill ${isSettled ? 'settled' : ''}" style="width: ${pct}%"></div>
                            </div>
                        </div>
                    `;
        }).join('');

        return `
                    <div class="expense-item">
                        <div class="expense-item-top">
                            <div>
                                <div class="expense-title">${escapeHtml(exp.title)}</div>
                                <div class="expense-sub">Assigned to <strong>${escapeHtml(payer)}</strong> • Split among ${exp.participants.length} members</div>
                                <span class="expense-mode-pill">${modeLabel}</span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div class="expense-amount">₹${totalAmount.toLocaleString('en-IN')}</div>
                                <button class="btn-del-exp" onclick="deleteExpense('${exp.id}')" title="Delete expense">&times;</button>
                            </div>
                        </div>

                        <div class="mini-expense-chart">
                            <div class="mini-chart-title">Expense Split Chart — ${escapeHtml(exp.title)}</div>
                            ${individualChartBars}
                        </div>
                    </div>
                `;
    }).join('');
}

// 9. Interactive Handlers
function setActiveSplitToggle(mode) {
    currentSplitMode = mode;
    document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    updateLivePreview();
}

document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => setActiveSplitToggle(btn.dataset.mode));
});

document.getElementById('splitCheckboxes').addEventListener('change', (e) => {
    if (e.target.type === 'checkbox') {
        e.target.closest('.member-tile').classList.toggle('checked', e.target.checked);
        updateLivePreview();
    }
});

document.getElementById('expAmount').addEventListener('input', updateLivePreview);

function getSelectedParticipants() {
    return Array.from(document.querySelectorAll('#splitCheckboxes input:checked')).map(cb => cb.value);
}

function updateLivePreview() {
    const amount = parseFloat(document.getElementById('expAmount').value) || 0;
    const participantIds = getSelectedParticipants();
    const previewEl = document.getElementById('liveSplitPreview');

    if (amount <= 0 || participantIds.length === 0) {
        previewEl.innerHTML = `<span style="color: var(--text-muted);">Add members and enter an amount above to preview shares.</span>`;
        return;
    }

    const shares = calculateExpenseShares(amount, participantIds, currentSplitMode);
    previewEl.innerHTML = participantIds.map(id => {
        const m = members.find(mem => mem.id === id);
        const share = shares[id] || 0;
        return `
                    <div class="preview-row">
                        <span><strong>${escapeHtml(m.name)}</strong></span>
                        <span style="color: var(--primary); font-weight: 700;">₹${share.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                    </div>
                `;
    }).join('');
}

// Add New Expense
document.getElementById('expenseForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('expTitle').value.trim();
    const amount = parseFloat(document.getElementById('expAmount').value);
    const paidBy = document.getElementById('expPaidBy').value;
    const participants = getSelectedParticipants();

    if (!title || amount <= 0 || !paidBy || participants.length === 0) {
        alert('Please add at least one member, enter an expense description, and a valid amount.');
        return;
    }

    expenses.push({
        id: 'e' + Date.now(),
        title,
        amount,
        paidBy,
        mode: currentSplitMode,
        participants
    });

    document.getElementById('expTitle').value = '';
    document.getElementById('expAmount').value = '';
    renderAll();
});

function deleteExpense(id) {
    expenses = expenses.filter(e => e.id !== id);
    payments = payments.filter(p => p.expenseId !== id);
    renderAll();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function escapeJsString(text) {
    return String(text).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// Initial Render
>>>>>>> 981f9fb (Complete Week 1: SplitEasy backend, auth, groups, expenses, summary API, and frontend)
renderAll();