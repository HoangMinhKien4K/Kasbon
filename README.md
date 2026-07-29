# Earned Wage Access / Salary Advance

An earned-wage advance workflow that coordinates eligibility, repayment, and Stellar settlement.

## Demo links

- Live demo: https://kasbon-025.vercel.app
- Public repository: https://github.com/HoangMinhKien4K/Kasbon
- Mainnet contract: [`CDJHVU4UELYUE6D3CFBS2IXJF75PLM56ZSKB7RDNH4AXKLQBJJY4OJOL`](https://stellar.expert/explorer/public/contract/CDJHVU4UELYUE6D3CFBS2IXJF75PLM56ZSKB7RDNH4AXKLQBJJY4OJOL)
- Latest functional transaction: [`fc1511ff…16471`](https://stellar.expert/explorer/public/tx/fc1511ff8bd9bbfb86dc0454e6f607138416d1acf4453b0dac7edcced4616471)

The public preview uses safe in-memory demo data when no database variables are configured. Its
Mainnet action prepares a transaction for the connected wallet; the wallet remains responsible for
reviewing and signing it.

## Screenshots

![Kasbon landing page](screen-shot/01-landing.png)

![Employer dashboard](screen-shot/02-dashboard.png)

![Pull advance flow](screen-shot/03-pull-advance.png)

![Mobile dashboard](screen-shot/04-mobile-dashboard.png)

## Stellar surface

- Horizon payment intent and repayment proof
- Soroban policy/state boundary for advance lifecycle
- Keeper for due dates and expiry, without custody of funds

## Readiness status

The Soroban wage-policy contract is deployed and initialized on Stellar Mainnet. A first
functional `register_worker` call has also been confirmed; its public transaction hash is
recorded in [`contracts/wage-policy/deployment.json`](contracts/wage-policy/deployment.json).
The public preview remains a safe demo; funding, accrual, draw, and repayment calls require
an external wallet signature and real Mainnet liquidity.

- Contract: `CDJHVU4UELYUE6D3CFBS2IXJF75PLM56ZSKB7RDNH4AXKLQBJJY4OJOL`
- Initialize transaction: `20c0adc88b7551773e06f65789eac21878f6643b892cdb8f19b4f501588abedc`
- Functional register-worker transaction: `fc1511ff8bd9bbfb86dc0454e6f607138416d1acf4453b0dac7edcced4616471`

See [`docs/MAINNET_READINESS.md`](docs/MAINNET_READINESS.md).

## Local demo

Run `npm install && npm run dev` for the local demo. Without database variables, the app automatically uses the safe in-memory demo store. For a database-backed testnet setup, configure `.env.example` and use the seed scripts. Never store private keys in the app or repository.

## Production boundaries

The contract and wallet-signing path are live. Production use still requires a real eligibility
policy, exact Horizon reconciliation, repayment idempotency, and provider/legal review for any
off-chain cash-out.
