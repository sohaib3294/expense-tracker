'use strict';
/* DOM layer only — validation, totals, filtering and CSV live in logic.js.
   User text is rendered with textContent (never innerHTML), so a description
   like "<img onerror=...>" displays as text instead of running as markup. */

const STORAGE_KEY = 'expenses';
const $ = (id) => document.getElementById(id);
const money = new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 2 });
const today = () => new Date().toISOString().slice(0, 10);

let items = load();
let editingId = null;

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return window.ExpenseLogic.migrateLegacy(raw, today());
  } catch {
    return [];
  }
}
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }

function fillCategories() {
  for (const c of window.ExpenseLogic.CATEGORIES) {
    $('category').append(new Option(c, c));
    $('filterCategory').append(new Option(c, c));
  }
}

function render() {
  const s = window.ExpenseLogic.summarize(items, today().slice(0, 7));
  $('balance').textContent = money.format(s.balance);
  $('income').textContent = money.format(s.income);
  $('expense').textContent = money.format(s.expense);
  $('monthExpense').textContent = money.format(s.monthExpense);

  const visible = window.ExpenseLogic.filterTransactions(items, {
    type: $('filterType').value,
    category: $('filterCategory').value,
    query: $('search').value,
  });

  const list = $('list');
  list.replaceChildren();
  for (const x of visible) {
    const li = document.createElement('li');

    const left = document.createElement('div');
    const title = document.createElement('div');
    title.textContent = x.description;
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = x.category + ' · ' + x.date;
    left.append(title, meta);

    const right = document.createElement('div');
    right.className = 'right';
    const amount = document.createElement('span');
    amount.className = 'amount ' + (x.type === 'income' ? 'pos' : 'neg');
    amount.textContent = (x.type === 'income' ? '+' : '−') + money.format(x.amount);
    const edit = document.createElement('button');
    edit.type = 'button'; edit.className = 'ghost'; edit.textContent = 'Edit';
    edit.addEventListener('click', () => startEdit(x.id));
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'ghost'; del.textContent = 'Delete';
    del.addEventListener('click', () => {
      if (confirm('Delete "' + x.description + '"?')) {
        items = items.filter((i) => i.id !== x.id);
        if (editingId === x.id) resetForm();
        save(); render();
      }
    });
    right.append(amount, edit, del);
    li.append(left, right);
    list.append(li);
  }
  $('empty').hidden = visible.length > 0;
}

function resetForm() {
  editingId = null;
  $('form').reset();
  $('date').value = today();
  $('formTitle').textContent = 'Add transaction';
  $('submitBtn').textContent = 'Add transaction';
  $('cancelEdit').hidden = true;
  $('error').hidden = true;
}

function startEdit(id) {
  const x = items.find((i) => i.id === id);
  if (!x) return;
  editingId = id;
  $('description').value = x.description;
  $('amount').value = x.amount;
  $('type').value = x.type;
  $('category').value = x.category;
  $('date').value = x.date;
  $('formTitle').textContent = 'Edit transaction';
  $('submitBtn').textContent = 'Save changes';
  $('cancelEdit').hidden = false;
  $('description').focus();
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  const result = window.ExpenseLogic.validateTransaction({
    description: $('description').value,
    amount: $('amount').value,
    type: $('type').value,
    category: $('category').value,
    date: $('date').value,
  });
  if (!result.ok) {
    $('error').textContent = Object.values(result.errors).join(' ');
    $('error').hidden = false;
    return;
  }
  if (editingId) {
    items = items.map((i) => (i.id === editingId ? { ...result.value, id: editingId } : i));
  } else {
    items.push({ ...result.value, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7) });
  }
  save();
  resetForm();
  render();
});

$('cancelEdit').addEventListener('click', resetForm);
for (const id of ['search', 'filterType', 'filterCategory']) $(id).addEventListener('input', render);

$('exportCsv').addEventListener('click', () => {
  const blob = new Blob([window.ExpenseLogic.toCsv(items)], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'expenses.csv';
  a.click();
  URL.revokeObjectURL(a.href);
});

fillCategories();
resetForm();
save(); // persist migrated legacy data in the new format
render();
