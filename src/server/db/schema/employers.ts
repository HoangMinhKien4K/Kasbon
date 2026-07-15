import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const employers = pgTable('ewa_employers', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  stellarAddress: text('stellar_address').notNull(),
  poolBalanceUsdc: text('pool_balance_usdc').notNull().default('0'),
  dailyRateUsdc: text('daily_rate_usdc').notNull().default('8000000'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Employer = typeof employers.$inferSelect;
export type NewEmployer = typeof employers.$inferInsert;
