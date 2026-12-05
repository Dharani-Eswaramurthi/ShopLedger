# ShopLedger

A Node.js and Express point-of-sale app for shop billing, inventory, coupons, Khata credit, and GST invoices.

## Run locally

1. Copy data/db.example.json to data/db.json if you are setting up a fresh checkout.
2. Run npm install.
3. Run npm start and open http://localhost:3000.

The sample database contains a demo product. The app stores orders, customers, and settlements in the ignored data/db.json file.

Set SHOPLEDGER_ADMIN_KEY in your local environment to enable the admin export route.

See [the architecture diagram](docs/architecture.svg) for the order flow and module layout.
