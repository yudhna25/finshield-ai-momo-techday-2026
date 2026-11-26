import { randomUUID } from 'node:crypto';
import { getServerSupabaseClient } from '@/lib/db';
import { subscribeOpsRealtimeEvents } from '@/lib/db/ops-events';
import { requireOpsSession } from '@/lib/db/ops-session';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Sends change notifications over authenticated SSE. Snapshots stay in the Ops GET routes.
 */
export async function GET(request: Request) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { signal } = request;
  let cleanup = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      if (signal.aborted) {
        controller.close();
        return;
      }

      const encoder = new TextEncoder();
      let closed = false;
      let removeChannel: (() => void) | undefined;
      let ready: boolean | undefined;
      const close = () => {
        if (closed) return;
        cleanup();
        controller.close();
      };
      const send = (payload: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(payload));
        } catch {
          cleanup();
        }
      };
      const sendEvent = (type: string, timestamp = new Date().toISOString()) => {
        send(`event: ${type}\ndata: ${JSON.stringify({ type, timestamp })}\n\n`);
      };
      const setReady = (nextReady: boolean) => {
        if (closed || nextReady === ready) return;
        const retry = ready === undefined ? 'retry: 1500\n' : '';
        ready = nextReady;
        send(`${retry}event: ${ready ? 'connected' : 'unavailable'}\ndata: {}\n\n`);
      };
      const unsubscribeLocal = subscribeOpsRealtimeEvents(({ type, timestamp }) => {
        sendEvent(type, timestamp);
      });
      const pingTimer = setInterval(() => send(': ping\n\n'), 15_000);
      // Reconnect before the platform deadline and never keep a session alive past its expiry.
      const maxLifetime = Math.min(55_000, auth.session.exp * 1000 - Date.now());
      const closeTimer = setTimeout(close, maxLifetime);
      cleanup = () => {
        if (closed) return;
        closed = true;
        signal.removeEventListener('abort', close);
        clearInterval(pingTimer);
        clearTimeout(closeTimer);
        unsubscribeLocal();
        removeChannel?.();
      };
      signal.addEventListener('abort', close, { once: true });

      try {
        const supabase = getServerSupabaseClient();
        if (!supabase) {
          setReady(true);
          return;
        }
        setReady(false);
        const channel = supabase.channel(`server-ops-stream-${randomUUID()}`, {
          config: { postgres_changes_options: { wait: true } },
        });
        removeChannel = () => {
          void supabase.removeChannel(channel).catch(() => undefined);
        };
        channel
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'scam_alerts' },
            () => sendEvent('alerts_changed'),
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'policy_rules' },
            () => sendEvent('policies_changed'),
          )
          .subscribe((status) => {
            setReady(status === 'SUBSCRIBED');
            if (status === 'CLOSED') close();
          });
      } catch {
        const release = removeChannel;
        removeChannel = undefined;
        release?.();
        setReady(false);
      }
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
    },
  });
}
