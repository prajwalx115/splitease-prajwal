const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculateSettlements, round2 } = require('./calculateSettlements');

function assertAllBalancesZero(members, balances, payments) {
    const after = { ...balances };
    for (const p of payments) {
        after[p.from] = round2(after[p.from] + p.amount);
        after[p.to] = round2(after[p.to] - p.amount);
    }
    for (const m of members) {
        assert.ok(
            Math.abs(after[m]) < 0.01,
            `Expected ${m}'s balance to be ~0 after settlements, got ${after[m]}`
        );
    }
}

test('Case 1: Three people (Aman 900, Riya 300, Karan 0)', () => {
    const members = ['Aman', 'Riya', 'Karan'];
    const expenses = [
        { paidBy: 'Aman', amount: 900 },
        { paidBy: 'Riya', amount: 300 }
    ];

    const result = calculateSettlements(members, expenses);

    assert.equal(result.total, 1200);
    assert.equal(result.sharePerPerson, 400);
    assert.deepEqual(result.payments, [
        { from: 'Karan', to: 'Aman', amount: 400 },
        { from: 'Riya', to: 'Aman', amount: 100 }
    ]);
    assertAllBalancesZero(members, result.balances, result.payments);
});

test('Case 2: Four people (A 1000, B 600, C 0, D 0)', () => {
    const members = ['A', 'B', 'C', 'D'];
    const expenses = [
        { paidBy: 'A', amount: 1000 },
        { paidBy: 'B', amount: 600 }
    ];

    const result = calculateSettlements(members, expenses);

    assert.equal(result.total, 1600);
    assert.equal(result.sharePerPerson, 400);
    assert.ok(result.payments.length <= members.length - 1);
    assert.deepEqual(result.balances, { A: 600, B: 200, C: -400, D: -400 });
    assertAllBalancesZero(members, result.balances, result.payments);
});

test('Case 3: Already even', () => {
    const members = ['Aman', 'Riya', 'Karan'];
    const expenses = [
        { paidBy: 'Aman', amount: 300 },
        { paidBy: 'Riya', amount: 300 },
        { paidBy: 'Karan', amount: 300 }
    ];

    const result = calculateSettlements(members, expenses);

    assert.equal(result.total, 900);
    assert.equal(result.sharePerPerson, 300);
    assert.deepEqual(result.payments, []);
    assertAllBalancesZero(members, result.balances, result.payments);
});

test('Case 4: No expenses', () => {
    const members = ['Aman', 'Riya', 'Karan'];
    const result = calculateSettlements(members, []);

    assert.equal(result.total, 0);
    assert.equal(result.sharePerPerson, 0);
    assert.deepEqual(result.payments, []);
    assertAllBalancesZero(members, result.balances, result.payments);
});