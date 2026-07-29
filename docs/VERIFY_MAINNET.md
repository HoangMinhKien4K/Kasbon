# Verify Mainnet evidence

Use independent public evidence before updating submission material.

1. Open the contract on Stellar Expert and confirm it exists on the public network.
2. Open the transaction hash and confirm `successful`.
3. Confirm the transaction invokes the contract ID from the deployment manifest.
4. Confirm the method is a state-changing wage-policy method.
5. Compare the source account and parameters with the intended demo action.

Current functional evidence:

- Method: `register_worker`
- Transaction: `fc1511ff8bd9bbfb86dc0454e6f607138416d1acf4453b0dac7edcced4616471`
