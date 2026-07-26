# Mainnet readiness

## Intended contract state

This app intends to release earned-wage advances in USDC through a Soroban settlement flow, followed by an off-ramp. Release and cash-out status must be backed by real provider/chain evidence rather than a database mutation.

## Current evidence

- Stellar SDK and testnet network configuration are present.
- `src/server/service/ewa.service.ts` creates a random fake 64-character hash and immediately marks an advance `released`; cash-out then changes only the database state and creates a local MoneyGram reference.
- `scripts/seed-demo.ts` inserts released/cashed-out records and placeholder hash payloads.
- No Soroban contract source, deployment artifact, contract ID, real payout integration, or verified mainnet transaction evidence is present in this copy.

## Missing IDs and artifacts

- Earned-wage contract source/WASM and deployment transaction: missing.
- Mainnet contract ID, treasury authorization, and asset issuer configuration: missing.
- Real payout submission/confirmation and off-ramp settlement evidence: missing.

## Manual gates

1. Specify and audit employer funding, worker eligibility, limits, replay protection, and recovery behavior.
2. Deploy and verify the reviewed contract and record network, contract ID, asset issuer, and funding account controls.
3. Require chain/provider confirmation before `released` or `cashed_out` becomes a settled state.
4. Test insufficient funds, duplicate requests, retries, provider failures, reconciliation, and compliance controls.

Mainnet release/cash-out transitions are fail-closed in this copy; the demo seed is testnet-only.
