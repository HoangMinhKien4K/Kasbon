# Project 025 Testnet runbook

Preparation only: no private key is needed, and the commands below do not
submit transactions. The wallet owner must review and sign assembled XDR.

## Build and inspect

```bash
rustup target add wasm32v1-none
cargo fmt --check --manifest-path contracts/wage-policy/Cargo.toml
cargo test --manifest-path contracts/wage-policy/Cargo.toml
cargo build --manifest-path contracts/wage-policy/Cargo.toml \
  --target wasm32v1-none --release
stellar contract info hash \
  --wasm contracts/wage-policy/target/wasm32v1-none/release/kasbon_wage_policy_contract.wasm
stellar contract info interface \
  --wasm contracts/wage-policy/target/wasm32v1-none/release/kasbon_wage_policy_contract.wasm
```

## Native XLM SAC

```text
Testnet: CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
Mainnet: CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA
```

## Smoke flow

After a separately reviewed deployment, run the functional policy flow:

```text
init_policy -> fund_pool -> register_worker -> accrue -> draw -> repay -> close
```

Verify the draw is limited by accrued wages and `advance_limit`, duplicate draw
and repayment IDs are rejected, and `close` is blocked while a balance remains.

The demo's off-chain employment/identity data is not represented by this
contract. Only the signed employer authorization and on-chain policy state are
covered here.
