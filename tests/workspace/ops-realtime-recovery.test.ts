import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as openAlertsStream } from '@/app/api/ops/alerts/stream/route';
import { emitOpsRealtimeEvent } from '@/lib/db/ops-events';
import { issueOpsSessionCookieValue, OPS_SESSION_COOKIE } from '@/lib/db/ops-session';

const { getServerSupabaseClient } = vi.hoisted(() => ({ getServerSupabaseClient: vi.fn() }));
vi.mock('@/lib/db', () => ({ getServerSupabaseClient }));

type SubscriptionStatus = 'SUBSCRIBED' | 'CHANNEL_ERROR' | 'TIMED_OUT' | 'CLOSED';

function fakeRealtime() {
  class Channel {
    private subscription?: (status: SubscriptionStatus) => void;
    private changes = new Map<string, () => void>();

    on(_event: string, { table }: { table: string }, callback: () => void) {
      if (this.subscription) throw new Error('Channel bindings cannot change after subscribe');
      this.changes.set(table, callback);
      return this;
    }

    subscribe(callback: (status: SubscriptionStatus) => void) {
      this.subscription = callback;
      return this;
    }

    status(status: SubscriptionStatus) {
      this.subscription?.(status);
    }

    change(table: string) {
      this.changes.get(table)?.();
    }
  }

  const channels = new Map<string, Channel>();
  const client = {
    channel: vi.fn((topic: string) => {
      const existing = channels.get(topic);
      if (existing) return existing;
      const channel = new Channel();
      channels.set(topic, channel);
      return channel;
    }),
    removeChannel: vi.fn(async (channel: Channel) => {
      for (const [topic, entry] of channels) {
        if (entry === channel) channels.delete(topic);
      }
      channel.status('CLOSED');
      return 'ok';
    }),
  };
  getServerSupabaseClient.mockReturnValue(client);
  return { client, channels };
}

const readers: ReadableStreamDefaultReader<Uint8Array>[] = [];

function verifiedCookie() {
  return `${OPS_SESSION_COOKIE}=${issueOpsSessionCookieValue({ mode: 'VERIFIED' })}`;
}

async function openStream(cookie: string, signal?: AbortSignal) {
  const response = await openAlertsStream(new Request('http://localhost/api/ops/alerts/stream', {
    headers: { Cookie: cookie },
    signal,
  }));
  const reader = response.body!.getReader();
  readers.push(reader);
  return reader;
}

async function frame(reader: ReadableStreamDefaultReader<Uint8Array>) {
  const result = await reader.read();
  expect(result.done).toBe(false);
  return new TextDecoder().decode(result.value);
}

beforeEach(() => {
  vi.stubEnv('OPS_DEMO_PASSCODE', 'test-only-ops-passcode');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
});

afterEach(async () => {
  for (const reader of readers.splice(0)) await reader.cancel();
  getServerSupabaseClient.mockReset();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('Ops alert SSE upstream recovery', () => {
  it('waits for Postgres replication readiness, then announces failures and rejoin', async () => {
    const { client, channels } = fakeRealtime();
    const reader = await openStream(verifiedCookie());
    const [channel] = channels.values();
    expect(await frame(reader)).toContain('event: unavailable');
    expect(client.channel).toHaveBeenCalledWith(expect.any(String), {
      config: { postgres_changes_options: { wait: true } },
    });

    channel.status('SUBSCRIBED');
    expect(await frame(reader)).toContain('event: connected');
    for (const status of ['CHANNEL_ERROR', 'TIMED_OUT'] as const) {
      channel.status(status);
      expect(await frame(reader)).toContain('event: unavailable');
      channel.status('SUBSCRIBED');
      expect(await frame(reader)).toContain('event: connected');
    }
    channel.change('policy_rules');
    expect(await frame(reader)).toContain('event: policies_changed');
    channel.status('CLOSED');
    expect(await frame(reader)).toContain('event: unavailable');
    expect(await reader.read()).toEqual({ done: true, value: undefined });
  });

  it('keeps two tabs sharing a session independent when one disconnects', async () => {
    const { client, channels } = fakeRealtime();
    const cookie = verifiedCookie();
    const first = await openStream(cookie);
    const second = await openStream(cookie);
    const [firstChannel, secondChannel] = channels.values();
    expect(firstChannel).toBeDefined();
    expect(secondChannel).toBeDefined();
    expect(secondChannel).not.toBe(firstChannel);
    expect(await frame(first)).toContain('event: unavailable');
    expect(await frame(second)).toContain('event: unavailable');
    firstChannel.status('SUBSCRIBED');
    secondChannel.status('SUBSCRIBED');
    expect(await frame(first)).toContain('event: connected');
    expect(await frame(second)).toContain('event: connected');

    await first.cancel();
    expect(client.removeChannel).toHaveBeenCalledTimes(1);
    expect(client.removeChannel).toHaveBeenCalledWith(firstChannel);
    secondChannel.change('scam_alerts');
    expect(await frame(second)).toContain('event: alerts_changed');
  });

  it('closes an aborted stream and removes its channel once', async () => {
    const { client, channels } = fakeRealtime();
    const controller = new AbortController();
    const reader = await openStream(verifiedCookie(), controller.signal);
    await frame(reader);
    const [channel] = channels.values();

    controller.abort();
    expect(client.removeChannel).toHaveBeenCalledExactlyOnceWith(channel);
    expect(await reader.read()).toEqual({ done: true, value: undefined });
    await reader.cancel();
    expect(client.removeChannel).toHaveBeenCalledTimes(1);
  }, 400);

  it('skips subscriptions on an already aborted request', async () => {
    const { client } = fakeRealtime();
    const controller = new AbortController();
    controller.abort();
    const reader = await openStream(verifiedCookie(), controller.signal);
    expect(client.channel).not.toHaveBeenCalled();
    expect(await reader.read()).toEqual({ done: true, value: undefined });
  });

  it('retains the in-memory event bus and detaches it on close', async () => {
    getServerSupabaseClient.mockReturnValue(null);
    const controller = new AbortController();
    const reader = await openStream(verifiedCookie(), controller.signal);
    expect(await frame(reader)).toContain('event: connected');
    emitOpsRealtimeEvent('alerts_changed');
    expect(await frame(reader)).toContain('event: alerts_changed');
    controller.abort();
    emitOpsRealtimeEvent('alerts_changed');
    expect(await reader.read()).toEqual({ done: true, value: undefined });
  }, 400);
});

function fakeBrowser() {
  const eventSource = Object.assign(new EventTarget(), { readyState: 1, close: vi.fn() });
  const document = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  vi.stubGlobal('EventSource', vi.fn(function () { return eventSource; }));
  vi.stubGlobal('document', document);
  return { eventSource, document };
}

describe('Ops workspace realtime refresh', () => {
  it('polls while HTTP is open and upstream unavailable, then catches up once on reconnect', async () => {
    const { watchOpsWorkspace } = await import('@/app/(ops)/ops/workspace-realtime');
    const { eventSource } = fakeBrowser();
    vi.useFakeTimers();
    const refresh = vi.fn(async () => {});
    const onConnectionChange = vi.fn();
    const watcher = watchOpsWorkspace(refresh, onConnectionChange);
    try {
      eventSource.dispatchEvent(new Event('open'));
      await vi.advanceTimersByTimeAsync(20_500);
      expect(refresh).toHaveBeenCalledTimes(2);
      expect(onConnectionChange).not.toHaveBeenCalledWith(true);

      eventSource.dispatchEvent(new Event('connected'));
      eventSource.dispatchEvent(new Event('connected'));
      await vi.advanceTimersByTimeAsync(500);
      expect(refresh).toHaveBeenCalledTimes(3);
      expect(onConnectionChange).toHaveBeenLastCalledWith(true);

      eventSource.dispatchEvent(new Event('unavailable'));
      expect(onConnectionChange).toHaveBeenLastCalledWith(false);
      await vi.advanceTimersByTimeAsync(20_000);
      expect(refresh).toHaveBeenCalledTimes(4);

      eventSource.dispatchEvent(new Event('connected'));
      await vi.advanceTimersByTimeAsync(500);
      expect(refresh).toHaveBeenCalledTimes(5);
      eventSource.dispatchEvent(new Event('error'));
      expect(onConnectionChange).toHaveBeenLastCalledWith(false);
    } finally {
      watcher.close();
    }
  });

  it('batches row changes behind a single in-flight refresh and aborts on cleanup', async () => {
    const { watchOpsWorkspace } = await import('@/app/(ops)/ops/workspace-realtime');
    const { eventSource, document } = fakeBrowser();
    vi.useFakeTimers();
    let completeRefresh: () => void = () => {};
    const refresh = vi.fn((_signal: AbortSignal) => new Promise<void>((resolve) => {
      completeRefresh = resolve;
    }));
    const watcher = watchOpsWorkspace(refresh, vi.fn());
    try {
      for (let index = 0; index < 100; index += 1) {
        eventSource.dispatchEvent(new Event('alerts_changed'));
        eventSource.dispatchEvent(new Event('policies_changed'));
      }
      await vi.advanceTimersByTimeAsync(4_000);
      expect(refresh).toHaveBeenCalledTimes(1);

      completeRefresh();
      await vi.advanceTimersByTimeAsync(500);
      expect(refresh).toHaveBeenCalledTimes(2);
      const signal = refresh.mock.calls[1][0];

      watcher.close();
      expect(signal.aborted).toBe(true);
      expect(eventSource.close).toHaveBeenCalledTimes(1);
      document.dispatchEvent(new Event('visibilitychange'));
      eventSource.dispatchEvent(new Event('alerts_changed'));
      completeRefresh();
      await vi.advanceTimersByTimeAsync(25_000);
      expect(refresh).toHaveBeenCalledTimes(2);
    } finally {
      watcher.close();
    }
  });

  it('closes the stream while the tab is hidden and reopens it with a catch-up refresh (T-029)', async () => {
    const { watchOpsWorkspace } = await import('@/app/(ops)/ops/workspace-realtime');
    const { eventSource, document } = fakeBrowser();
    vi.useFakeTimers();
    const refresh = vi.fn(async () => {});
    const onConnectionChange = vi.fn();
    const watcher = watchOpsWorkspace(refresh, onConnectionChange);
    try {
      await vi.advanceTimersByTimeAsync(500);
      eventSource.dispatchEvent(new Event('connected'));
      await vi.advanceTimersByTimeAsync(500);
      expect(EventSource).toHaveBeenCalledTimes(1);
      const before = refresh.mock.calls.length;

      document.visibilityState = 'hidden';
      document.dispatchEvent(new Event('visibilitychange'));
      expect(eventSource.close).toHaveBeenCalledTimes(1);
      expect(onConnectionChange).toHaveBeenLastCalledWith(false);
      // Hidden: no stream events are handled and no fallback polling happens.
      eventSource.dispatchEvent(new Event('alerts_changed'));
      await vi.advanceTimersByTimeAsync(60_000);
      expect(refresh).toHaveBeenCalledTimes(before);

      document.visibilityState = 'visible';
      document.dispatchEvent(new Event('visibilitychange'));
      expect(EventSource).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(500);
      expect(refresh).toHaveBeenCalledTimes(before + 1);
    } finally {
      watcher.close();
    }
  });

  it('does not open a stream for a tab that starts hidden', async () => {
    const { watchOpsWorkspace } = await import('@/app/(ops)/ops/workspace-realtime');
    const { document } = fakeBrowser();
    document.visibilityState = 'hidden';
    vi.useFakeTimers();
    const watcher = watchOpsWorkspace(vi.fn(async () => {}), vi.fn());
    try {
      expect(EventSource).not.toHaveBeenCalled();
    } finally {
      watcher.close();
    }
  });
});
