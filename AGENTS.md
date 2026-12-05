# ShopLedger repository guide

ShopLedger is a CommonJS Node.js and Express POS, inventory, Khata credit ledger, and GST invoicing app. Express serves the browser UI directly.

## Modules

| Path | Responsibility |
| --- | --- |
| `server.js` | Express setup, static files, API routes, and printable invoices. |
| `config.js` | Port, shop details, admin export configuration, GST slabs, and coupons. |
| `routes/` | Product catalog, orders, Khata settlements, pricing preview, and reports. |
| `lib/` | Pricing, tax, invoices, inventory, order dates, ledger, reports, and JSON storage. |
| `public/` | POS, Order History, Customer Khata, and GST Audit screens. |
| `data/db.example.json` | Demo seed for the ignored local database at `data/db.json`. |
| `test/` | Regression tests with synthetic data. |
| `docs/architecture.svg` | Architecture and order creation sequence. |

## Workflows

- Run `npm ci` to install the locked dependencies, `npm start` to serve the app, and `npm test` to run the regression tests.
- Order creation checks the catalog and sellable stock, validates the coupon, and calculates totals. Khata orders charge the credit account. The route then deducts physical stock, saves the order, and appends an audit entry.
- Checkout and invoices both use `pricing.computeTotals()`. It applies coupon rules, allocates discounts to lines, and calculates GST on the rounded taxable amounts. The audit compares the recomputed GST and total with the saved order.
- Order lines retain HSN and price. The order retains aggregate totals. Invoice calculations resolve line rates and coupon rules from current configuration, so rule changes can affect reconciliation of historical orders.
- Order History sorts and filters using normalized calendar dates. The API accepts `DD/MM/YYYY` and `YYYY-MM-DD` bounds and includes both endpoints.
- Checkout totals duplicate product quantities and respects wholesale reservations. Cancellation restores physical stock and reverses a Khata debit once. Settlements update totals and receipts with the same numeric amount.

## Changes and verification

Read the route, library, and browser caller before changing behavior. Use the existing CommonJS conventions and write targeted tests for regressions. Keep business data out of test fixtures and use synthetic records for verification.

The store performs synchronous whole-file JSON writes and keeps the most recent 100 audit entries. Consider the effects of failed writes and concurrent processes before changing persistence.
