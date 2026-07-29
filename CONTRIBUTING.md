# Contributing

1. Create a focused branch and keep each commit limited to one concern.
2. Run `npm test`, `npm run lint`, and `npm run typecheck` before requesting review.
3. Run the Rust contract tests when changing `contracts/wage-policy`.
4. Never commit wallet secrets, signed XDR, or production database credentials.
5. Update the deployment manifest and README together when Mainnet evidence changes.

Bug reports should include the route or contract method, input shape, expected result, and a safe
reproduction. Use testnet for new transaction-flow experiments.
