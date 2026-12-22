// Pure business logic for the Expense Tracker.
// Kept separate from the DOM so it can be unit-tested in Node (see tests/logic.test.js)
// and reused in the browser via window.ExpenseLogic.

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ExpenseLogic = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CATEGORIES = ['Food', 'Transport', 'Bills', 'Shopping', 'Education', 'Health', 'Salary', 'Freelance', 'Other'];
  const MAX_AMOUNT = 100000000; // sanity cap: Rs 10 crore per entry

  // Returns { ok: true, value } or { ok: false, errors: { field: message } }
  function validateTransaction(input) {
    const errors = {};
    const description = String((input && input.description) || '').trim();
    const amount = Number(input && input.amount);
    const type = input && input.type;
    const category = input && input.category;
    const date = String((input && input.date) || '').trim();

    if (!description) errors.description = 'Description is required.';
    else if (description.length > 80) errors.description = 'Keep the description under 80 characters.';

    if (!Number.isFinite(amount)) errors.amount = 'Enter a valid amount.';
    else if (amount <= 0) errors.amount = 'Amount must be greater than 0. Use the type to mark income or expense.';
    else if (amount > MAX_AMOUNT) errors.amount = 'Amount looks too large — please check it.';

    if (type !== 'income' && type !== 'expense') errors.type = 'Choose income or expense.';
    if (!CATEGORIES.includes(category)) errors.category = 'Choose a category.';

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
      errors.date = 'Pick a valid date.';
    }

    if (Object.keys(errors).length) return { ok: false, errors };
    return {
      ok: true,
      value: { description, amount: Math.round(amount * 100) / 100, type, category, date },
    };
  }

  // Old version stored { desc, amt } where amt was signed. Convert on load
  // so existing users keep their data instead of losing it on upgrade.
  function migrateLegacy(items, today) {
    if (!Array.isArray(items)) return [];
    return items
      .filter((x) => x && typeof x === 'object')
      .map((x, i) => {
        if (x.description && x.type) return x; // already new format
        const amt = Number(x.amt) || 0;
        return {
          id: 'legacy-' + i,
          description: String(x.desc || 'Untitled').trim() || 'Untitled',
          amount: Math.abs(amt),
          type: amt < 0 ? 'expense' : 'income',
          category: 'Other',
          date: today,
        };
      })
      .filter((x) => x.amount > 0);
  }

  function summarize(items, monthPrefix) {
    let income = 0;
    let expense = 0;
    let monthExpense = 0;
    for (const x of items) {
      if (x.type === 'income') income += x.amount;
      else {
        expense += x.amount;
        if (monthPrefix && x.date.startsWith(monthPrefix)) monthExpense += x.amount;
      }
    }
    const round = (n) => Math.round(n * 100) / 100;
    return { income: round(income), expense: round(expense), balance: round(income - expense), monthExpense: round(monthExpense) };
  }

  function filterTransactions(items, filters) {
    const f = filters || {};
    const query = String(f.query || '').trim().toLowerCase();
    return items
      .filter((x) => !f.type || f.type === 'all' || x.type === f.type)
      .filter((x) => !f.category || f.category === 'all' || x.category === f.category)
      .filter((x) => !query || x.description.toLowerCase().includes(query))
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }

  function escapeCsvCell(value) {
    const s = String(value == null ? '' : value);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function toCsv(items) {
    const rows = [['Date', 'Description', 'Category', 'Type', 'Amount (PKR)']];
    for (const x of items) rows.push([x.date, x.description, x.category, x.type, x.amount]);
    return rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n');
  }

  return { CATEGORIES, MAX_AMOUNT, validateTransaction, migrateLegacy, summarize, filterTransactions, toCsv };
});
