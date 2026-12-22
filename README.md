# Expense Tracker

![Cover](https://sohaib3294.github.io/images/expense-tracker.svg)

**Live demo:** https://sohaib3294.github.io/expense-tracker/

A browser-only income and expense tracker. No account, no backend — your data
stays in `localStorage` on your own device.

## Features

- Add **income or expenses** with description, amount, category and date
- **Validation with clear errors** — empty descriptions, zero/negative amounts,
  unknown categories and invalid dates are rejected before saving
- Summary cards: **balance, total income, total expenses, this month's spending**
- **Search and filter** by type and category, newest first
- **Edit and delete** any transaction (delete asks for confirmation)
- **Export to CSV** for spreadsheets, with proper escaping of commas/quotes
- **Safe rendering** — descriptions are inserted with `textContent`, never
  `innerHTML`, so typed markup cannot run as HTML (XSS-safe)
- **Backward compatible** — entries saved by the old signed-amount version
  (`{ desc, amt }`) are migrated automatically instead of being lost
- Amounts formatted as PKR with `Intl.NumberFormat`; responsive, labelled,
  keyboard-focusable controls

## Tech stack

- HTML5 (semantic, accessible labels)
- CSS3 (custom properties, responsive grid)
- Vanilla JavaScript — no framework, no build step
- `localStorage` for persistence

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Page structure |
| `styles.css` | Styling |
| `app.js` | DOM rendering and event handling |
| `logic.js` | Pure business logic: validation, migration, totals, filtering, CSV |
| `logic.test.js` | Node unit tests for `logic.js` |

## How to run

Open `index.html` in a browser — that's it. Or serve the folder:

```bash
npx serve .
```

Run the logic tests (Node 18+):

```bash
node logic.test.js
```

## Concepts learned

- Separating **pure logic from the DOM** so the same code runs in the browser
  and under Node tests
- Form validation as a QA concern: boundary values (0, negative, huge),
  required fields, and error messages a user can act on
- Why `innerHTML` with user input is an XSS hole, and `textContent` is not
- Migrating stored data between app versions instead of breaking existing users
- Array methods (`filter`, `map`, `sort`) and `Intl.NumberFormat` for currency

## Author

**Sohaib bin Naseer** — Frontend Developer & Manual QA Tester, Lahore, Pakistan
GitHub: [@sohaib3294](https://github.com/sohaib3294) · Portfolio: https://sohaib3294.github.io
