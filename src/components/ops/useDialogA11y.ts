'use client';

import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]:not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function computeNextFocusIndex(
  currentIndex: number,
  total: number,
  shiftKey: boolean,
): number {
  if (total <= 0) return -1;
  if (currentIndex < 0 || currentIndex >= total) {
    return shiftKey ? total - 1 : 0;
  }
  if (shiftKey) {
    return currentIndex === 0 ? total - 1 : currentIndex - 1;
  }
  return currentIndex === total - 1 ? 0 : currentIndex + 1;
}

export interface DialogFocusTrapOptions {
  container: HTMLElement | null;
  onClose: () => void;
  doc?: Document;
  returnFocusTo?: HTMLElement | null;
  shouldRestoreFocus?: () => boolean;
  resolveReturnFocus?: (previouslyFocused: HTMLElement | null) => HTMLElement | null;
}

function isFocusableElement(el: HTMLElement, doc: Document): boolean {
  if (el.getAttribute('tabindex') === '-1') return false;
  if (el.getAttribute('aria-hidden') === 'true') return false;
  if (typeof el.closest === 'function' && el.closest('[aria-hidden="true"]')) return false;
  if (el.offsetParent === null && el !== doc.activeElement) return false;
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    try {
      const style = window.getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none') return false;
    } catch {
      // Ignore synthetic elements in unit tests.
    }
  }
  return true;
}

/**
 * Gắn bẫy focus thuần DOM cho hộp thoại / lớp phủ:
 * - Lưu phần tử mở (ưu tiên `returnFocusTo` nếu được truyền) và trả focus khi đóng.
 * - Đưa focus vào điều khiển đầu tiên trong hộp thoại khi mở.
 * - Đóng khi bấm Escape.
 * - Giữ Tab / Shift+Tab quay vòng bên trong hộp thoại, bỏ qua phần tử ẩn (`tabindex="-1"`, `aria-hidden="true"`).
 */
export function attachDialogFocusTrap({
  container,
  onClose,
  doc = document,
  returnFocusTo = null,
  shouldRestoreFocus,
  resolveReturnFocus,
}: DialogFocusTrapOptions): () => void {
  const activeBefore =
    doc.activeElement && typeof (doc.activeElement as HTMLElement).focus === 'function'
      ? (doc.activeElement as HTMLElement)
      : null;
  const previouslyFocused = returnFocusTo ?? activeBefore;

  const getFocusables = (): HTMLElement[] => {
    if (!container) return [];
    return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) =>
      isFocusableElement(el, doc),
    );
  };

  // Move initial focus inside dialog once when opened
  const focusables = getFocusables();
  if (focusables.length > 0) {
    focusables[0].focus();
  } else if (container && typeof container.focus === 'function') {
    container.focus();
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key === 'Tab') {
      const items = getFocusables();
      if (items.length === 0) {
        event.preventDefault();
        container?.focus();
        return;
      }
      const active =
        doc.activeElement && typeof (doc.activeElement as HTMLElement).focus === 'function'
          ? (doc.activeElement as HTMLElement)
          : null;
      const currentIdx = active ? items.indexOf(active) : -1;
      const nextIdx = computeNextFocusIndex(currentIdx, items.length, event.shiftKey);
      event.preventDefault();
      if (nextIdx >= 0 && items[nextIdx]) {
        items[nextIdx].focus();
      }
    }
  };

  doc.addEventListener('keydown', handleKeyDown);
  return () => {
    doc.removeEventListener('keydown', handleKeyDown);
    if (shouldRestoreFocus && !shouldRestoreFocus()) return;
    const focusTarget = resolveReturnFocus
      ? resolveReturnFocus(previouslyFocused)
      : previouslyFocused;
    if (
      focusTarget &&
      focusTarget.isConnected !== false &&
      typeof focusTarget.focus === 'function'
    ) {
      focusTarget.focus();
    }
  };
}

export interface UseDialogA11yOptions {
  returnFocusRef?: RefObject<HTMLElement | null>;
  shouldRestoreFocus?: () => boolean;
  resolveReturnFocus?: (previouslyFocused: HTMLElement | null) => HTMLElement | null;
}

/**
 * Accessible modal/drawer keyboard handler:
 * - Captures previous focused trigger element (or explicit `returnFocusRef`) and restores focus on close
 * - Moves focus into the dialog on open
 * - Closes on Escape
 * - Traps Tab / Shift+Tab within dialog focusable elements
 */
export function useDialogA11y(
  open: boolean,
  onClose: () => void,
  containerRef: RefObject<HTMLElement | null>,
  options?: UseDialogA11yOptions,
): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const shouldRestoreRef = useRef(options?.shouldRestoreFocus);
  shouldRestoreRef.current = options?.shouldRestoreFocus;
  const resolveReturnFocusRef = useRef(options?.resolveReturnFocus);
  resolveReturnFocusRef.current = options?.resolveReturnFocus;
  const returnFocusRef = options?.returnFocusRef;

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    return attachDialogFocusTrap({
      container: containerRef.current,
      onClose: () => onCloseRef.current(),
      doc: document,
      returnFocusTo: returnFocusRef?.current ?? null,
      shouldRestoreFocus: () => shouldRestoreRef.current?.() ?? true,
      resolveReturnFocus: (prev) =>
        resolveReturnFocusRef.current ? resolveReturnFocusRef.current(prev) : prev,
    });
  }, [open, containerRef, returnFocusRef]);
}
