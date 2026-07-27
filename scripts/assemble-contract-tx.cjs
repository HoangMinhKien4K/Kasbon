const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {
  Address,
  nativeToScVal,
  Networks,
  Operation,
  TransactionBuilder,
  rpc,
} = require('@stellar/stellar-sdk');

const SOURCE = 'GASCEUFIRTLVOKVLGBFSBSILL7TIVHMGQQLZG5GWLKCXOBNZYUX7T2YL';
const ROOT = path.resolve(__dirname, '..');
const WASM_PATH = path.resolve(ROOT, 'contracts/wage-policy/target/wasm32v1-none/release/kasbon_wage_policy_contract.wasm');
const WASM_HASH = 'bba9339f4e4018e459c1f8f1ab34d2a41e6ad980f508f9aceef650660fb5e23d';
const NATIVE_XLM_SAC = 'CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA';
const DEMO_AMOUNT = 1000000n;

function option(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

function config() {
  const network = option('network', 'mainnet');
  if (!['mainnet', 'testnet'].includes(network)) throw new Error('Use --network mainnet or testnet');
  return network === 'mainnet'
    ? { rpcUrl: 'https://soroban-rpc.mainnet.stellar.gateway.fm', passphrase: Networks.PUBLIC, timeout: 86400 }
    : { rpcUrl: 'https://soroban-testnet.stellar.org:443', passphrase: Networks.TESTNET, timeout: 1800 };
}

function outputPath(stage, network) {
  return path.resolve(ROOT, `contracts/wage-policy/${network}-${stage}-assembled.xdr`);
}

async function main() {
  const stage = option('stage');
  const allowed = ['upload', 'deploy', 'init-policy', 'fund-pool', 'register-worker', 'accrue', 'draw', 'repay', 'close'];
  if (!allowed.includes(stage)) throw new Error(`Usage: node scripts/assemble-contract-tx.cjs --stage ${allowed.join('|')} --network mainnet [--contract-id C...]`);

  const network = option('network', 'mainnet');
  const settings = config();
  const server = new rpc.Server(settings.rpcUrl);
  const account = await server.getAccount(SOURCE);
  const builder = new TransactionBuilder(account, { fee: '100', networkPassphrase: settings.passphrase });

  if (stage === 'upload') {
    builder.addOperation(Operation.uploadContractWasm({ wasm: fs.readFileSync(WASM_PATH) }));
  } else if (stage === 'deploy') {
    builder.addOperation(Operation.createCustomContract({
      address: Address.fromString(SOURCE),
      wasmHash: Buffer.from(WASM_HASH, 'hex'),
      salt: crypto.createHash('sha256').update('025-kasbon-wage-policy-v1').digest(),
    }));
  } else {
    const contractId = option('contract-id');
    if (!contractId) throw new Error(`--contract-id C... is required for ${stage}`);
    const amount = nativeToScVal(BigInt(option('amount', String(DEMO_AMOUNT))), { type: 'i128' });
    if (stage === 'init-policy') {
      builder.addOperation(Operation.invokeContractFunction({
        contract: contractId,
        function: 'init_policy',
        args: [Address.fromString(SOURCE).toScVal(), Address.fromString(NATIVE_XLM_SAC).toScVal()],
      }));
    } else if (stage === 'fund-pool') {
      builder.addOperation(Operation.invokeContractFunction({
        contract: contractId,
        function: 'fund_pool',
        args: [Address.fromString(SOURCE).toScVal(), amount],
      }));
    } else if (stage === 'register-worker') {
      builder.addOperation(Operation.invokeContractFunction({
        contract: contractId,
        function: 'register_worker',
        args: [Address.fromString(SOURCE).toScVal(), Address.fromString(SOURCE).toScVal(), amount],
      }));
    } else if (stage === 'accrue') {
      builder.addOperation(Operation.invokeContractFunction({
        contract: contractId,
        function: 'accrue',
        args: [Address.fromString(SOURCE).toScVal(), amount],
      }));
    } else if (stage === 'draw') {
      builder.addOperation(Operation.invokeContractFunction({
        contract: contractId,
        function: 'draw',
        args: [Address.fromString(SOURCE).toScVal(), nativeToScVal(1, { type: 'u64' }), amount],
      }));
    } else if (stage === 'repay') {
      builder.addOperation(Operation.invokeContractFunction({
        contract: contractId,
        function: 'repay',
        args: [Address.fromString(SOURCE).toScVal(), nativeToScVal(1, { type: 'u64' }), amount],
      }));
    } else if (stage === 'close') {
      builder.addOperation(Operation.invokeContractFunction({
        contract: contractId,
        function: 'close',
        args: [Address.fromString(SOURCE).toScVal()],
      }));
    }
  }

  const raw = builder.setTimeout(settings.timeout).build();
  const simulation = await server.simulateTransaction(raw);
  if (simulation.error) throw new Error(simulation.error);
  const assembled = rpc.assembleTransaction(raw, simulation).build();
  const xdr = assembled.toXDR();
  const destination = outputPath(stage, network);
  fs.writeFileSync(destination, `${xdr}\n`, { mode: 0o600 });
  const result = stage === 'deploy' ? simulation.result?.retval : null;
  console.log(JSON.stringify({
    stage, network, outputPath: destination, xdr,
    hash: assembled.hash().toString('hex'), sequence: assembled.sequence.toString(),
    contractId: result ? Address.fromScVal(result).toString() : null,
    wasmSha256: stage === 'upload' ? WASM_HASH : undefined,
    minResourceFee: simulation.minResourceFee, latestLedger: simulation.latestLedger,
  }, null, 2));
}

main().catch((error) => { console.error(error.stack || error.message || error); process.exitCode = 1; });
