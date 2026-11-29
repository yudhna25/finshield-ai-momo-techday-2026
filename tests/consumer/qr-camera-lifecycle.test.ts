import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QrScannerSheet } from '@/components/consumer/QrScannerSheet';

// Run the sheet's real effects with deferred browser APIs. No DOM renderer is
// installed; this harness supplies hook storage without changing production code.
const hooks = vi.hoisted(() => ({
  states: [] as unknown[],
  refs: [] as Array<{ current: unknown }>,
  effects: [] as Array<() => void | (() => void)>,
  stateIndex: 0,
  refIndex: 0,
  push: vi.fn(),
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useCallback: (callback: unknown) => callback,
    useRef: (initial: unknown) => {
      const index = hooks.refIndex++;
      return (hooks.refs[index] ??= { current: initial });
    },
    useState: (initial: unknown) => {
      const index = hooks.stateIndex++;
      if (!(index in hooks.states)) hooks.states[index] = initial;
      return [hooks.states[index], (next: unknown) => {
        hooks.states[index] = typeof next === 'function' ? next(hooks.states[index]) : next;
      }];
    },
    useEffect: (effect: () => void | (() => void)) => { hooks.effects.push(effect); },
  };
});
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: hooks.push }), usePathname: () => '/' }));
vi.mock('next/link', () => ({ default: 'a' }));
vi.mock('@/components/ops/useDialogA11y', () => ({ useDialogA11y: () => {} }));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

async function settle() {
  for (let i = 0; i < 8; i++) await Promise.resolve();
}

function buttonWithLabel(node: React.ReactNode, label: string): React.ReactElement<{ onClick(): void }> | undefined {
  if (!React.isValidElement<{ 'aria-label'?: string; children?: React.ReactNode }>(node)) return;
  if (node.props['aria-label'] === label) return node as React.ReactElement<{ onClick(): void }>;
  for (const child of React.Children.toArray(node.props.children)) {
    const found = buttonWithLabel(child, label);
    if (found) return found;
  }
}

describe('QR sheet camera lifecycle', () => {
  let visibility: EventTarget & { visibilityState: DocumentVisibilityState };
  let request: ReturnType<typeof deferred<MediaStream>>;
  let getUserMedia: ReturnType<typeof vi.fn>;
  let setInterval: ReturnType<typeof vi.fn>;
  let play: ReturnType<typeof vi.fn>;
  let dispose: (() => void) | undefined;
  let tree: React.ReactNode;

  function status() { return hooks.states[0] as { kind: string; message?: string }; }
  function changeVisibility(value: DocumentVisibilityState) {
    visibility.visibilityState = value;
    visibility.dispatchEvent(new Event('visibilitychange'));
  }
  function mount() {
    tree = QrScannerSheet({ open: true, onClose: vi.fn() });
    // The video ref belongs to the <video> element in this render.
    hooks.refs[1].current = { srcObject: null, play, readyState: 4, videoWidth: 720, videoHeight: 720 };
    // Effect 0 only locks document scrolling; effect 1 owns the camera.
    dispose = hooks.effects[1]() || undefined;
  }
  function stream() {
    const stop = vi.fn();
    return { stop, media: { getTracks: () => [{ stop }] } as unknown as MediaStream };
  }

  beforeEach(() => {
    hooks.states = []; hooks.refs = []; hooks.effects = [];
    hooks.stateIndex = 0; hooks.refIndex = 0;
    hooks.push.mockClear();
    visibility = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState });
    request = deferred<MediaStream>();
    getUserMedia = vi.fn(() => request.promise);
    setInterval = vi.fn(() => 1);
    play = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('document', visibility);
    vi.stubGlobal('window', { isSecureContext: true, setInterval, clearInterval: vi.fn() });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    vi.stubGlobal('BarcodeDetector', undefined);
  });
  afterEach(() => { dispose?.(); dispose = undefined; vi.unstubAllGlobals(); });

  it('does not request camera permission while the document is already hidden', () => {
    visibility.visibilityState = 'hidden';
    mount();
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(status().kind).toBe('paused');
  });

  it('stops a late stream after hiding, even if the tab becomes visible again', async () => {
    mount();
    changeVisibility('hidden');
    changeVisibility('visible');
    const camera = stream();
    request.resolve(camera.media);
    await settle();
    expect(camera.stop).toHaveBeenCalled();
    expect(play).not.toHaveBeenCalled();
    expect(setInterval).not.toHaveBeenCalled();
    expect(status().kind).toBe('paused');
  });

  it('does not restart scanning when hidden while video.play is pending', async () => {
    const playback = deferred<void>();
    play.mockReturnValue(playback.promise);
    mount();
    const camera = stream();
    request.resolve(camera.media);
    await settle();
    expect(play).toHaveBeenCalledOnce();
    changeVisibility('hidden');
    playback.resolve();
    await settle();
    expect(camera.stop).toHaveBeenCalled();
    expect(setInterval).not.toHaveBeenCalled();
    expect(status().kind).toBe('paused');
  });

  it('invalidates a pending request as soon as close is clicked, before React cleanup', async () => {
    mount();
    buttonWithLabel(tree, 'Đóng quét mã QR')!.props.onClick();
    const camera = stream();
    request.resolve(camera.media);
    await settle();
    expect(camera.stop).toHaveBeenCalled();
    expect(play).not.toHaveBeenCalled();
    expect(setInterval).not.toHaveBeenCalled();
  });

  it('stops a late stream after the sheet unmounts', async () => {
    mount();
    dispose?.();
    dispose = undefined;
    const camera = stream();
    request.resolve(camera.media);
    await settle();
    expect(camera.stop).toHaveBeenCalledOnce();
    expect(play).not.toHaveBeenCalled();
    expect(setInterval).not.toHaveBeenCalled();
  });

  it('keeps a new retry running when an old video.play finally settles', async () => {
    const oldPlayback = deferred<void>();
    play.mockReturnValueOnce(oldPlayback.promise);
    mount();
    const oldCamera = stream();
    request.resolve(oldCamera.media);
    await settle();
    changeVisibility('hidden');
    changeVisibility('visible');
    dispose?.();

    hooks.stateIndex = 0; hooks.refIndex = 0; hooks.effects = [];
    request = deferred<MediaStream>();
    mount();
    const newCamera = stream();
    request.resolve(newCamera.media);
    await settle();
    expect(status().kind).toBe('scanning');
    oldPlayback.resolve();
    await settle();
    expect(newCamera.stop).not.toHaveBeenCalled();
    expect(status().kind).toBe('scanning');
    expect(setInterval).toHaveBeenCalledOnce();
  });

  it('keeps permission-denied guidance when opening an image picker hides the tab', async () => {
    mount();
    request.reject(new DOMException('Denied', 'NotAllowedError'));
    await settle();
    const denied = status();
    expect(denied.kind).toBe('fallback');
    expect(denied.message).toContain('chưa được cấp quyền');
    changeVisibility('hidden');
    changeVisibility('visible');
    expect(status()).toEqual(denied);
    expect(getUserMedia).toHaveBeenCalledOnce();
  });

  it('discards a decoded frame that finishes after the tab was hidden', async () => {
    const detection = deferred<Array<{ rawValue: string }>>();
    vi.stubGlobal('BarcodeDetector', class { detect() { return detection.promise; } });
    mount();
    request.resolve(stream().media);
    await settle();
    expect(status().kind).toBe('scanning');
    setInterval.mock.calls[0][0]();
    changeVisibility('hidden');
    detection.resolve([{ rawValue: 'https://pay.example/qr' }]);
    await settle();
    expect(hooks.push).not.toHaveBeenCalled();
    expect(status().kind).toBe('paused');
  });

  it('stops an active stream when the tab hides', async () => {
    mount();
    const camera = stream();
    request.resolve(camera.media);
    await settle();
    expect(status().kind).toBe('scanning');
    changeVisibility('hidden');
    expect(camera.stop).toHaveBeenCalledOnce();
    expect(status().kind).toBe('paused');
  });
});
