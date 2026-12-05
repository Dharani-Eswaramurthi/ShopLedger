# Contributing to ShopLedger

Start with the setup in [README.md](README.md) and the module map in [AGENTS.md](AGENTS.md).

## Report a bug

Open a [GitHub issue](https://github.com/Dharani-Eswaramurthi/ShopLedger/issues/new) with the affected screen or API route, the expected and observed result, and steps to reproduce it using demo or synthetic data. Include the Node.js version if the problem concerns setup or runtime behavior. Follow the [security reporting instructions](SECURITY.md) for security concerns.

## Submit a change

1. Keep each pull request focused on one problem.
2. Run `npm ci` and `npm test`. Include reproduction steps or a regression test for behavior changes.
3. In the pull request, describe the fix and the checks you ran. For pricing, stock, or ledger changes, include a synthetic example with the expected values.

Keep customer records, database exports, and credentials out of commits and issue attachments.
