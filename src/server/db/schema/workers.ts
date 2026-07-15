import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { employers } from './employers';

export const workers = pgTable('ewa_workers', {
  id: uuid('id').defaultRandom().primaryKey(),
  employerId: uuid('employer_id')
    .notNull()
    .references(() => employers.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  stellarAddress: text('stellar_address').notNull(),
  daysWorked: integer('days_worked').notNull().default(0),
  totalEarnedUsdc: text('total_earned_usdc').notNull().default('0'),
  totalPulledUsdc: text('total_pulled_usdc').notNull().default('0'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Worker = typeof workers.$inferSelect;
export type NewWorker = typeof workers.$inferInsert;
