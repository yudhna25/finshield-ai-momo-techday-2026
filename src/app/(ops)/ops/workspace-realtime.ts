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

  // T-029 / P1-7: each open stream keeps a Vercel function and a Supabase Realtime socket alive and
  // reconnects every ~55s. Close it while the tab is hidden so a forgotten /ops tab cannot burn the
  // Hobby quota before the final on 11/12; reopen and catch up when the tab is visible again.
  let source: EventSource | null = null;
  let sourceListeners: AbortController | null = null;

  const openSource = () => {
    if (signal.aborted || source || typeof EventSource === 'undefined') return;
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    const next = new EventSource('/api/ops/alerts/stream');
    next.addEventListener('connected', () => setConnected(true), options);
    next.addEventListener('unavailable', () => setConnected(false), options);
    next.addEventListener('error', () => setConnected(false), options);
    next.addEventListener('alerts_changed', refresh, options);
    next.addEventListener('policies_changed', refresh, options);
    source = next;
    sourceListeners = listeners;
  };

  const closeSource = () => {
    sourceListeners?.abort();
    source?.close();
    source = null;
    sourceListeners = null;
  };

  const refreshIfVisible = () => {
    if (document.visibilityState === 'visible') refresh();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      closeSource();
      setConnected(false);
      return;
    }
    openSource();
    refresh();
  }, { signal });
  if (document.visibilityState !== 'hidden') openSource();
  const fallbackTimer = setInterval(() => {
    if (!connected) refreshIfVisible();
  }, FALLBACK_INTERVAL_MS);

  void loadSnapshot();

  return {
    refresh,
    close() {
      if (signal.aborted) return;
      lifecycle.abort();
      closeSource();
      clearInterval(fallbackTimer);
      clearTimeout(refreshTimer);
    },
  };
}
