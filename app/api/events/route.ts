import { subscribe } from '@/lib/event-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  console.log('[SSE] New client connected');
  const encoder = new TextEncoder();
  let isClosed = false;
  let unsubscribe: (() => void) | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      console.log('[SSE] Stream started');
      const safeSend = (chunk: string) => {
        if (isClosed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          console.log('[SSE] Stream error, closing connection');
          isClosed = true;
          if (unsubscribe) unsubscribe();
          if (timer) clearInterval(timer);
        }
      };

      unsubscribe = subscribe((event) => {
        console.log('[SSE] Sending event:', JSON.stringify(event).slice(0, 100));
        safeSend(`data: ${JSON.stringify(event)}\n\n`);
      });

      timer = setInterval(() => {
        safeSend(': keepalive\n\n');
      }, 30000);
    },
    cancel() {
      console.log('[SSE] Client disconnected');
      isClosed = true;
      if (unsubscribe) unsubscribe();
      if (timer) clearInterval(timer);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
