import { fromError, ok } from '@/server/lib/http';
import { getStats } from '@/server/service/ewa.service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getStats();
    return ok(data);
  } catch (err) {
    return fromError(err);
  }
}
