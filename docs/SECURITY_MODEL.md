# Security model

## Trusted components

- Freighter protects the user's signing key.
- Stellar validators determine final transaction state.
- The deployed contract enforces wage-policy state transitions.

## Untrusted inputs

Worker IDs, amounts, memo text, browser state, demo records, RPC responses, and copied transaction
hashes must be validated before use.

## Invariants

- The app never receives a secret key.
- Network and contract ID are visible before signing.
- Operation IDs are unique where retry protection is required.
- A browser success message is not final evidence; the ledger result is.
- Demo balances are never presented as deposited Mainnet funds.
