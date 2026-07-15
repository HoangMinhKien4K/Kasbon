import { fromError, ok } from '@/server/lib/http';
import { getEmployers } from '@/server/service/ewa.service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getEmployers();
    return ok(data);
  } catch (err) {
    return fromError(err);
  }
}
