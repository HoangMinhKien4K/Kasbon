import { z } from 'zod';
import { created, fromError } from '@/server/lib/http';
import { pullAdvance } from '@/server/service/ewa.service';

export const dynamic = 'force-dynamic';

const schema = z.object({
  amount_usdc: z.string().regex(/^\d+$/, 'Must be integer string'),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { amount_usdc } = schema.parse(body);
    const data = await pullAdvance(id, amount_usdc);
    return created(data);
  } catch (err) {
    return fromError(err);
  }
}
