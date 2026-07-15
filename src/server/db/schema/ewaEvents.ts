import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { workers } from './workers';

export const ewaEvents = pgTable('ewa_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  workerId: uuid('worker_id').references(() => workers.id, { onDelete: 'set null' }),
  eventType: text('event_type').notNull(),
  amountUsdc: text('amount_usdc'),
  payloadJson: text('payload_json'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type EwaEvent = typeof ewaEvents.$inferSelect;
export type NewEwaEvent = typeof ewaEvents.$inferInsert;
