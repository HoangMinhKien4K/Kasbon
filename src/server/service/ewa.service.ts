import { desc, eq, sql } from 'drizzle-orm';
import { db } from '@/server/db/client';
import {
  accrualRecords,
  advances,
  employers,
  ewaEvents,
  workers,
} from '@/server/db/schema';
import { AppError } from '@/server/lib/http';
import { eventBus } from '@/server/lib/eventBus';

/** Compute available USDC to pull (67% of earned minus already pulled) */
export function computeAvailable(totalEarnedUsdc: string, totalPulledUsdc: string): string {
  const earned = BigInt(totalEarnedUsdc);
  const pulled = BigInt(totalPulledUsdc);
  // 67% of earned = available ceiling
  const available = (earned * 67n) / 100n - pulled;
  return available < 0n ? '0' : available.toString();
}

/** Format USDC minor units (6 decimal places) to display string */
export function formatUsdc(minorStr: string): string {
  try {
    const n = BigInt(minorStr);
    const whole = n / 1_000_000n;
    const frac = n % 1_000_000n;
    const fracStr = frac.toString().padStart(6, '0').slice(0, 2);
    return `${whole}.${fracStr} USDC`;
  } catch {
    return `${minorStr} USDC`;
  }
}

/** Convert display USDC to minor units (6 decimal places) */
export function toMinorUnits(display: string): string {
  const [whole, frac = ''] = display.split('.');
  const fracPadded = frac.padEnd(6, '0').slice(0, 6);
  return (BigInt(whole) * 1_000_000n + BigInt(fracPadded)).toString();
}

function fakeTxHash(): string {
  const chars = '0123456789abcdef';
  let hash = '';
  for (let i = 0; i < 64; i++) {
    hash += chars[Math.floor(Math.random() * chars.length)];
  }
  return hash;
}

export async function getEmployers() {
  return db.select().from(employers).orderBy(employers.createdAt);
}

export async function getWorkersByEmployer(employerId: string) {
  const rows = await db
    .select()
    .from(workers)
    .where(eq(workers.employerId, employerId))
    .orderBy(workers.createdAt);
  return rows.map((w) => ({
    ...w,
    availableUsdc: computeAvailable(w.totalEarnedUsdc, w.totalPulledUsdc),
  }));
}

export async function getWorkerById(workerId: string) {
  const [worker] = await db.select().from(workers).where(eq(workers.id, workerId));
  if (!worker) throw new AppError('NOT_FOUND', 'Worker not found', 404);
  const workerAdvances = await db
    .select()
    .from(advances)
    .where(eq(advances.workerId, workerId))
    .orderBy(desc(advances.createdAt));
  return {
    ...worker,
    availableUsdc: computeAvailable(worker.totalEarnedUsdc, worker.totalPulledUsdc),
    advances: workerAdvances,
  };
}

export async function accrueWage(workerId: string, daysDelta: number) {
  const [worker] = await db.select().from(workers).where(eq(workers.id, workerId));
  if (!worker) throw new AppError('NOT_FOUND', 'Worker not found', 404);

  const [employer] = await db
    .select()
    .from(employers)
    .where(eq(employers.id, worker.employerId));
  if (!employer) throw new AppError('NOT_FOUND', 'Employer not found', 404);

  const dailyRate = BigInt(employer.dailyRateUsdc);
  const amountUsdc = (dailyRate * BigInt(daysDelta)).toString();

  // Insert accrual record
  await db.insert(accrualRecords).values({
    workerId,
    date: new Date().toISOString().slice(0, 10),
    daysDelta,
    amountUsdc,
  });

  // Update worker totals
  const newEarned = (BigInt(worker.totalEarnedUsdc) + BigInt(amountUsdc)).toString();
  const newDaysWorked = worker.daysWorked + daysDelta;
  await db
    .update(workers)
    .set({ totalEarnedUsdc: newEarned, daysWorked: newDaysWorked })
    .where(eq(workers.id, workerId));

  // Insert event
  await db.insert(ewaEvents).values({
    workerId,
    eventType: 'WageAccrued',
    amountUsdc,
    payloadJson: JSON.stringify({ daysDelta, dailyRate: employer.dailyRateUsdc }),
  });

  const eventData = {
    type: 'WageAccrued',
    workerId,
    workerName: worker.name,
    amountUsdc,
    daysDelta,
    timestamp: new Date().toISOString(),
  };
  eventBus.publish('ewa', eventData);

  return { workerId, amountUsdc, newEarned, newDaysWorked };
}

export async function pullAdvance(workerId: string, amountUsdc: string) {
  const [worker] = await db.select().from(workers).where(eq(workers.id, workerId));
  if (!worker) throw new AppError('NOT_FOUND', 'Worker not found', 404);

  const available = computeAvailable(worker.totalEarnedUsdc, worker.totalPulledUsdc);
  if (BigInt(amountUsdc) > BigInt(available)) {
    throw new AppError(
      'INSUFFICIENT_BALANCE',
      `Insufficient available balance. Available: ${available}, requested: ${amountUsdc}`,
      400,
    );
  }
  if (BigInt(amountUsdc) <= 0n) {
    throw new AppError('INVALID_INPUT', 'Amount must be greater than 0', 400);
  }

  const txHash = fakeTxHash();

  const [advance] = await db
    .insert(advances)
    .values({
      workerId,
      amountUsdc,
      status: 'released',
      stellarTxHash: txHash,
    })
    .returning();

  // Update worker total pulled
  const newPulled = (BigInt(worker.totalPulledUsdc) + BigInt(amountUsdc)).toString();
  await db.update(workers).set({ totalPulledUsdc: newPulled }).where(eq(workers.id, workerId));

  // Insert event
  await db.insert(ewaEvents).values({
    workerId,
    eventType: 'AdvancePulled',
    amountUsdc,
    payloadJson: JSON.stringify({ advanceId: advance.id, txHash }),
  });

  const eventData = {
    type: 'AdvancePulled',
    workerId,
    workerName: worker.name,
    amountUsdc,
    advanceId: advance.id,
    txHash,
    timestamp: new Date().toISOString(),
  };
  eventBus.publish('ewa', eventData);

  return advance;
}

export async function cashOut(advanceId: string) {
  const [advance] = await db.select().from(advances).where(eq(advances.id, advanceId));
  if (!advance) throw new AppError('NOT_FOUND', 'Advance not found', 404);
  if (advance.status !== 'released') {
    throw new AppError('CONFLICT', `Advance is already ${advance.status}`, 409);
  }

  const ref = `MG-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
  const [updated] = await db
    .update(advances)
    .set({ status: 'cashed_out', cashoutRef: ref })
    .where(eq(advances.id, advanceId))
    .returning();

  // Insert event
  await db.insert(ewaEvents).values({
    workerId: advance.workerId,
    eventType: 'CashedOut',
    amountUsdc: advance.amountUsdc,
    payloadJson: JSON.stringify({ advanceId, ref }),
  });

  const eventData = {
    type: 'CashedOut',
    workerId: advance.workerId,
    amountUsdc: advance.amountUsdc,
    advanceId,
    ref,
    timestamp: new Date().toISOString(),
  };
  eventBus.publish('ewa', eventData);

  return { ...updated, cashoutRef: ref };
}

export async function getEvents(workerId?: string) {
  if (workerId) {
    return db
      .select()
      .from(ewaEvents)
      .where(eq(ewaEvents.workerId, workerId))
      .orderBy(desc(ewaEvents.createdAt))
      .limit(20);
  }
  return db.select().from(ewaEvents).orderBy(desc(ewaEvents.createdAt)).limit(20);
}

export async function getAdvances(workerId: string) {
  return db
    .select()
    .from(advances)
    .where(eq(advances.workerId, workerId))
    .orderBy(desc(advances.createdAt));
}

export async function getStats() {
  const [empCount] = await db.select({ count: sql<number>`count(*)::int` }).from(employers);
  const [wrkCount] = await db.select({ count: sql<number>`count(*)::int` }).from(workers);
  const [advCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(advances)
    .where(sql`status IN ('released','cashed_out')`);

  const allAdvances = await db
    .select({ amountUsdc: advances.amountUsdc })
    .from(advances)
    .where(sql`status IN ('released','cashed_out')`);

  const totalPulled = allAdvances
    .reduce((sum, a) => sum + BigInt(a.amountUsdc), 0n)
    .toString();

  return {
    employers: empCount?.count ?? 0,
    workers: wrkCount?.count ?? 0,
    advancesReleased: advCount?.count ?? 0,
    totalPulledUsdc: totalPulled,
  };
}
