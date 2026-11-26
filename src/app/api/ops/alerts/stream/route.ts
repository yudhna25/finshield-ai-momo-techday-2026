import { getServerSupabaseClient } from '@/lib/db';
import { subscribeOpsRealtimeEvents, type OpsRealtimeEvent } from '@/lib/db/ops-events';
import { requireOpsSession } from '@/lib/db/ops-session';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function encodeSse(eventName: string, data: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
}

/**
 * Authenticated server-side SSE stream for sub-2s alert & policy updates on /ops.
 * - Requires verified HttpOnly Ops session (401 if unauthenticated; zero anon exposure)
 * - Pushes < 50ms in-process events AND server-side service_role Supabase Realtime changes
 */
export async function GET(request: Request) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth) return auth.errorResponse;

  let closed = false;
  let cleanupFns: Array<() => void> = [];

  const cleanup = () => {
    if (closed) return;
    closed = true;
    for (const fn of cleanupFns) {
      try {
        fn();
      } catch {
        // Ignore cleanup errors on stream close
      }
    }
    cleanupFns = [];
  };

  const abortSignal = request.signal;
  abortSignal?.addEventListener('abort', cleanup, { once: true });

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const safeSend = (eventName: string, payload: Record<string, unknown>) => {
        if (closed || abortSignal?.aborted) return;
        try {
          controller.enqueue(encodeSse(eventName, payload));
        } catch {
          cleanup();
        }
      };

      // Immediate connected handshake event
      safeSend('connected', {
        sid: auth.session.sid,
        mode: auth.session.mode,
        timestamp: new Date().toISOString(),
      });

      // 1. In-process event bus (sub-50ms for local & same-instance writes)
      const unsubscribeLocal = subscribeOpsRealtimeEvents((evt: OpsRealtimeEvent) => {
        safeSend(evt.type, { type: evt.type, timestamp: evt.timestamp });
      });
      cleanupFns.push(unsubscribeLocal);

      // 2. Server-side service_role Supabase Realtime bridge (sub-1s across instances, zero anon SELECT)
      const supabase = getServerSupabaseClient();
      if (supabase) {
        const channelName = `server-ops-stream-${auth.session.sid}`;
        const channel = supabase
          .channel(channelName)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'scam_alerts' },
            () => safeSend('alerts_changed', { type: 'alerts_changed', timestamp: new Date().toISOString() }),
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'policy_rules' },
            () => safeSend('policies_changed', { type: 'policies_changed', timestamp: new Date().toISOString() }),
          )
          .subscribe();

        cleanupFns.push(() => {
          void supabase.removeChannel(channel);
        });
      }

      // 3. Heartbeat keep-alive every 15s
      const pingTimer = setInterval(() => {
        if (closed || abortSignal?.aborted) {
          cleanup();
          return;
        }
        try {
          controller.enqueue(new TextEncoder().encode(': ping\n\n'));
        } catch {
          cleanup();
        }
      }, 15_000);
      cleanupFns.push(() => clearInterval(pingTimer));
    },
    cancel() {
      cleanup();
      abortSignal?.removeEventListener('abort', cleanup);
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
