import { db } from '@/server/db/client';
import { employers } from '@/server/db/schema';
import { DashboardClient } from './DashboardClient';

export const dynamic = 'force-dynamic';

async function getInitialEmployers() {
  return db.select().from(employers).orderBy(employers.createdAt);
}

export default async function DashboardPage() {
  const initialEmployers = await getInitialEmployers();
  return <DashboardClient initialEmployers={initialEmployers} />;
}
