import { getEvents } from '@/server/service/ewa.service';
import { eventBus } from '@/server/lib/eventBus';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: unknown) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch {
          // client disconnected
        }
      };

      // Send recent events first
      try {
        const recent = await getEvents();
        send({ type: 'history', events: recent });
      } catch {
        // ignore
      }

      // Subscribe for new events
      const unsubscribe = eventBus.subscribe('ewa', (data) => {
        send(data);
      });

      // Keep-alive ping every 15s
      const ping = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': ping\n\n'));
        } catch {
          clearInterval(ping);
        }
      }, 15_000);

      // Cleanup on close
      const cleanup = () => {
        clearInterval(ping);
        unsubscribe();
      };

      // Handle abort
      (async () => {
        try {
          await new Promise<void>((_, reject) => {
            const timer = setTimeout(() => reject(new Error('timeout')), 5 * 60 * 1000);
            controller.close = () => {
              clearTimeout(timer);
              reject(new Error('closed'));
            };
          });
        } catch {
          cleanup();
        }
      })();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
