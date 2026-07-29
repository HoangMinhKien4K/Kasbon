# Architecture

Kasbon has three boundaries:

1. The Next.js UI collects employer and worker actions.
2. The service layer validates demo data and records lifecycle events.
3. The Soroban wage-policy contract enforces pool, worker, accrual, draw, repayment, and closure
   rules.

The public demo falls back to an in-memory store so judges can use it without infrastructure.
Mainnet writes are separate wallet-approved actions. The browser receives unsigned transaction
material, Freighter signs it, and Stellar RPC submits it.

The contract ID and verified transaction evidence live in
`contracts/wage-policy/deployment.json`.
