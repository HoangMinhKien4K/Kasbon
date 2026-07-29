# Testing

Run the fast application suite:

```bash
npm test
npm run typecheck
npm run lint
```

Run contract tests:

```bash
cargo test --manifest-path contracts/wage-policy/Cargo.toml
```

The contract suite covers a full accrue/draw/repay/close round trip and idempotency constraints.
Use testnet for wallet and RPC integration checks. Mainnet smoke tests must use low values and a
wallet that contains no material funds.
