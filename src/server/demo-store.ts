import type { Advance, AccrualRecord, Employer, EwaEvent, Worker } from '@/server/db/schema';

export const DEMO_EMPLOYER_ID = '11111111-1111-4111-8111-111111111111';
export const DEMO_RIZKI_ID = '22222222-2222-4222-8222-222222222221';

const employerAddress = 'GBZXN7PIRZGNMHGA7MUUUF4GWPY5AYPGQS7Z5H4M3ZIVNRQFZUVNBXY';

export const demoEmployers: Employer[] = [
  {
    id: DEMO_EMPLOYER_ID,
    name: 'PT Batik Nusantara',
    stellarAddress: employerAddress,
    poolBalanceUsdc: '500000000',
    dailyRateUsdc: '8000000',
    createdAt: new Date('2026-01-05T09:00:00.000Z'),
  },
];

export const demoWorkers: Worker[] = [
  {
    id: DEMO_RIZKI_ID,
    employerId: DEMO_EMPLOYER_ID,
    name: 'Rizki Fauzan',
    stellarAddress: 'GDMQKQNMKJFJSI5Y4D76MLCPANDFRE3BBKZ7PGBBJLMXOY7AASXW7N2',
    daysWorked: 15,
    totalEarnedUsdc: '120000000',
    totalPulledUsdc: '0',
    createdAt: new Date('2026-01-05T09:00:00.000Z'),
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    employerId: DEMO_EMPLOYER_ID,
    name: 'Sari Dewi',
    stellarAddress: 'GAWELPMPMKPJLZXEMTWBPQD5OIGBZTWIQCPWENZVLNQPKDBBW5FVNFG',
    daysWorked: 8,
    totalEarnedUsdc: '64000000',
    totalPulledUsdc: '32000000',
    createdAt: new Date('2026-01-06T09:00:00.000Z'),
  },
  {
    id: '22222222-2222-4222-8222-222222222223',
    employerId: DEMO_EMPLOYER_ID,
    name: 'Budi Pranoto',
    stellarAddress: 'GDKXY3HKZX7QWJNM2OBR2YQZWLKPMMKL8B3JPFHZN4R6DQSXR5WUBZ',
    daysWorked: 22,
    totalEarnedUsdc: '176000000',
    totalPulledUsdc: '80000000',
    createdAt: new Date('2026-01-07T09:00:00.000Z'),
  },
  {
    id: '22222222-2222-4222-8222-222222222224',
    employerId: DEMO_EMPLOYER_ID,
    name: 'Ayu Wulandari',
    stellarAddress: 'GCEZWKCA5VLDNRLN3RPRJMRZOX3Z6G5CHCGBJ5ABUOQFLXMCQFLXZML',
    daysWorked: 12,
    totalEarnedUsdc: '96000000',
    totalPulledUsdc: '0',
    createdAt: new Date('2026-01-08T09:00:00.000Z'),
  },
  {
    id: '22222222-2222-4222-8222-222222222225',
    employerId: DEMO_EMPLOYER_ID,
    name: 'Dian Rahayu',
    stellarAddress: 'GDX2JQ7CMP5ZCS5SXZB7KW7TVHZLH3LMQZJNQKLBH6PVTV3YSRGPVE',
    daysWorked: 19,
    totalEarnedUsdc: '152000000',
    totalPulledUsdc: '48000000',
    createdAt: new Date('2026-01-09T09:00:00.000Z'),
  },
];

export const demoAdvances: Advance[] = [
  {
    id: '33333333-3333-4333-8333-333333333331',
    workerId: demoWorkers[1].id,
    amountUsdc: '32000000',
    status: 'cashed_out',
    stellarTxHash: 'demo_sari_tx_a1b2c3d4',
    cashoutRef: 'MG-SARI7X2K',
    createdAt: new Date('2026-06-18T09:00:00.000Z'),
  },
  {
    id: '33333333-3333-4333-8333-333333333332',
    workerId: demoWorkers[2].id,
    amountUsdc: '80000000',
    status: 'released',
    stellarTxHash: 'demo_budi_tx_f9e8d7c6',
    cashoutRef: null,
    createdAt: new Date('2026-06-20T09:00:00.000Z'),
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    workerId: demoWorkers[4].id,
    amountUsdc: '48000000',
    status: 'cashed_out',
    stellarTxHash: 'demo_dian_tx_c0d1e2f3',
    cashoutRef: 'MG-DIAN9M4P',
    createdAt: new Date('2026-06-21T09:00:00.000Z'),
  },
];

export const demoAccrualRecords: AccrualRecord[] = Array.from({ length: 15 }, (_, index) => {
  const date = new Date();
  date.setDate(date.getDate() - (14 - index));
  return {
    id: `44444444-4444-4444-8444-4444444444${String(index + 1).padStart(2, '0')}`,
    workerId: DEMO_RIZKI_ID,
    date: date.toISOString().slice(0, 10),
    daysDelta: 1,
    amountUsdc: '8000000',
    createdAt: date,
  };
});

export const demoEvents: EwaEvent[] = [
  {
    id: '55555555-5555-4555-8555-555555555551',
    workerId: DEMO_RIZKI_ID,
    eventType: 'WageAccrued',
    amountUsdc: '120000000',
    payloadJson: JSON.stringify({ daysDelta: 15, dailyRate: '8000000' }),
    createdAt: new Date('2026-06-22T09:00:00.000Z'),
  },
  {
    id: '55555555-5555-4555-8555-555555555552',
    workerId: demoWorkers[1].id,
    eventType: 'AdvancePulled',
    amountUsdc: '32000000',
    payloadJson: JSON.stringify({ txHash: 'demo_sari_tx_a1b2c3d4' }),
    createdAt: new Date('2026-06-21T09:00:00.000Z'),
  },
  {
    id: '55555555-5555-4555-8555-555555555553',
    workerId: demoWorkers[1].id,
    eventType: 'CashedOut',
    amountUsdc: '32000000',
    payloadJson: JSON.stringify({ ref: 'MG-SARI7X2K' }),
    createdAt: new Date('2026-06-21T10:00:00.000Z'),
  },
  {
    id: '55555555-5555-4555-8555-555555555554',
    workerId: demoWorkers[2].id,
    eventType: 'AdvancePulled',
    amountUsdc: '80000000',
    payloadJson: JSON.stringify({ txHash: 'demo_budi_tx_f9e8d7c6' }),
    createdAt: new Date('2026-06-20T09:00:00.000Z'),
  },
  {
    id: '55555555-5555-4555-8555-555555555555',
    workerId: demoWorkers[4].id,
    eventType: 'CashedOut',
    amountUsdc: '48000000',
    payloadJson: JSON.stringify({ ref: 'MG-DIAN9M4P' }),
    createdAt: new Date('2026-06-21T11:00:00.000Z'),
  },
];
