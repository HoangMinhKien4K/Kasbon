# Contract interface

The wage-policy lifecycle is:

`initialize/fund_pool → register_worker → accrue → draw → repay → close`

- `fund_pool` records available policy liquidity.
- `register_worker` sets a worker's permitted advance limit.
- `accrue` increases earned-but-unpaid value.
- `draw` creates an advance subject to policy limits.
- `repay` reduces outstanding principal.
- `close` completes a worker policy only after the balance is zero.

Amounts use contract integer units. Callers must not infer decimal precision from UI formatting.
Review `contracts/wage-policy/src/lib.rs` for exact argument types and authorization.
