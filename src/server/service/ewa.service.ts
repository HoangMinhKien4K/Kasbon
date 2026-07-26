import { desc, eq, sql } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { accrualRecords, advances, employers, ewaEvents, workers } from '@/server/db/schema';
import type { Advance, EwaEvent, Worker } from '@/server/db/schema';
import { demoAccrualRecords, demoAdvances, demoEmployers, demoEvents, demoWorkers } from '@/server/demo-store';
import { AppError } from '@/server/lib/http';
import { eventBus } from '@/server/lib/eventBus';

const useDemoStore = () =>
  process.env.NODE_ENV !== 'test' &&
  (process.env.DEMO_MODE === 'true' || !(process.env.DRIZZLE_DATABASE_URL || process.env.DATABASE_URL));

const findDemoEmployer = (employerId: string) => demoEmployers.find((employer) => employer.id === employerId);
const findDemoWorker = (workerId: string) => demoWorkers.find((worker) => worker.id === workerId);

function fakeTxHash(): string {
  const chars = '0123456789abcdef';
  let hash = '';
  for (let i = 0; i < 64; i += 1) hash += chars[Math.floor(Math.random() * chars.length)];
  return hash;
}

function withAvailable(worker: Worker) {
  return { ...worker, availableUsdc: computeAvailable(worker.totalEarnedUsdc, worker.totalPulledUsdc) };
}

function publishEvent(data: unknown) {
  eventBus.publish('ewa', data);
}

/** Compute available USDC to pull (67% of earned minus already pulled). */
export function computeAvailable(totalEarnedUsdc: string, totalPulledUsdc: string): string {
  const available = (BigInt(totalEarnedUsdc) * 67n) / 100n - BigInt(totalPulledUsdc);
  return available < 0n ? '0' : available.toString();
}

/** Format USDC minor units (6 decimal places) to display string. */
export function formatUsdc(minorStr: string): string {
  try {
    const n = BigInt(minorStr);
    const whole = n / 1_000_000n;
    const frac = n % 1_000_000n;
    return `${whole}.${frac.toString().padStart(6, '0').slice(0, 2)} USDC`;
  } catch {
    return `${minorStr} USDC`;
  }
}

/** Convert display USDC to minor units (6 decimal places). */
export function toMinorUnits(display: string): string {
  const [whole, frac = ''] = display.split('.');
  return (BigInt(whole) * 1_000_000n + BigInt(frac.padEnd(6, '0').slice(0, 6))).toString();
}

export async function getEmployers() {
  if (useDemoStore()) return demoEmployers;
  return db.select().from(employers).orderBy(employers.createdAt);
}

export async function getWorkersByEmployer(employerId: string) {
  if (useDemoStore()) return demoWorkers.filter((worker) => worker.employerId === employerId).map(withAvailable);
  const rows = await db.select().from(workers).where(eq(workers.employerId, employerId)).orderBy(workers.createdAt);
  return rows.map(withAvailable);
}

export async function getWorkerById(workerId: string) {
  if (useDemoStore()) {
    const worker = findDemoWorker(workerId);
    if (!worker) throw new AppError('NOT_FOUND', 'Worker not found', 404);
    return {
      ...withAvailable(worker),
      advances: demoAdvances.filter((advance) => advance.workerId === workerId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    };
  }
  const [worker] = await db.select().from(workers).where(eq(workers.id, workerId));
  if (!worker) throw new AppError('NOT_FOUND', 'Worker not found', 404);
  const workerAdvances = await db.select().from(advances).where(eq(advances.workerId, workerId)).orderBy(desc(advances.createdAt));
  return { ...withAvailable(worker), advances: workerAdvances };
}

export async function accrueWage(workerId: string, daysDelta: number) {
  if (useDemoStore()) {
    const worker = findDemoWorker(workerId);
    if (!worker) throw new AppError('NOT_FOUND', 'Worker not found', 404);
    const employer = findDemoEmployer(worker.employerId);
    if (!employer) throw new AppError('NOT_FOUND', 'Employer not found', 404);
    const amountUsdc = (BigInt(employer.dailyRateUsdc) * BigInt(daysDelta)).toString();
    worker.totalEarnedUsdc = (BigInt(worker.totalEarnedUsdc) + BigInt(amountUsdc)).toString();
    worker.daysWorked += daysDelta;
    const now = new Date();
    demoAccrualRecords.unshift({
      id: crypto.randomUUID(),
      workerId,
      date: now.toISOString().slice(0, 10),
      daysDelta,
      amountUsdc,
      createdAt: now,
    });
    const event: EwaEvent = {
      id: crypto.randomUUID(),
      workerId,
      eventType: 'WageAccrued',
      amountUsdc,
      payloadJson: JSON.stringify({ daysDelta, dailyRate: employer.dailyRateUsdc }),
      createdAt: now,
    };
    demoEvents.unshift(event);
    publishEvent({ type: 'WageAccrued', workerId, workerName: worker.name, amountUsdc, daysDelta, timestamp: now.toISOString() });
    return { workerId, amountUsdc, newEarned: worker.totalEarnedUsdc, newDaysWorked: worker.daysWorked };
  }

  const [worker] = await db.select().from(workers).where(eq(workers.id, workerId));
  if (!worker) throw new AppError('NOT_FOUND', 'Worker not found', 404);
  const [employer] = await db.select().from(employers).where(eq(employers.id, worker.employerId));
  if (!employer) throw new AppError('NOT_FOUND', 'Employer not found', 404);
  const amountUsdc = (BigInt(employer.dailyRateUsdc) * BigInt(daysDelta)).toString();
  await db.insert(accrualRecords).values({ workerId, date: new Date().toISOString().slice(0, 10), daysDelta, amountUsdc });
  const newEarned = (BigInt(worker.totalEarnedUsdc) + BigInt(amountUsdc)).toString();
  const newDaysWorked = worker.daysWorked + daysDelta;
  await db.update(workers).set({ totalEarnedUsdc: newEarned, daysWorked: newDaysWorked }).where(eq(workers.id, workerId));
  await db.insert(ewaEvents).values({ workerId, eventType: 'WageAccrued', amountUsdc, payloadJson: JSON.stringify({ daysDelta, dailyRate: employer.dailyRateUsdc }) });
  publishEvent({ type: 'WageAccrued', workerId, workerName: worker.name, amountUsdc, daysDelta, timestamp: new Date().toISOString() });
  return { workerId, amountUsdc, newEarned, newDaysWorked };
}

export async function pullAdvance(workerId: string, amountUsdc: string) {
  if (!useDemoStore() && (process.env.DEMO_MODE !== 'true' || process.env.STELLAR_NETWORK === 'public')) {
    throw new AppError('CONFLICT', 'Salary advance release requires a real signed transaction and confirmation', 409);
  }
  const worker = useDemoStore() ? findDemoWorker(workerId) : (await db.select().from(workers).where(eq(workers.id, workerId)))[0];
  if (!worker) throw new AppError('NOT_FOUND', 'Worker not found', 404);
  const available = computeAvailable(worker.totalEarnedUsdc, worker.totalPulledUsdc);
  if (BigInt(amountUsdc) > BigInt(available)) throw new AppError('INSUFFICIENT_BALANCE', `Insufficient available balance. Available: ${available}, requested: ${amountUsdc}`, 400);
  if (BigInt(amountUsdc) <= 0n) throw new AppError('INVALID_INPUT', 'Amount must be greater than 0', 400);
  const txHash = fakeTxHash();

  if (useDemoStore()) {
    const advance: Advance = {
      id: crypto.randomUUID(),
      workerId,
      amountUsdc,
      status: 'released',
      stellarTxHash: txHash,
      cashoutRef: null,
      createdAt: new Date(),
    };
    demoAdvances.unshift(advance);
    worker.totalPulledUsdc = (BigInt(worker.totalPulledUsdc) + BigInt(amountUsdc)).toString();
    const now = new Date();
    demoEvents.unshift({ id: crypto.randomUUID(), workerId, eventType: 'AdvancePulled', amountUsdc, payloadJson: JSON.stringify({ advanceId: advance.id, txHash }), createdAt: now });
    publishEvent({ type: 'AdvancePulled', workerId, workerName: worker.name, amountUsdc, advanceId: advance.id, txHash, timestamp: now.toISOString() });
    return advance;
  }

  const [advance] = await db.insert(advances).values({ workerId, amountUsdc, status: 'released', stellarTxHash: txHash }).returning();
  const newPulled = (BigInt(worker.totalPulledUsdc) + BigInt(amountUsdc)).toString();
  await db.update(workers).set({ totalPulledUsdc: newPulled }).where(eq(workers.id, workerId));
  await db.insert(ewaEvents).values({ workerId, eventType: 'AdvancePulled', amountUsdc, payloadJson: JSON.stringify({ advanceId: advance.id, txHash }) });
  publishEvent({ type: 'AdvancePulled', workerId, workerName: worker.name, amountUsdc, advanceId: advance.id, txHash, timestamp: new Date().toISOString() });
  return advance;
}

export async function cashOut(advanceId: string) {
  if (!useDemoStore() && (process.env.DEMO_MODE !== 'true' || process.env.STELLAR_NETWORK === 'public')) {
    throw new AppError('CONFLICT', 'Cash-out requires verified provider and chain settlement evidence', 409);
  }
  const advance = useDemoStore() ? demoAdvances.find((item) => item.id === advanceId) : (await db.select().from(advances).where(eq(advances.id, advanceId)))[0];
  if (!advance) throw new AppError('NOT_FOUND', 'Advance not found', 404);
  if (advance.status !== 'released') throw new AppError('CONFLICT', `Advance is already ${advance.status}`, 409);
  const ref = `MG-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

  if (useDemoStore()) {
    advance.status = 'cashed_out';
    advance.cashoutRef = ref;
    const now = new Date();
    demoEvents.unshift({ id: crypto.randomUUID(), workerId: advance.workerId, eventType: 'CashedOut', amountUsdc: advance.amountUsdc, payloadJson: JSON.stringify({ advanceId, ref }), createdAt: now });
    publishEvent({ type: 'CashedOut', workerId: advance.workerId, amountUsdc: advance.amountUsdc, advanceId, ref, timestamp: now.toISOString() });
    return { ...advance, cashoutRef: ref };
  }

  const [updated] = await db.update(advances).set({ status: 'cashed_out', cashoutRef: ref }).where(eq(advances.id, advanceId)).returning();
  await db.insert(ewaEvents).values({ workerId: advance.workerId, eventType: 'CashedOut', amountUsdc: advance.amountUsdc, payloadJson: JSON.stringify({ advanceId, ref }) });
  publishEvent({ type: 'CashedOut', workerId: advance.workerId, amountUsdc: advance.amountUsdc, advanceId, ref, timestamp: new Date().toISOString() });
  return { ...updated, cashoutRef: ref };
}

export async function getEvents(workerId?: string) {
  if (useDemoStore()) {
    return demoEvents.filter((event) => !workerId || event.workerId === workerId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 20);
  }
  if (workerId) return db.select().from(ewaEvents).where(eq(ewaEvents.workerId, workerId)).orderBy(desc(ewaEvents.createdAt)).limit(20);
  return db.select().from(ewaEvents).orderBy(desc(ewaEvents.createdAt)).limit(20);
}

export async function getAdvances(workerId: string) {
  if (useDemoStore()) return demoAdvances.filter((advance) => advance.workerId === workerId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return db.select().from(advances).where(eq(advances.workerId, workerId)).orderBy(desc(advances.createdAt));
}

export async function getStats() {
  if (useDemoStore()) {
    const released = demoAdvances.filter((advance) => advance.status === 'released' || advance.status === 'cashed_out');
    return {
      employers: demoEmployers.length,
      workers: demoWorkers.length,
      advancesReleased: released.length,
      totalPulledUsdc: released.reduce((sum, advance) => sum + BigInt(advance.amountUsdc), 0n).toString(),
    };
  }
  const [empCount] = await db.select({ count: sql<number>`count(*)::int` }).from(employers);
  const [wrkCount] = await db.select({ count: sql<number>`count(*)::int` }).from(workers);
  const [advCount] = await db.select({ count: sql<number>`count(*)::int` }).from(advances).where(sql`status IN ('released','cashed_out')`);
  const allAdvances = await db.select({ amountUsdc: advances.amountUsdc }).from(advances).where(sql`status IN ('released','cashed_out')`);
  return {
    employers: empCount?.count ?? 0,
    workers: wrkCount?.count ?? 0,
    advancesReleased: advCount?.count ?? 0,
    totalPulledUsdc: allAdvances.reduce((sum, advance) => sum + BigInt(advance.amountUsdc), 0n).toString(),
  };
}
