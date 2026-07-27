# Unsigned build-only operations

These commands create unsigned XDR only. They do not sign or broadcast. Use
placeholders in the shell and never commit secret keys.

```bash
export TESTNET_PUBLIC_KEY=<TESTNET_PUBLIC_KEY>
export TESTNET_ASSET_CONTRACT=CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
export WAGE_POLICY_WASM=contracts/wage-policy/target/wasm32v1-none/release/kasbon_wage_policy_contract.wasm
```

```bash
stellar contract upload \
  --wasm "$WAGE_POLICY_WASM" \
  --source-account "$TESTNET_PUBLIC_KEY" \
  --network testnet \
  --build-only > upload-wasm.xdr

stellar contract deploy \
  --wasm "$WAGE_POLICY_WASM" \
  --source-account "$TESTNET_PUBLIC_KEY" \
  --network testnet \
  --build-only > deploy-instance.xdr
```

After the contract ID is known, use `stellar contract invoke --build-only -- ...`
for `init_policy`, `fund_pool`, `register_worker`, `accrue`, `draw`, `repay`,
and `close`. Assemble Soroban resource data before signing with Freighter.
