# Mainnet operations

The deployed contract is `CDJHVU4UELYUE6D3CFBS2IXJF75PLM56ZSKB7RDNH4AXKLQBJJY4OJOL`.

Before a write:

- confirm Freighter says Mainnet;
- confirm the source account has enough XLM for fees;
- confirm the contract ID matches the deployment manifest;
- use a unique operation ID for retry-safe methods;
- verify the simulated method and arguments.

After a write, record the transaction hash, method, signer, ledger time, and result. A timeout in
the browser is not proof of failure: check the hash or source-account history before retrying.
