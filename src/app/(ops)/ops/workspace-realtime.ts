const CHANGE_WINDOW_MS = 400;
const FALLBACK_INTERVAL_MS = 20_000;

export function watchOpsWorkspace(
  reloadSnapshot: (signal: AbortSignal) => Promise<void>,
  onConnectionChange: (connected: boolean) => void,
) {
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  let connected = false;
  let refreshing = false;
  let refreshPending = false;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;

  const refresh = () => {
    if (signal.aborted) return;
    refreshPending = true;
    if (refreshing || refreshTimer !== undefined) return;
    refreshTimer = setTimeout(() => {
      refreshTimer = undefined;
      void loadSnapshot();
    }, CHANGE_WINDOW_MS);
  };

  async function loadSnapshot() {
    refreshPending = false;
    refreshing = true;
    try {
      await reloadSnapshot(signal);
    } catch {
      // Keep the last snapshot. Change notifications and polling retry failed reads.
    } finally {
      refreshing = false;
      if (refreshPending) refresh();
    }
  }

  const setConnected = (value: boolean) => {
    if (value === connected) return;
    connected = value;
    onConnectionChange(connected);
    if (connected) refresh();
  };

  const source = typeof EventSource === 'undefined'
    ? null
    : new EventSource('/api/ops/alerts/stream');
  source?.addEventListener('connected', () => setConnected(true), { signal });
  source?.addEventListener('unavailable', () => setConnected(false), { signal });
  source?.addEventListener('error', () => setConnected(false), { signal });
  source?.addEventListener('alerts_changed', refresh, { signal });
  source?.addEventListener('policies_changed', refresh, { signal });

  const refreshIfVisible = () => {
    if (document.visibilityState === 'visible') refresh();
  };
  document.addEventListener('visibilitychange', refreshIfVisible, { signal });
  const fallbackTimer = setInterval(() => {
    if (!connected) refreshIfVisible();
  }, FALLBACK_INTERVAL_MS);

  void loadSnapshot();

  return {
    refresh,
    close() {
      if (signal.aborted) return;
      lifecycle.abort();
      source?.close();
      clearInterval(fallbackTimer);
      clearTimeout(refreshTimer);
    },
  };
}
