# Kasbon earned-wage policy contract

Minimal Soroban policy contract for earned-wage access using the native XLM
Stellar Asset Contract (SAC) address supplied at initialization.

## Flow

```text
init_policy -> fund_pool -> register_worker -> accrue -> draw -> repay -> close
```

- `init_policy(admin, asset)` configures the policy and asset.
- `fund_pool(funder, amount)` deposits XLM liquidity for advances.
- `register_worker(worker, employer, advance_limit)` creates an active worker
  policy.
- `accrue(worker, amount)` lets the registered employer record earned wages.
- `draw(worker, draw_id, amount)` pays an approved advance from the pool,
  constrained by accrued wages and the worker limit.
- `repay(worker, repayment_id, amount)` returns funds to the pool.
- `close(worker)` closes only after the outstanding balance reaches zero.

Draw and repayment IDs are idempotency keys. Worker, employer, admin, funder,
and claimant actions require the relevant Soroban authorization. The contract
is a local scaffold only; it is not deployed and contains no secrets.

## Local verification

```bash
cargo fmt --check --manifest-path contracts/wage-policy/Cargo.toml
cargo test --offline --manifest-path contracts/wage-policy/Cargo.toml
```

See [`TESTNET_RUNBOOK.md`](TESTNET_RUNBOOK.md) and
[`UNSIGNED_OPS.md`](UNSIGNED_OPS.md) for build-only preparation.
