# Security policy

## Reporting

Report a suspected vulnerability privately to the repository maintainers. Include the affected
route or contract method, reproduction steps, expected behavior, and observed behavior. Do not
include private keys or seed phrases.

## Signing boundary

Kasbon never asks the server to hold a wallet secret. Mainnet transactions are prepared as unsigned
XDR, reviewed by the wallet, and signed only after explicit user approval.

## Supported surface

The current supported surface is the public web demo and the deployed wage-policy contract listed
in `contracts/wage-policy/deployment.json`. Demo balances are not evidence of custody.
