import { z } from 'zod';
import { created, fromError } from '@/server/lib/http';
import { accrueWage } from '@/server/service/ewa.service';

export const dynamic = 'force-dynamic';

const schema = z.object({
  days_delta: z.number().int().min(1).max(30),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { days_delta } = schema.parse(body);
    const data = await accrueWage(id, days_delta);
    return created(data);
  } catch (err) {
    return fromError(err);
  }
}
