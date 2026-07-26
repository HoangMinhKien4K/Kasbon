import { date, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { workers } from './workers';

export const accrualRecords = pgTable('ewa_accrual_records', {
  id: uuid('id').defaultRandom().primaryKey(),
  workerId: uuid('worker_id')
    .notNull()
    .references(() => workers.id, { onDelete: 'cascade' }),
  date: date('date').notNull(),
  daysDelta: integer('days_delta').notNull(),
  amountUsdc: text('amount_usdc').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type AccrualRecord = typeof accrualRecords.$inferSelect;
export type NewAccrualRecord = typeof accrualRecords.$inferInsert;
