import { fromError, ok } from '@/server/lib/http';
import { getWorkersByEmployer } from '@/server/service/ewa.service';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const data = await getWorkersByEmployer(id);
    return ok(data);
  } catch (err) {
    return fromError(err);
  }
}
