import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QrScannerSheet } from '@/components/consumer/QrScannerSheet';

// Run the real effects with deferred browser APIs. Commit refs only for video
// elements actually rendered, and preserve hook dependencies across renders.
const hooks = vi.hoisted(() => ({
  states: [] as unknown[],
  refs: [] as Array<{ current: unknown }>,
  callbacks: [] as Array<{ value: unknown; deps: unknown[] }>,
  effects: [] as Array<{ deps: unknown[]; cleanup?: () => void }>,
  pendingEffects: [] as Array<{ index: number; deps: unknown[]; setup: () => void | (() => void) }>,
  stateIndex: 0,
  refIndex: 0,
  callbackIndex: 0,
  effectIndex: 0,
  push: vi.fn(),
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useCallback: (callback: unknown, deps: unknown[]) => {
      const index = hooks.callbackIndex++;
      const previous = hooks.callbacks[index];
      if (!previous || deps.some((dep, i) => !Object.is(dep, previous.deps[i]))) {
        hooks.callbacks[index] = { value: callback, deps };
      }
      return hooks.callbacks[index].value;
    },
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
    useEffect: (setup: () => void | (() => void), deps: unknown[]) => {
      const index = hooks.effectIndex++;
      const previous = hooks.effects[index];
      if (!previous || deps.some((dep, i) => !Object.is(dep, previous.deps[i]))) {
        hooks.pendingEffects.push({ index, setup, deps });
      }
    },
  };
});
vi.mock('next/navigation', () => {
  const router = { push: hooks.push };
  return { useRouter: () => router, usePathname: () => '/' };
});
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

type ElementProps = { 'aria-label'?: string; children?: React.ReactNode; ref?: React.Ref<HTMLVideoElement>; onClick(): void };
function findElement(node: React.ReactNode, matches: (element: React.ReactElement<ElementProps>) => boolean): React.ReactElement<ElementProps> | undefined {
  if (!React.isValidElement<ElementProps>(node)) return;
  if (matches(node)) return node;
  for (const child of React.Children.toArray(node.props.children)) {
    const found = findElement(child, matches);
    if (found) return found;
  }
}

describe('QR sheet camera lifecycle', () => {
  let visibility: EventTarget & { visibilityState: DocumentVisibilityState };
  let request: ReturnType<typeof deferred<MediaStream>>;
  let getUserMedia: ReturnType<typeof vi.fn>;
  let setInterval: ReturnType<typeof vi.fn>;
  let play: ReturnType<typeof vi.fn>;
  let onClose: ReturnType<typeof vi.fn>;
  let preview: HTMLVideoElement | null;
  let previewRef: React.Ref<HTMLVideoElement> | null;
  let tree: React.ReactNode;

  function status() { return hooks.states[0] as { kind: string; message?: string }; }
  function changeVisibility(value: DocumentVisibilityState) {
    visibility.visibilityState = value;
    visibility.dispatchEvent(new Event('visibilitychange'));
  }
  function render() {
    hooks.stateIndex = 0; hooks.refIndex = 0; hooks.callbackIndex = 0; hooks.effectIndex = 0;
    hooks.pendingEffects = [];
    tree = QrScannerSheet({ open: true, onClose });
  }
  function setRef(ref: React.Ref<HTMLVideoElement> | null, node: HTMLVideoElement | null) {
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  }
  function commit() {
    const element = findElement(tree, (el) => el.type === 'video');
    const nextRef = element?.props.ref ?? null;
    if (previewRef !== nextRef) {
      setRef(previewRef, null);
      if (!element) preview = null;
      previewRef = nextRef;
      if (element) {
        preview ??= { srcObject: null, play, readyState: 4, videoWidth: 720, videoHeight: 720 } as unknown as HTMLVideoElement;
        setRef(previewRef, preview);
      }
    }
    for (const { index, setup, deps } of hooks.pendingEffects) {
      hooks.effects[index]?.cleanup?.();
      hooks.effects[index] = { deps, cleanup: setup() || undefined };
    }
    hooks.pendingEffects = [];
  }
  function mount() { render(); commit(); }
  function unmount() {
    setRef(previewRef, null);
    previewRef = null; preview = null;
    for (const effect of hooks.effects) effect.cleanup?.();
    hooks.effects = [];
  }
  function clickRetry() {
    render(); commit(); // The paused render has no video element or ref.
    expect(preview).toBeNull();
    const retry = findElement(tree, (el) => el.type === 'button' && React.Children.toArray(el.props.children).includes('Mở lại máy ảnh'));
    expect(retry).toBeDefined();
    retry!.props.onClick();
    render(); commit(); // The nonce effect queues the starting preview render.
    expect(preview).toBeNull();
  }
  function stream() {
    const stop = vi.fn();
    return { stop, media: { getTracks: () => [{ stop }] } as unknown as MediaStream };
  }

  beforeEach(() => {
    hooks.states = []; hooks.refs = []; hooks.effects = []; hooks.callbacks = []; hooks.pendingEffects = [];
    hooks.push.mockClear();
    preview = null; previewRef = null;
    visibility = Object.assign(new EventTarget(), {
      visibilityState: 'visible' as DocumentVisibilityState,
      documentElement: { style: { overflow: '' } },
    });
    request = deferred<MediaStream>();
    getUserMedia = vi.fn(() => request.promise);
    setInterval = vi.fn(() => 1);
    play = vi.fn().mockResolvedValue(undefined);
    onClose = vi.fn();
    vi.stubGlobal('document', visibility);
    vi.stubGlobal('window', { isSecureContext: true, setInterval, clearInterval: vi.fn() });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    vi.stubGlobal('BarcodeDetector', undefined);
  });
  afterEach(() => { unmount(); vi.unstubAllGlobals(); });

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
    findElement(tree, (el) => el.props['aria-label'] === 'Đóng quét mã QR')!.props.onClick();
    const camera = stream();
    request.resolve(camera.media);
    await settle();
    expect(camera.stop).toHaveBeenCalled();
    expect(play).not.toHaveBeenCalled();
    expect(setInterval).not.toHaveBeenCalled();
  });

  it('stops a late stream after the sheet unmounts', async () => {
    mount();
    unmount();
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
    request = deferred<MediaStream>();
    clickRetry();
    render(); commit(); // Mount the retry's real conditional preview.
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

  it('retains a current permission denial after hiding and returning before retry', async () => {
    mount();
    changeVisibility('hidden');
    render(); commit();
    expect(preview).toBeNull();
    changeVisibility('visible');
    request.reject(new DOMException('Denied', 'NotAllowedError'));
    await settle();
    expect(status().kind).toBe('fallback');
    expect(status().message).toContain('chưa được cấp quyền');
    expect(getUserMedia).toHaveBeenCalledOnce();
    expect(setInterval).not.toHaveBeenCalled();
  });

  it('ignores a permission denial after close even before unmount cleanup', async () => {
    mount();
    changeVisibility('hidden');
    changeVisibility('visible');
    findElement(tree, (el) => el.props['aria-label'] === 'Đóng quét mã QR')!.props.onClick();
    request.reject(new DOMException('Denied', 'NotAllowedError'));
    await settle();
    expect(status().kind).toBe('paused');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('ignores the old permission denial after an explicit retry supersedes it', async () => {
    mount();
    const oldRequest = request;
    changeVisibility('hidden');
    changeVisibility('visible');
    request = deferred<MediaStream>();
    clickRetry();
    render(); commit();
    const camera = stream();
    request.resolve(camera.media);
    await settle();
    oldRequest.reject(new DOMException('Denied', 'NotAllowedError'));
    await settle();
    expect(status().kind).toBe('scanning');
    expect(preview?.srcObject).toBe(camera.media);
    expect(camera.stop).not.toHaveBeenCalled();
  });

  it('invalidates the old permission outcome at retry click before effect cleanup', async () => {
    mount();
    changeVisibility('hidden');
    changeVisibility('visible');
    render(); commit();
    const retry = findElement(tree, (el) => el.type === 'button' && React.Children.toArray(el.props.children).includes('Mở lại máy ảnh'));
    retry!.props.onClick();
    request.reject(new DOMException('Denied', 'NotAllowedError'));
    await settle();
    expect(status().kind).toBe('paused');
    expect(getUserMedia).toHaveBeenCalledOnce();
  });

  it.each(['before', 'after'] as const)('attaches a retried stream resolving %s the conditional preview commit', async (order) => {
    mount();
    changeVisibility('hidden');
    changeVisibility('visible');
    request = deferred<MediaStream>();
    clickRetry();
    const camera = stream();
    if (order === 'before') {
      request.resolve(camera.media);
      await settle();
      // No frame loop may run until an actual preview owns the stream.
      expect(setInterval).not.toHaveBeenCalled();
      expect(status().kind).toBe('starting');
    }
    render(); commit();
    expect(preview).not.toBeNull();
    if (order === 'after') request.resolve(camera.media);
    await settle();
    expect(preview?.srcObject).toBe(camera.media);
    expect(play).toHaveBeenCalledOnce();
    expect(setInterval).toHaveBeenCalledOnce();
    expect(status().kind).toBe('scanning');
    expect(camera.stop).not.toHaveBeenCalled();
  });

  it.each(['hide', 'close'] as const)('does not acquire for a deferred retry after %s before preview commit', (action) => {
    mount();
    changeVisibility('hidden');
    changeVisibility('visible');
    request = deferred<MediaStream>();
    clickRetry();
    if (action === 'hide') changeVisibility('hidden');
    else findElement(tree, (el) => el.props['aria-label'] === 'Đóng quét mã QR')!.props.onClick();
    render(); commit();
    expect(getUserMedia).toHaveBeenCalledOnce();
    expect(setInterval).not.toHaveBeenCalled();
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

  it('keeps the camera paused when an old detector rejects after hiding and returning', async () => {
    const detection = deferred<Array<{ rawValue: string }>>();
    vi.stubGlobal('BarcodeDetector', class { detect() { return detection.promise; } });
    mount();
    request.resolve(stream().media);
    await settle();
    setInterval.mock.calls[0][0]();
    changeVisibility('hidden');
    changeVisibility('visible');
    detection.reject(new Error('Detector unavailable'));
    await settle();
    expect(status().kind).toBe('paused');
    expect(hooks.push).not.toHaveBeenCalled();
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
