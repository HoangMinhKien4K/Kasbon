# Observability

Track these fields for every Mainnet attempt:

- contract ID and method;
- source account;
- transaction hash;
- submission timestamp;
- final ledger and success status;
- application operation ID;
- RPC or Horizon error code.

Useful alerts include repeated simulation failures, duplicate operation IDs, outstanding advances
past their due date, and application events without a matching successful ledger transaction.
Never log signed XDR, session secrets, or wallet extension payloads.
