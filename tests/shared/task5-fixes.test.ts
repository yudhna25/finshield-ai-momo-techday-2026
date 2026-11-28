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
    const opsSrc = readFileSync(join(ROOT, 'src/app/(ops)/ops/page.tsx'), 'utf8');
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
    expect(shellSrc).toContain('min-h-[48px]');
    expect(shellSrc).toContain('lg:min-h-[40px]');
    expect(tourSrc).toContain('min-h-[48px]');
    expect(tourSrc).toContain('lg:min-h-[40px]');
  });
});
