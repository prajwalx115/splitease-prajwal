function round2(num) {
    return Math.round((num + Number.EPSILON) * 100) / 100;
}

function calculateSettlements(members, expenses) {
    if (!Array.isArray(members) || members.length === 0) {
        return { total: 0, sharePerPerson: 0, balances: {}, payments: [] };
    }

    const paid = {};
    for (const m of members) {
        paid[m] = 0;
    }

    let total = 0;
    if (Array.isArray(expenses)) {
        for (const exp of expenses) {
            const amt = Number(exp.amount) || 0;
            if (amt > 0 && exp.paidBy) {
                total += amt;
                paid[exp.paidBy] = (paid[exp.paidBy] || 0) + amt;
            }
        }
    }

    total = round2(total);
    const sharePerPerson = round2(total / members.length);

    const balances = {};
    const debtors = [];
    const creditors = [];

    for (const m of members) {
        const net = round2((paid[m] || 0) - sharePerPerson);
        balances[m] = net;

        if (net < -0.01) {
            debtors.push({ member: m, amount: Math.abs(net) });
        } else if (net > 0.01) {
            creditors.push({ member: m, amount: net });
        }
    }

    // Sort descending so largest debtor pays largest creditor first
    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    const payments = [];
    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {
        const debtor = debtors[i];
        const creditor = creditors[j];
        const amount = round2(Math.min(debtor.amount, creditor.amount));

        if (amount >= 0.01) {
            payments.push({
                from: debtor.member,
                to: creditor.member,
                amount
            });
        }

        debtor.amount = round2(debtor.amount - amount);
        creditor.amount = round2(creditor.amount - amount);

        if (debtor.amount < 0.01) i++;
        if (creditor.amount < 0.01) j++;
    }

    return {
        total,
        sharePerPerson,
        balances,
        payments
    };
}

module.exports = { calculateSettlements, round2 };