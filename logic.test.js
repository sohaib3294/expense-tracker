// Run with: node logic.test.js
'use strict';
const assert = require('node:assert');
const L = require('./logic.js');

let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log('ok -', name); }

const valid = { description: 'Groceries', amount: '2500', type: 'expense', category: 'Food', date: '2026-12-22' };

check('valid transaction passes and amount is numeric', () => {
  const r = L.validateTransaction(valid);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.value.amount, 2500);
});

check('zero and negative amounts are rejected', () => {
  assert.strictEqual(L.validateTransaction({ ...valid, amount: 0 }).ok, false);
  assert.strictEqual(L.validateTransaction({ ...valid, amount: -500 }).ok, false);
});

check('blank description, bad category and bad date are rejected', () => {
  const r = L.validateTransaction({ description: '  ', amount: 10, type: 'expense', category: 'Nope', date: '22/12/2026' });
  assert.strictEqual(r.ok, false);
  assert.ok(r.errors.description && r.errors.category && r.errors.date);
});

check('legacy signed entries migrate to typed entries, zero rows dropped', () => {
  const out = L.migrateLegacy([{ desc: 'Salary', amt: 50000 }, { desc: 'Bus', amt: -200 }, { desc: 'Zero', amt: 0 }], '2026-12-22');
  assert.strictEqual(out.length, 2);
  assert.deepStrictEqual([out[0].type, out[0].amount], ['income', 50000]);
  assert.deepStrictEqual([out[1].type, out[1].amount], ['expense', 200]);
});

check('summary totals and current-month expense', () => {
  const items = [
    { description: 'Salary', amount: 50000, type: 'income', category: 'Salary', date: '2026-12-01' },
    { description: 'Food', amount: 2500, type: 'expense', category: 'Food', date: '2026-12-22' },
    { description: 'Old bill', amount: 1000, type: 'expense', category: 'Bills', date: '2026-11-15' },
  ];
  assert.deepStrictEqual(L.summarize(items, '2026-12'), { income: 50000, expense: 3500, balance: 46500, monthExpense: 2500 });
});

check('filters combine type, category and search; newest first', () => {
  const items = [
    { description: 'Pizza night', amount: 1800, type: 'expense', category: 'Food', date: '2026-12-20' },
    { description: 'Groceries', amount: 2500, type: 'expense', category: 'Food', date: '2026-12-22' },
    { description: 'Salary', amount: 50000, type: 'income', category: 'Salary', date: '2026-12-21' },
  ];
  const out = L.filterTransactions(items, { type: 'expense', category: 'Food', query: '' });
  assert.deepStrictEqual(out.map((x) => x.description), ['Groceries', 'Pizza night']);
  assert.strictEqual(L.filterTransactions(items, { query: 'pizza' }).length, 1);
});

check('CSV escapes commas and quotes in descriptions', () => {
  const csv = L.toCsv([{ description: 'Tea, "special"', amount: 300, type: 'expense', category: 'Food', date: '2026-12-22' }]);
  assert.ok(csv.includes('"Tea, ""special"""'));
});

console.log('\n' + passed + ' tests passed');
