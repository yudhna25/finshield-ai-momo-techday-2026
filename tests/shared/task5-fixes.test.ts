import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { shouldOfferSafetyLock } from '@/components/shield/safety-lock';
import {
  buildQrIntakeSubmission,
  consumeQrQueryParam,
  createQrIntakeTracker,
  resetQrIntakeTracker,
  stripQrQueryFromUrl,
} from '@/components/consumer/qr-intake';
import {
  ACTIVE_JUDGE_TOUR_STEP_IDS,
  TOUR_PROGRESS_KEY,
  normalizeTourSteps,
  readTourSteps,
} from '@/components/shared/ThemeProvider';
import {
  fetchOpsSessionState,
  resolveOpsViewState,
} from '@/app/(ops)/ops/ops-session-view';
import { attachDialogFocusTrap } from '@/components/ops/useDialogA11y';
import {
  MANUAL_CHECK_INPUT_SELECTOR,
  planManualCheckLinkClick,
  resolveQrCloseFocusTarget,
  type QrCloseFocusPlan,
} from '@/components/consumer/qr-camera';

const ROOT = process.cwd();

describe('Task 5 Fix Round 1 — I1 & I2: QR intake preserves call flag and supports repeat scans', () => {
  it('I1: preserves isOnSuspiciousCall=true when receiving a QR payload on an already-open check page', () => {
    const vietQr = '00020101021138570010A00000072701270006970436011301234567890120208QRIBFTTA53037045802VN6304ABCD';
    const withCall = buildQrIntakeSubmission(vietQr, { isOnSuspiciousCall: true }, 'cs-test-1');
    expect(withCall).not.toBeNull();
    expect(withCall!.nextForm.isOnSuspiciousCall).toBe(true);
    expect(withCall!.nextForm.content).toBe(vietQr);
    expect(withCall!.request.isOnSuspiciousCall).toBe(true);
    expect(withCall!.request.channel).toBe('QR_SCAN');
    expect(withCall!.request.qrPayload).toBe(vietQr);
    expect(shouldOfferSafetyLock({ riskLevel: 'CRITICAL' }, Boolean(withCall!.request.isOnSuspiciousCall))).toBe(true);

    const urlQr = 'https://verify-gift.example/claim';
    const urlWithCall = buildQrIntakeSubmission(urlQr, { isOnSuspiciousCall: true }, 'cs-test-1');
    expect(urlWithCall).not.toBeNull();
    expect(urlWithCall!.nextForm.isOnSuspiciousCall).toBe(true);
    expect(urlWithCall!.request.isOnSuspiciousCall).toBe(true);
    expect(urlWithCall!.request.channel).toBe('QR_SCAN');
    expect(urlWithCall!.request.qrPayload).toBe(urlQr);
  });

  it('I1: preserves isOnSuspiciousCall=false when receiving a QR payload while not on a suspicious call', () => {
    const vietQr = '00020101021138570010A00000072701270006970436011301234567890120208QRIBFTTA53037045802VN6304ABCD';
    const withoutCall = buildQrIntakeSubmission(vietQr, { isOnSuspiciousCall: false }, 'cs-test-2');
    expect(withoutCall).not.toBeNull();
    expect(withoutCall!.nextForm.isOnSuspiciousCall).toBe(false);
    expect(withoutCall!.request.isOnSuspiciousCall).toBeUndefined();
    expect(shouldOfferSafetyLock({ riskLevel: 'CRITICAL' }, Boolean(withoutCall!.request.isOnSuspiciousCall))).toBe(false);
  });

  it('I2: A -> start over -> A produces exactly 2 runs, while a single query arrival produces only 1 run', () => {
    const tracker = createQrIntakeTracker();
    const payloadA = 'https://pay-confirm.example/qr-A';
    const analyzeSpy = vi.fn();

    // First arrival of ?qr=A
    const run1 = consumeQrQueryParam(tracker, payloadA, { isOnSuspiciousCall: false }, 'cs-1');
    expect(run1).not.toBeNull();
    expect(run1!.shouldStripQuery).toBe(true);
    analyzeSpy(run1!.request);

    // Duplicate effect fires (e.g. StrictMode / re-render before router.replace completes) -> MUST NOT re-run
    const dup1 = consumeQrQueryParam(tracker, payloadA, { isOnSuspiciousCall: false }, 'cs-1');
    const dup2 = consumeQrQueryParam(tracker, payloadA, { isOnSuspiciousCall: false }, 'cs-1');
    expect(dup1).toBeNull();
    expect(dup2).toBeNull();
    expect(analyzeSpy).toHaveBeenCalledTimes(1);

    // Query param is stripped from URL, preserving unrelated params
    expect(stripQrQueryFromUrl('/kiem-tra', 'qr=' + encodeURIComponent(payloadA))).toBe('/kiem-tra');
    expect(stripQrQueryFromUrl('/kiem-tra', 'foo=1&qr=' + encodeURIComponent(payloadA))).toBe('/kiem-tra?foo=1');

    // URL now has no ?qr=, and user clicks "Kiểm tra nội dung khác"
    expect(consumeQrQueryParam(tracker, null, { isOnSuspiciousCall: false }, 'cs-1')).toBeNull();
    resetQrIntakeTracker(tracker);

    // Second scan of the EXACT SAME payload A -> MUST run a second time
    const run2 = consumeQrQueryParam(tracker, payloadA, { isOnSuspiciousCall: true }, 'cs-1');
    expect(run2).not.toBeNull();
    expect(run2!.request.isOnSuspiciousCall).toBe(true);
    analyzeSpy(run2!.request);

    expect(analyzeSpy).toHaveBeenCalledTimes(2);
  });

  it('I1 & I2: wires qr-intake helper and instant replaceState query consumption inside /kiem-tra page', () => {
    const pageSrc = readFileSync(join(ROOT, 'src/app/(consumer)/kiem-tra/page.tsx'), 'utf8');
    expect(pageSrc).toContain('consumeQrQueryParam');
    expect(pageSrc).toContain('stripQrQueryFromUrl');
    expect(pageSrc).toContain('window.history.replaceState(');
    expect(pageSrc).not.toContain('const nextForm: ShieldFormValues = { ...EMPTY_FORM, content: trimmed }');
  });
});

describe('Task 5 Fix Round 1 — I3: direct links to /kiem-tra', () => {
  it('routes StoryExperience "Thử kiểm tra ngay" and PolicyApprovalPanel consumer link directly to /kiem-tra', () => {
    const storySrc = readFileSync(join(ROOT, 'src/components/consumer/StoryExperience.tsx'), 'utf8');
    expect(storySrc).toMatch(/<Link\s+href="\/kiem-tra"[^>]*>\s*Thử kiểm tra ngay\s*<\/Link>/);
    expect(storySrc).not.toMatch(/<Link\s+href="\/"[^>]*>\s*Thử kiểm tra ngay\s*<\/Link>/);

    const policySrc = readFileSync(join(ROOT, 'src/components/ops/PolicyApprovalPanel.tsx'), 'utf8');
    expect(policySrc).toMatch(/<Link[\s\S]*?href="\/kiem-tra"[\s\S]*?>\s*<span>Kiểm chứng luật tại Consumer \(\/kiem-tra\)<\/span>/);
    expect(policySrc).not.toContain('Kiểm chứng luật tại Consumer (/)');
  });
});

describe('Task 5 Fix Round 1 — I4: dedicated community_feed tour step & legacy progress migration', () => {
  it('uses a dedicated community_feed step id and strips legacy guardian_or_brake from stored progress', () => {
    expect(ACTIVE_JUDGE_TOUR_STEP_IDS).toEqual([
      'scan_consumer',
      'community_feed',
      'ops_investigate_approve',
      'api_v1_test',
    ]);

    expect(
      normalizeTourSteps([
        'scan_consumer',
        'guardian_or_brake',
        'ops_investigate_approve',
        'scan_consumer',
        'unknown_step',
        42,
      ]),
    ).toEqual(['scan_consumer', 'ops_investigate_approve']);

    const store = new Map<string, string>([
      [TOUR_PROGRESS_KEY, JSON.stringify(['scan_consumer', 'guardian_or_brake', 'api_v1_test'])],
    ]);
    const fakeStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };

    const migrated = readTourSteps(fakeStorage);
    expect(migrated).toEqual(['scan_consumer', 'api_v1_test']);
    expect(JSON.parse(store.get(TOUR_PROGRESS_KEY)!)).toEqual(['scan_consumer', 'api_v1_test']);
  });

  it('marks community_feed on / visit and never marks it from brake/lock/guardian actions on /kiem-tra', () => {
    const popoverSrc = readFileSync(join(ROOT, 'src/components/shared/JudgeTourPopover.tsx'), 'utf8');
    const providerSrc = readFileSync(join(ROOT, 'src/components/shared/ThemeProvider.tsx'), 'utf8');
    const checkPageSrc = readFileSync(join(ROOT, 'src/app/(consumer)/kiem-tra/page.tsx'), 'utf8');

    expect(popoverSrc).toContain("id: 'community_feed'");
    expect(popoverSrc).not.toContain("id: 'guardian_or_brake'");
    expect(providerSrc).toContain("pathname === '/'");
    expect(providerSrc).toContain("markTourStep('community_feed')");
    expect(checkPageSrc).not.toContain("markTourStep('guardian_or_brake')");
    expect(checkPageSrc).not.toContain("markTourStep('community_feed')");
  });
});

describe('Task 5 Fix Round 1 — I5: /ops shows waiting state until session check completes (no dashboard flash)', () => {
  it('stays in checking state while /api/ops/session is delayed, then resolves to gate or workspace', async () => {
    expect(resolveOpsViewState(false, null)).toBe('checking');
    expect(resolveOpsViewState(true, null)).toBe('gate');
    expect(resolveOpsViewState(true, 'Analyst #01')).toBe('workspace');

    // Simulate a delayed unauthenticated /api/ops/session response
    let resolveDelayed!: (value: Response) => void;
    const delayedFetch = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveDelayed = resolve;
        }),
    ) as unknown as typeof fetch;

    let currentState = resolveOpsViewState(false, null);
    const pending = fetchOpsSessionState(delayedFetch).then((res) => {
      currentState = resolveOpsViewState(true, res.analystName);
      return res;
    });

    // While response is delayed, dashboard MUST NOT be selected
    await Promise.resolve();
    expect(currentState).toBe('checking');

    resolveDelayed(
      new Response(
        JSON.stringify({ authenticated: false, passcodeRequired: true, dbMode: 'in-memory' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const unauth = await pending;
    expect(unauth.authenticated).toBe(false);
    expect(unauth.passcodeRequired).toBe(true);
    expect(currentState).toBe('gate');

    // Simulate authenticated session response
    const authFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            authenticated: true,
            passcodeRequired: true,
            dbMode: 'in-memory',
            session: { analystName: 'Analyst #01', mode: 'VERIFIED' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
    ) as unknown as typeof fetch;

    const auth = await fetchOpsSessionState(authFetch);
    expect(resolveOpsViewState(true, auth.analystName)).toBe('workspace');
  });

  it('renders a checking branch before gate or workspace in /ops page', () => {
    const opsSrc = readFileSync(join(ROOT, 'src/components/ops/OpsWorkspace.tsx'), 'utf8');
    expect(opsSrc).toContain('resolveOpsViewState');
    expect(opsSrc).toContain("viewState === 'checking'");
    expect(opsSrc).toContain("viewState === 'gate'");
    expect(opsSrc).not.toContain('{sessionChecked && !analystName ? (');
  });
});

describe('Task 5 Fix Round 1 — I6: QR modal traps Tab/Shift+Tab, closes on Escape, restores focus to both openers', () => {
  function makeMockEnv() {
    let activeEl: MockEl | null = null;
    const listeners = new Map<string, Set<(e: FakeKeyEvent) => void>>();

    interface FakeKeyEvent {
      key: string;
      shiftKey?: boolean;
      defaultPrevented: boolean;
      preventDefault(): void;
    }

    interface MockEl {
      id: string;
      offsetParent: object | null;
      isConnected: boolean;
      attrs: Record<string, string | null>;
      focus: ReturnType<typeof vi.fn>;
      getAttribute(name: string): string | null;
      closest(selector: string): MockEl | null;
      querySelectorAll?: (selector: string) => MockEl[];
    }

    const createEl = (
      id: string,
      opts: { tabIndex?: string; ariaHidden?: string; visible?: boolean } = {},
    ): MockEl => {
      const el: MockEl = {
        id,
        offsetParent: opts.visible === false ? null : {},
        isConnected: true,
        attrs: {
          tabindex: opts.tabIndex ?? null,
          'aria-hidden': opts.ariaHidden ?? null,
        },
        focus: vi.fn(() => {
          activeEl = el;
        }),
        getAttribute(name: string) {
          return this.attrs[name] ?? null;
        },
        closest(selector: string) {
          if (selector === '[aria-hidden="true"]' && this.attrs['aria-hidden'] === 'true') {
            return this;
          }
          return null;
        },
      };
      return el;
    };

    const doc = {
      get activeElement() {
        return activeEl;
      },
      addEventListener(type: string, fn: (e: FakeKeyEvent) => void) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(fn);
      },
      removeEventListener(type: string, fn: (e: FakeKeyEvent) => void) {
        listeners.get(type)?.delete(fn);
      },
      dispatchKey(key: string, shiftKey = false): FakeKeyEvent {
        const evt: FakeKeyEvent = {
          key,
          shiftKey,
          defaultPrevented: false,
          preventDefault() {
            this.defaultPrevented = true;
          },
        };
        for (const fn of listeners.get('keydown') ?? []) fn(evt);
        return evt;
      },
    };

    return { createEl, doc, getActive: () => activeEl };
  }

  it('traps Tab/Shift+Tab inside QR dialog, skips tabIndex=-1/aria-hidden file input, and restores focus on Escape for both openers', () => {
    const env = makeMockEnv();
    const bottomNavQrBtn = env.createEl('bottom-nav-qr');
    const homeQrBtn = env.createEl('home-qr-btn');

    const closeBtn = env.createEl('qr-close');
    const uploadBtn = env.createEl('qr-upload');
    const checkLink = env.createEl('qr-check-link');
    const hiddenFileInput = env.createEl('qr-hidden-input', { tabIndex: '-1', ariaHidden: 'true' });

    const dialog = env.createEl('qr-dialog');
    dialog.querySelectorAll = () => [closeBtn, uploadBtn, checkLink, hiddenFileInput];

    for (const opener of [bottomNavQrBtn, homeQrBtn]) {
      opener.focus();
      expect(env.getActive()).toBe(opener);

      const onClose = vi.fn();
      const cleanup = attachDialogFocusTrap({
        container: dialog as unknown as HTMLElement,
        onClose,
        doc: env.doc as unknown as Document,
        returnFocusTo: opener as unknown as HTMLElement,
      });

      // Initial focus moves to first visible control inside dialog
      expect(env.getActive()).toBe(closeBtn);

      // Forward Tab cycles strictly inside dialog and skips hiddenFileInput
      env.doc.dispatchKey('Tab', false);
      expect(env.getActive()).toBe(uploadBtn);

      env.doc.dispatchKey('Tab', false);
      expect(env.getActive()).toBe(checkLink);

      env.doc.dispatchKey('Tab', false);
      expect(env.getActive()).toBe(closeBtn);

      // Shift+Tab wraps backwards from first element to last visible element
      env.doc.dispatchKey('Tab', true);
      expect(env.getActive()).toBe(checkLink);

      env.doc.dispatchKey('Tab', true);
      expect(env.getActive()).toBe(uploadBtn);

      // Escape triggers close callback, and cleanup restores focus to the exact opener button
      const esc = env.doc.dispatchKey('Escape');
      expect(esc.defaultPrevented).toBe(true);
      expect(onClose).toHaveBeenCalledTimes(1);

      cleanup();
      expect(env.getActive()).toBe(opener);
    }
  });

  it('wires opener trigger capture in AppShell and forwards returnFocusRef to QrScannerSheet', () => {
    const shellSrc = readFileSync(join(ROOT, 'src/components/shared/AppShell.tsx'), 'utf8');
    const sheetSrc = readFileSync(join(ROOT, 'src/components/consumer/QrScannerSheet.tsx'), 'utf8');
    expect(shellSrc).toContain('returnFocusRef');
    expect(sheetSrc).toContain('returnFocusRef');
    expect(sheetSrc).toContain('useDialogA11y');
  });
});

describe('Task 5 Fix Round 1 — I7: mobile explanatory text >= 16px and scales in Easy-Read', () => {
  const pages = [
    'src/app/(consumer)/page.tsx',
    'src/app/(consumer)/toi/page.tsx',
    'src/app/(consumer)/tu-ve/page.tsx',
  ];

  it('avoids hardcoded <16px pixel font sizes on explanatory body copy and uses rem-based sizes that scale with html.fs-easy-read', () => {
    for (const relPath of pages) {
      const src = readFileSync(join(ROOT, relPath), 'utf8');
      // No explanatory paragraphs or hints stuck at 13px–15.5px hardcoded px
      expect(src, `${relPath} should not use hardcoded <16px px sizes on body copy`).not.toMatch(
        /text-\[(?:13|13\.5|14|14\.5|15|15\.5)px\]/,
      );
      // Uses rem-based text-base so html.fs-easy-read (font-size: 114%) scales both <p> and nested <span>
      expect(src, `${relPath} should use rem-based text-base`).toContain('text-base');
    }

    const css = readFileSync(join(ROOT, 'src/app/globals.css'), 'utf8');
    expect(css).toMatch(/html\.fs-easy-read\s*\{\s*font-size:\s*114%/);
  });
});

describe('Task 5 Fix Round 1 — I8: >= 48px touch targets throughout BottomNav viewport range (< lg)', () => {
  it('keeps header/mode/tour controls >= 48px below lg (including 800px) where BottomNav is visible', () => {
    const modeSrc = readFileSync(join(ROOT, 'src/components/shared/ModeSwitch.tsx'), 'utf8');
    const shellSrc = readFileSync(join(ROOT, 'src/components/shared/AppShell.tsx'), 'utf8');
    const tourSrc = readFileSync(join(ROOT, 'src/components/shared/JudgeTourPopover.tsx'), 'utf8');
    const bottomNavSrc = readFileSync(join(ROOT, 'src/components/shared/BottomNav.tsx'), 'utf8');

    expect(bottomNavSrc).toContain('lg:hidden');

    // None of these controls may shrink below 48px at md: (768px) while BottomNav is still active
    expect(modeSrc).not.toMatch(/md:min-h-\[(?:3\d|4[0-7])px\]/);
    expect(shellSrc).not.toMatch(/md:min-h-\[(?:3\d|4[0-7])px\]/);
    expect(shellSrc).not.toMatch(/md:min-w-\[(?:3\d|4[0-7])px\]/);
    expect(tourSrc).not.toMatch(/md:min-h-\[(?:3\d|4[0-7])px\]/);

    // They stay min-h-[48px] below lg and only compact at lg:
    expect(modeSrc).toContain('min-h-[48px]');
    expect(modeSrc).toContain('lg:min-h-[38px]');
    // Thanh trên mới (redesign 30/11): nút ☰ và Trợ lý AI 48×48.
    expect(shellSrc).toContain('h-12 w-12');
    expect(tourSrc).toContain('min-h-[48px]');
    expect(tourSrc).toContain('lg:min-h-[40px]');
  });
});

describe('Task 5 Fix Round 2 — N1: QR sheet manual-entry link focus restoration', () => {
  function makeFocusDom(opts: { hasManualInput?: boolean; inputHidden?: boolean } = {}) {
    interface FakeEl {
      id: string;
      tagName: string;
      hidden: boolean;
      offsetParent: object | null;
      isConnected: boolean;
      attrs: Record<string, string | null>;
      focus: ReturnType<typeof vi.fn>;
      getAttribute(name: string): string | null;
      closest(selector: string): FakeEl | null;
      querySelectorAll?: (selector: string) => FakeEl[];
    }

    const body: FakeEl = {
      id: 'body',
      tagName: 'BODY',
      hidden: false,
      offsetParent: {},
      isConnected: true,
      attrs: {},
      focus: vi.fn(),
      getAttribute: () => null,
      closest: () => null,
    };

    let activeEl: FakeEl = body;
    const listeners = new Map<string, Set<(e: { key: string; shiftKey?: boolean; defaultPrevented: boolean; preventDefault(): void }) => void>>();

    const createEl = (
      id: string,
      tagName: string,
      elOpts: { tabIndex?: string; ariaHidden?: string; hidden?: boolean } = {},
    ): FakeEl => {
      const el: FakeEl = {
        id,
        tagName,
        hidden: Boolean(elOpts.hidden),
        offsetParent: elOpts.hidden ? null : {},
        isConnected: true,
        attrs: {
          tabindex: elOpts.tabIndex ?? null,
          'aria-hidden': elOpts.ariaHidden ?? null,
        },
        focus: vi.fn(() => {
          activeEl = el;
        }),
        getAttribute(name: string) {
          return this.attrs[name] ?? null;
        },
        closest(selector: string) {
          if (selector === '[aria-hidden="true"]' && this.attrs['aria-hidden'] === 'true') return this;
          if (selector === '[hidden]' && this.hidden) return this;
          return null;
        },
      };
      return el;
    };

    const opener = createEl('bottom-nav-qr', 'BUTTON');
    const closeBtn = createEl('qr-close', 'BUTTON');
    const manualLink = createEl('qr-manual-link', 'A');
    const dialog = createEl('qr-dialog', 'DIV');
    dialog.querySelectorAll = () => [closeBtn, manualLink];

    const manualInput = opts.hasManualInput
      ? createEl('manual-check-textarea', 'TEXTAREA', { hidden: opts.inputHidden })
      : null;

    const doc = {
      get activeElement() {
        return activeEl;
      },
      querySelector(selector: string) {
        if (selector === MANUAL_CHECK_INPUT_SELECTOR) return manualInput;
        return null;
      },
      addEventListener(
        type: string,
        fn: (e: { key: string; shiftKey?: boolean; defaultPrevented: boolean; preventDefault(): void }) => void,
      ) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(fn);
      },
      removeEventListener(
        type: string,
        fn: (e: { key: string; shiftKey?: boolean; defaultPrevented: boolean; preventDefault(): void }) => void,
      ) {
        listeners.get(type)?.delete(fn);
      },
      /** Simulate browser resetting activeElement to BODY when the dialog unmounts. */
      unmountDialog() {
        dialog.isConnected = false;
        closeBtn.isConnected = false;
        manualLink.isConnected = false;
        if (activeEl === closeBtn || activeEl === manualLink || activeEl === dialog) {
          activeEl = body;
        }
      },
    };

    return {
      body,
      opener,
      closeBtn,
      manualLink,
      dialog,
      manualInput,
      doc,
      unmountDialog: () => doc.unmountDialog(),
      getActive: () => activeEl,
    };
  }

  it('Case 1 (normal dismiss): restores focus to the QR opener button when closed normally', () => {
    const dom = makeFocusDom({ hasManualInput: true });
    dom.opener.focus();

    const closePlan: { current: QrCloseFocusPlan } = { current: 'restore-opener' };
    const cleanup = attachDialogFocusTrap({
      container: dom.dialog as unknown as HTMLElement,
      onClose: () => {},
      doc: dom.doc as unknown as Document,
      returnFocusTo: dom.opener as unknown as HTMLElement,
      shouldRestoreFocus: () => closePlan.current !== 'skip-restore',
      resolveReturnFocus: (prev) =>
        resolveQrCloseFocusTarget(closePlan.current, prev, dom.doc as unknown as Document),
    });

    expect(dom.getActive()).toBe(dom.closeBtn);

    // Normal dismiss (Escape / X / backdrop) unmounts dialog -> cleanup must restore opener
    dom.unmountDialog();
    expect(dom.getActive()).toBe(dom.body);
    cleanup();
    expect(dom.getActive()).toBe(dom.opener);
  });

  it('Case 2 (manual link while already on /kiem-tra): focuses manual input, falls back to opener if input absent, and restores opener on Ctrl+click', () => {
    // 2a: Normal click on /kiem-tra with manual textarea mounted -> preventDefault + focus textarea
    const samePage = planManualCheckLinkClick('/kiem-tra', { button: 0 });
    expect(samePage).toEqual({ focusPlan: 'focus-manual-input', preventDefault: true });
    expect(planManualCheckLinkClick('/kiem-tra/', { button: 0 })).toEqual({
      focusPlan: 'focus-manual-input',
      preventDefault: true,
    });

    const domWithInput = makeFocusDom({ hasManualInput: true });
    domWithInput.opener.focus();
    const planRef: { current: QrCloseFocusPlan } = { current: 'restore-opener' };
    const cleanupWithInput = attachDialogFocusTrap({
      container: domWithInput.dialog as unknown as HTMLElement,
      onClose: () => {},
      doc: domWithInput.doc as unknown as Document,
      returnFocusTo: domWithInput.opener as unknown as HTMLElement,
      shouldRestoreFocus: () => planRef.current !== 'skip-restore',
      resolveReturnFocus: (prev) =>
        resolveQrCloseFocusTarget(planRef.current, prev, domWithInput.doc as unknown as Document),
    });

    domWithInput.manualLink.focus();
    planRef.current = samePage.focusPlan;
    domWithInput.unmountDialog();
    expect(domWithInput.getActive()).toBe(domWithInput.body);
    cleanupWithInput();
    expect(domWithInput.getActive()).toBe(domWithInput.manualInput);

    // 2b: Same page /kiem-tra when manual textarea is temporarily unmounted (e.g. mid-analysis) -> fallback to opener (never BODY)
    const domNoInput = makeFocusDom({ hasManualInput: false });
    domNoInput.opener.focus();
    const fallbackPlanRef: { current: QrCloseFocusPlan } = { current: 'restore-opener' };
    const cleanupNoInput = attachDialogFocusTrap({
      container: domNoInput.dialog as unknown as HTMLElement,
      onClose: () => {},
      doc: domNoInput.doc as unknown as Document,
      returnFocusTo: domNoInput.opener as unknown as HTMLElement,
      shouldRestoreFocus: () => fallbackPlanRef.current !== 'skip-restore',
      resolveReturnFocus: (prev) =>
        resolveQrCloseFocusTarget(fallbackPlanRef.current, prev, domNoInput.doc as unknown as Document),
    });

    domNoInput.manualLink.focus();
    fallbackPlanRef.current = samePage.focusPlan;
    domNoInput.unmountDialog();
    cleanupNoInput();
    expect(domNoInput.getActive()).toBe(domNoInput.opener);

    // 2b-hidden: Manual textarea present in DOM but hidden -> still falls back to opener (never BODY)
    const domHiddenInput = makeFocusDom({ hasManualInput: true, inputHidden: true });
    domHiddenInput.opener.focus();
    const hiddenPlanRef: { current: QrCloseFocusPlan } = { current: 'restore-opener' };
    const cleanupHiddenInput = attachDialogFocusTrap({
      container: domHiddenInput.dialog as unknown as HTMLElement,
      onClose: () => {},
      doc: domHiddenInput.doc as unknown as Document,
      returnFocusTo: domHiddenInput.opener as unknown as HTMLElement,
      shouldRestoreFocus: () => hiddenPlanRef.current !== 'skip-restore',
      resolveReturnFocus: (prev) =>
        resolveQrCloseFocusTarget(hiddenPlanRef.current, prev, domHiddenInput.doc as unknown as Document),
    });
    domHiddenInput.manualLink.focus();
    hiddenPlanRef.current = samePage.focusPlan;
    domHiddenInput.unmountDialog();
    cleanupHiddenInput();
    expect(domHiddenInput.getActive()).toBe(domHiddenInput.opener);

    // 2c: Ctrl/Cmd/Shift/Alt/middle-click opens new tab without navigating current tab -> do NOT preventDefault, restore opener (never BODY)
    for (const modEvent of [
      { ctrlKey: true, button: 0 },
      { metaKey: true, button: 0 },
      { shiftKey: true, button: 0 },
      { altKey: true, button: 0 },
      { button: 1 },
      { button: 0, nativeEvent: { which: 2 } },
      { button: 0, currentTarget: { getAttribute: (n: string) => (n === 'target' ? '_blank' : null) } },
      { button: 0, currentTarget: { hasAttribute: (n: string) => n === 'download' } },
    ]) {
      expect(planManualCheckLinkClick('/', modEvent)).toEqual({
        focusPlan: 'restore-opener',
        preventDefault: false,
      });
      expect(planManualCheckLinkClick('/kiem-tra', modEvent)).toEqual({
        focusPlan: 'restore-opener',
        preventDefault: false,
      });
    }

    const domCtrlClick = makeFocusDom({ hasManualInput: true });
    domCtrlClick.opener.focus();
    const ctrlPlanRef: { current: QrCloseFocusPlan } = { current: 'restore-opener' };
    const cleanupCtrl = attachDialogFocusTrap({
      container: domCtrlClick.dialog as unknown as HTMLElement,
      onClose: () => {},
      doc: domCtrlClick.doc as unknown as Document,
      returnFocusTo: domCtrlClick.opener as unknown as HTMLElement,
      shouldRestoreFocus: () => ctrlPlanRef.current !== 'skip-restore',
      resolveReturnFocus: (prev) =>
        resolveQrCloseFocusTarget(ctrlPlanRef.current, prev, domCtrlClick.doc as unknown as Document),
    });

    domCtrlClick.manualLink.focus();
    ctrlPlanRef.current = planManualCheckLinkClick('/', { ctrlKey: true, button: 0 }).focusPlan;
    domCtrlClick.unmountDialog();
    cleanupCtrl();
    expect(domCtrlClick.getActive()).toBe(domCtrlClick.opener);
  });

  it('Case 3 (manual link when navigating away from another route): skips restoring focus to old opener and allows Next.js navigation', () => {
    for (const route of ['/', '/toi', '/tu-ve', '/ops']) {
      const navPlan = planManualCheckLinkClick(route, { button: 0 });
      expect(navPlan).toEqual({ focusPlan: 'skip-restore', preventDefault: false });
    }

    const domNav = makeFocusDom({ hasManualInput: false });
    domNav.opener.focus();
    const navPlanRef: { current: QrCloseFocusPlan } = { current: 'restore-opener' };
    const cleanupNav = attachDialogFocusTrap({
      container: domNav.dialog as unknown as HTMLElement,
      onClose: () => {},
      doc: domNav.doc as unknown as Document,
      returnFocusTo: domNav.opener as unknown as HTMLElement,
      shouldRestoreFocus: () => navPlanRef.current !== 'skip-restore',
      resolveReturnFocus: (prev) =>
        resolveQrCloseFocusTarget(navPlanRef.current, prev, domNav.doc as unknown as Document),
    });

    domNav.opener.focus.mockClear();
    domNav.manualLink.focus();
    navPlanRef.current = planManualCheckLinkClick('/', { button: 0 }).focusPlan;
    domNav.unmountDialog();
    cleanupNav();

    // Must NOT bounce focus back to the departing route's opener button
    expect(domNav.opener.focus).not.toHaveBeenCalled();
    expect(domNav.getActive()).not.toBe(domNav.opener);
  });

  it('wires manual input marker in UniversalShieldBox and route/modifier-aware focus plan in QrScannerSheet', () => {
    const boxSrc = readFileSync(join(ROOT, 'src/components/consumer/UniversalShieldBox.tsx'), 'utf8');
    const sheetSrc = readFileSync(join(ROOT, 'src/components/consumer/QrScannerSheet.tsx'), 'utf8');

    expect(boxSrc).toContain('data-manual-check-input="true"');
    expect(sheetSrc).toContain('usePathname');
    expect(sheetSrc).toContain('planManualCheckLinkClick');
    expect(sheetSrc).toContain('resolveQrCloseFocusTarget');
    expect(sheetSrc).toContain('resolveReturnFocus');
    expect(sheetSrc).not.toContain('navigatingAwayRef.current = true');
  });
});
