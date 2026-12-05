# ShopLedger

ShopLedger is a Node.js and Express point-of-sale app for shop billing. It tracks sellable inventory, applies coupons, records Khata customer credit and settlements, and reconciles printable GST invoices with the order ledger.

## Run locally

Use Node.js 22 or 24 LTS and its bundled npm. The frontend is served directly, with no build step.

```sh
git clone https://github.com/Dharani-Eswaramurthi/ShopLedger.git
cd ShopLedger
npm ci
```

Create the local database from the demo fixture on your first run. These commands preserve an existing database.

**PowerShell**

```powershell
if (-not (Test-Path data/db.json)) {
  Copy-Item data/db.example.json data/db.json
}
```

**macOS or Linux**

```sh
test -f data/db.json || cp data/db.example.json data/db.json
```

Run `npm start` and open [http://localhost:3000](http://localhost:3000).

## Try a sale

The demo database starts with one product and no orders or customer accounts.

1. In **New Order (POS)**, add one unit of **Demo Rice** and place a cash order.
2. Open its printable invoice. The subtotal is ₹60.00, GST is ₹3.00, and the total is ₹63.00.
3. In **Order History**, look up the order. In **Inventory & GST Audit**, confirm that the invoice and ledger match.

## Configuration and data

| Setting | Purpose |
| --- | --- |
| `PORT` | Overrides the default server port, `3000`. |
| `SHOPLEDGER_ADMIN_KEY` | Optional server environment variable that enables the admin export. |
| `config.js` | Shop details, HSN tax slabs, coupons, and inventory defaults. |
| `data/db.json` | Local inventory, orders, customer balances, settlements, and audit entries. Git ignores this file. |

Set environment variables in the shell that starts the app. Use sample data when sharing bug reports or running demos. Run the app in a trusted local environment.

## Develop and test

Run `npm test` to check GST reconciliation, order history, settlement math, and stock restoration. The tests use synthetic records in memory.

- [Architecture diagram](docs/architecture.svg)
- [Repository guide](AGENTS.md)
- [Contribution guidelines](CONTRIBUTING.md)
- [Security reporting](SECURITY.md)
- [GitHub Issues](https://github.com/Dharani-Eswaramurthi/ShopLedger/issues) for regular bugs and questions
