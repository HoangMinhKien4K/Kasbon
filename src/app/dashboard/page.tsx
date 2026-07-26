import { getEmployers } from '@/server/service/ewa.service';
import { DashboardClient } from './DashboardClient';

export const dynamic = 'force-dynamic';

async function getInitialEmployers() {
  return getEmployers();
}

export default async function DashboardPage() {
  const initialEmployers = await getInitialEmployers();
  return <DashboardClient initialEmployers={initialEmployers} />;
}
