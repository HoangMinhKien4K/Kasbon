import {
  Address,
  Contract,
  Networks,
  nativeToScVal,
  rpc,
  TransactionBuilder,
} from '@stellar/stellar-sdk';

export const WAGE_POLICY_CONTRACT = 'CDJHVU4UELYUE6D3CFBS2IXJF75PLM56ZSKB7RDNH4AXKLQBJJY4OJOL';
export const MAINNET_RPC_URL = 'https://soroban-rpc.mainnet.stellar.gateway.fm';
export const MAINNET_PASSPHRASE = Networks.PUBLIC;

const server = new rpc.Server(MAINNET_RPC_URL);
const contract = new Contract(WAGE_POLICY_CONTRACT);

export async function prepareMainnetDraw(sourceAddress: string, drawId: bigint, amountXlm: bigint) {
  const account = await server.getAccount(sourceAddress);
  const raw = new TransactionBuilder(account, { fee: '100', networkPassphrase: MAINNET_PASSPHRASE })
    .addOperation(
      contract.call(
        'draw',
        new Address(sourceAddress).toScVal(),
        nativeToScVal(drawId, { type: 'u64' }),
        nativeToScVal(amountXlm, { type: 'i128' }),
      ),
    )
    .setTimeout(300)
    .build();
  const simulation = await server.simulateTransaction(raw);
  if ('error' in simulation && simulation.error) throw new Error(simulation.error);
  return rpc.assembleTransaction(raw, simulation).build();
}

export async function submitMainnetDraw(signedXdr: string) {
  return server.sendTransaction(TransactionBuilder.fromXDR(signedXdr, MAINNET_PASSPHRASE));
}
