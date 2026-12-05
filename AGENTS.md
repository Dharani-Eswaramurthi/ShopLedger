# ShopLedger repository guide

## Purpose and structure

ShopLedger is a Node.js/Express shop billing application with inventory, coupons,
Khata customer credit accounts, printable HTML invoices, and GST reconciliation.
It uses CommonJS modules and plain browser JavaScript; there is no build step
declared in `package.json`.

- `server.js`: Express setup, static files, `/api` router mounts, and
  `GET /orders/:id/invoice`.
- `config.js`: port, shop details, admin key, tax slabs, coupon rules, and inventory
  settings. Treat credentials and customer records as sensitive.
- `routes/products.js`: product catalog and active coupons.
- `routes/orders.js`: order creation, listing, lookup, and cancellation.
- `routes/customers.js`: customer balances and Khata settlements.
- `routes/reports.js`: dashboard, GST reconciliation, pricing preview, and export.
- `lib/`: business logic and JSON persistence; see the calculation notes below.
- `public/index.html`, `public/css/style.css`, `public/js/app.js`: browser UI.
- `data/db.json`: products, customers, orders, settlements, audit log, and ID counters.
- `docs/architecture.svg`: verified architecture and numbered order flow.

## Working practices

Read the relevant route, library, and browser caller before changing behavior.
Preserve the existing CommonJS style, `var` declarations, and two-space indentation
unless the task calls for a wider migration. Keep changes focused; avoid unrelated
formatting, dependency upgrades, or generated artifacts.

Follow the current user's scope restrictions. Read-only analysis does not authorize
installs, application startup, database changes, or source edits. Do not carry an
earlier task's read-only restriction into a later explicitly authorized edit.

Do not use the supplied `data/db.json` as a test scratchpad. Mutating API calls
rewrite that file, including customer balances and stock. Use a separate fixture or
in-memory object when verification is authorized. Never expose customer details or
the configured admin key unnecessarily in logs or reports.

## Commands and verification

- `npm start` runs `node server.js`; the default port is 3000, overridable with
  `PORT`. Start it only when permitted by the task.
- `npm test` is a placeholder that intentionally exits with failure. Do not report
  it as a working test suite.
- `package.json` declares `express: ^4.17.1` and `body-parser: ^1.19.0`; the supplied
  tree has no lockfile or Node engine requirement. These declarations do not prove
  installed versions or current vulnerability status.

For code changes, choose focused verification for the behavior affected, and state
exactly what was and was not exercised. Avoid installing tooling or running a
server just to document the repository. For SVG changes, preserve standalone SVG,
legible text, and no external fonts or images.

## Order creation and persistence

`public/js/app.js` uses `getSelectedCartItems()` and `post()` to submit
`POST /api/orders`. `server.js` mounts the anonymous `router.post('/orders', ...)`
handler in `routes/orders.js`; there is no named `placeOrder()` function.

The handler reads the database with `store.read()`, resolves catalog products with
`inventory.find()`, checks stock with `inventory.check()`, validates the coupon,
and calls `pricing.computeTotals()`. Khata orders call
`ledger.chargeOrderToKhata()`. It then calls `inventory.reserve()`, `orders.add()`,
`store.appendAudit()`, and `store.write()`, returning HTTP 201 with the saved order.
`orders.add()` uses `dates.today()` and increments `nextOrderId`.

`lib/store.js` performs synchronous whole-file reads and writes. Its
`ensureStructure()` supplies missing collections/counters in memory. There is no
transaction, atomic replacement, or writer lock, and audit history is capped at
100 entries. Consider persistence failures and multi-process writers when changing
mutating operations; do not assume database guarantees.

## Financial calculations: important existing differences

`lib/pricing.js` is the checkout calculation path. `computeTotals()` calculates a
subtotal, gets a coupon discount through `lib/coupons.js`, proportionally allocates
the discount to lines, and applies GST to rounded post-discount line values.
`lib/tax.js` resolves numeric `gstRate`, then an exact HSN mapping, then the default
rate. Its `splitCgstSgst()` uses a rounded half and remainder.

`routes/orders.js` copies HSN and price from catalog products but does not copy
`gstRate`. `orders.add()` stores aggregate subtotal, discount, tax, and total plus
raw order lines; it does not persist the returned pricing line breakdowns or
CGST/SGST amounts.

`lib/invoice.js` currently recalculates figures independently. Its
`computeInvoiceFigures()` ignores HSN, treats a truthy `gstRate` as a percentage,
otherwise uses the default rate, taxes pre-discount amounts, and reads coupons
directly from configuration. Percentage coupons apply to subtotal plus GST, with
no active/minimum/cap checks. These are observed differences, not approved business
rules. Do not assume invoice output matches the stored order or change either
calculation without considering historical orders and the requested scope.

`invoice.render()` displays a total-mismatch warning. `lib/reports.js` calls
`invoice.computeInvoiceFigures()` in `getGstReconciliation()`, comparing both tax
and total against stored figures for non-cancelled orders. `routes/reports.js`
also uses checkout pricing for previews, but its item/quantity handling differs
from order creation. Review both paths when changing checkout validation.

## Other observed pitfalls to check when relevant

- `inventory.check()` rejects quantity equal to sellable stock and does not combine
  duplicate product lines. Confirm the intended last-unit policy before changing it.
- `inventory.reserve()` subtracts physical `stock`; `inventory.release()` instead
  looks up `item.productId` and decreases `reserved`, while saved lines use `id`.
  Review cancellation and Khata reversal together.
- `ledger.recordSettlement()` adds the raw request amount to `totalSettled` before
  numeric conversion of the settlement entry. The UI supplies a string amount.
- `dates.normalizeDateKey()` produces `DD/MM/YYYY`; order filtering and sorting
  compare date strings rather than chronological keys.
- Several UI renderers interpolate record fields into `innerHTML` without escaping.
- Ordinary API/invoice routes have no application authentication middleware; export
  uses a configured key in the query string. Deployment protections are unknown.
- Strict request schemas, status/payment allowlists, and finite numeric checks are
  absent in relevant handlers. Existing coercion is not a validation specification.

These notes document the inspected implementation. Verify the current source and
the team's intended policy before relying on or repairing any behavior.
