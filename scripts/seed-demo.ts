import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../src/server/db/schema';

if (process.env.DEMO_MODE !== 'true' || process.env.STELLAR_NETWORK === 'public') {
  throw new Error('seed-demo requires DEMO_MODE=true and a non-mainnet STELLAR_NETWORK');
}

const pool = new Pool({
  connectionString:
    process.env.DRIZZLE_DATABASE_URL ??
    process.env.DATABASE_URL ??
    'postgresql://postgres:postgres@localhost:5432/stellar_agent_b',
});

const db = drizzle(pool, { schema });

const EMPLOYER_STELLAR = 'GBZXN7PIRZGNMHGA7MUUUF4GWPY5AYPGQS7Z5H4M3ZIVNRQFZUVNBXY';
const WORKER_ADDRESSES = [
  'GDMQKQNMKJFJSI5Y4D76MLCPANDFRE3BBKZ7PGBBJLMXOY7AASXW7N2',
  'GAWELPMPMKPJLZXEMTWBPQD5OIGBZTWIQCPWENZVLNQPKDBBW5FVNFG',
  'GDKXY3HKZX7QWJNM2OBR2YQZWLKPMMKL8B3JPFHZN4R6DQSXR5WUBZ',
  'GCEZWKCA5VLDNRLN3RPRJMRZOX3Z6G5CHCGBJ5ABUOQFLXMCQFLXZML',
  'GDX2JQ7CMP5ZCS5SXZB7KW7TVHZLH3LMQZJNQKLBH6PVTV3YSRGPVE',
];

async function main() {
  console.log('Seeding Kasbon demo data...');

  // Clean up existing data
  await db.delete(schema.ewaEvents);
  await db.delete(schema.accrualRecords);
  await db.delete(schema.advances);
  await db.delete(schema.workers);
  await db.delete(schema.employers);

  // Create employer
  const [employer] = await db
    .insert(schema.employers)
    .values({
      name: 'PT Batik Nusantara',
      stellarAddress: EMPLOYER_STELLAR,
      poolBalanceUsdc: '500000000', // 500 USDC
      dailyRateUsdc: '8000000', // 8 USDC/day
    })
    .returning();

  console.log(`Created employer: ${employer.name} (${employer.id})`);

  // Create workers
  const workerData = [
    {
      name: 'Rizki Fauzan',
      address: WORKER_ADDRESSES[0],
      daysWorked: 15,
      totalEarned: '120000000',
      totalPulled: '0',
    },
    {
      name: 'Sari Dewi',
      address: WORKER_ADDRESSES[1],
      daysWorked: 8,
      totalEarned: '64000000',
      totalPulled: '32000000',
    },
    {
      name: 'Budi Pranoto',
      address: WORKER_ADDRESSES[2],
      daysWorked: 22,
      totalEarned: '176000000',
      totalPulled: '80000000',
    },
    {
      name: 'Ayu Wulandari',
      address: WORKER_ADDRESSES[3],
      daysWorked: 12,
      totalEarned: '96000000',
      totalPulled: '0',
    },
    {
      name: 'Dian Rahayu',
      address: WORKER_ADDRESSES[4],
      daysWorked: 19,
      totalEarned: '152000000',
      totalPulled: '48000000',
    },
  ];

  const insertedWorkers = await Promise.all(
    workerData.map(async (w, i) => {
      const [worker] = await db
        .insert(schema.workers)
        .values({
          employerId: employer.id,
          name: w.name,
          stellarAddress: WORKER_ADDRESSES[i],
          daysWorked: w.daysWorked,
          totalEarnedUsdc: w.totalEarned,
          totalPulledUsdc: w.totalPulled,
        })
        .returning();
      return worker;
    }),
  );

  console.log(`Created ${insertedWorkers.length} workers`);

  // Accrual records for Rizki
  const today = new Date();
  for (let d = 0; d < 15; d++) {
    const date = new Date(today);
    date.setDate(date.getDate() - (14 - d));
    await db.insert(schema.accrualRecords).values({
      workerId: insertedWorkers[0].id,
      date: date.toISOString().slice(0, 10),
      daysDelta: 1,
      amountUsdc: '8000000',
    });
  }

  // Historical advance for Sari Dewi — cashed_out
  await db.insert(schema.advances).values({
    workerId: insertedWorkers[1].id,
    amountUsdc: '32000000',
    status: 'cashed_out',
    stellarTxHash:
      'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
    cashoutRef: 'MG-SARI7X2K',
  });

  // Historical advance for Budi Pranoto — released (not yet cashed out)
  await db.insert(schema.advances).values({
    workerId: insertedWorkers[2].id,
    amountUsdc: '80000000',
    status: 'released',
    stellarTxHash:
      'f9e8d7c6b5a4f9e8d7c6b5a4f9e8d7c6b5a4f9e8d7c6b5a4f9e8d7c6b5a4f9e8',
  });

  // Historical advance for Dian Rahayu — cashed_out
  await db.insert(schema.advances).values({
    workerId: insertedWorkers[4].id,
    amountUsdc: '48000000',
    status: 'cashed_out',
    stellarTxHash:
      'c0d1e2f3a4b5c0d1e2f3a4b5c0d1e2f3a4b5c0d1e2f3a4b5c0d1e2f3a4b5c0d1',
    cashoutRef: 'MG-DIAN9M4P',
  });

  // Seed some events
  await db.insert(schema.ewaEvents).values([
    {
      workerId: insertedWorkers[0].id,
      eventType: 'WageAccrued',
      amountUsdc: '120000000',
      payloadJson: JSON.stringify({ daysDelta: 15, dailyRate: '8000000' }),
    },
    {
      workerId: insertedWorkers[1].id,
      eventType: 'AdvancePulled',
      amountUsdc: '32000000',
      payloadJson: JSON.stringify({ txHash: 'a1b2c3d4e5f6...' }),
    },
    {
      workerId: insertedWorkers[1].id,
      eventType: 'CashedOut',
      amountUsdc: '32000000',
      payloadJson: JSON.stringify({ ref: 'MG-SARI7X2K' }),
    },
    {
      workerId: insertedWorkers[2].id,
      eventType: 'AdvancePulled',
      amountUsdc: '80000000',
      payloadJson: JSON.stringify({ txHash: 'f9e8d7c6b5a4...' }),
    },
    {
      workerId: insertedWorkers[4].id,
      eventType: 'CashedOut',
      amountUsdc: '48000000',
      payloadJson: JSON.stringify({ ref: 'MG-DIAN9M4P' }),
    },
  ]);

  console.log('Seed complete!');
  console.log(
    '\nDemo account: Rizki Fauzan | Day 15/30 | 120 USDC earned | 0 pulled | 80.4 USDC available',
  );
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
