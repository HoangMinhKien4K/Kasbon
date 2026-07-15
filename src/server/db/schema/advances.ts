import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { workers } from './workers';

export const ADVANCE_STATUSES = ['pending', 'released', 'cashed_out'] as const;
export type AdvanceStatus = (typeof ADVANCE_STATUSES)[number];

export const advances = pgTable('ewa_advances', {
  id: uuid('id').defaultRandom().primaryKey(),
  workerId: uuid('worker_id')
    .notNull()
    .references(() => workers.id, { onDelete: 'cascade' }),
  amountUsdc: text('amount_usdc').notNull(),
  status: text('status').notNull().default('pending'),
  stellarTxHash: text('stellar_tx_hash'),
  cashoutRef: text('cashout_ref'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Advance = typeof advances.$inferSelect;
export type NewAdvance = typeof advances.$inferInsert;
