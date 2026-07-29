# Incident response

## Triage

Classify an incident as UI-only, demo-data, signing, RPC, contract, or reconciliation failure.
Preserve transaction hashes and timestamps, but never request a seed phrase.

## Containment

Disable the affected Mainnet action in the deployment environment if users could prepare incorrect
transactions. The contract remains observable through the public explorer.

## Recovery

Reproduce on testnet, add a regression test, deploy the fix, and verify one low-value Mainnet action.
Document whether failed-looking requests were actually accepted on-chain before retrying them.
