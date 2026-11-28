# FinShield Mobile: Community Feed + AI Assistant — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reshape FinShield into a mobile-first, wallet-style app with two modes (Người dùng / Chuyên viên), a public moderated community feed, an AI chat whose main job is the after-scam plan, camera QR scanning and a charity check, without breaking anything that runs today.

**Architecture:** Approach A from the spec: keep the single Next.js 15 App Router app. Replace the top `Navbar` with an app shell (bottom tab bar on mobile, left rail on desktop, mode switch), move the existing check screen to `/kiem-tra`, turn `/` into the feed, and split `/ops` into five tab routes. New data lives in four new tables (migration `004`) behind a new `CommunityRepo` with in-memory and Supabase implementations, following the existing repo pattern. The assistant is an intent router over fixed flows; every phone number, account number and official link comes from sourced data files, never from the model.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript, Tailwind v4, Supabase (Postgres + RLS), DeepSeek via `src/lib/ai/deepseek-client.ts`, Vitest, `jsqr` (already installed), `lucide-react` (already installed).

**Spec:** [`docs/superpowers/specs/2026-11-28-mobile-community-assistant-upgrade-design.md`](../specs/2026-11-28-mobile-community-assistant-upgrade-design.md) (APPROVED 28/11). Read it before any task; section numbers below (§x) point into it.

## Global Constraints

- Feature Freeze `01/12 23:59`; nothing may change after `03/12 23:59:59` (Điều 10.5). Build order and cut order are fixed by spec §2.18; if a day slips, cut in that order, never the "Không cắt" list.
- Frozen files change **only** under `ADR-010` (Task 1) and only these: `src/app/layout.tsx`, `src/components/shared/*` (shell replaces `Navbar.tsx`), `src/shared/{types,schemas,db-interfaces,in-memory-repos}.ts`, new `supabase/migrations/004_community.sql`. `001_init.sql` is never edited.
- No MoMo branding: no MoMo name, colour, logo or "Mã QR MoMo" label; FinShield marks and `DESIGN.md` tokens only. Wallet names may appear as plain text in the sourced contact list.
- All user-facing copy is Vietnamese and plain language (route technical words through `src/components/shared/plain-copy.ts`); specialist screens may keep technical terms.
- Invariants stay: 15-second brake only on "Tiếp tục chuyển"; 30-minute lock (labelled "Mô phỏng") only when CRITICAL **and** on a call with a stranger; every simulated part says "Mô phỏng"; seed posts carry the label "Bài mẫu".
- Themes: user mode defaults **light**, specialist mode (`/ops*`) defaults **dark**, `/guardian/*` always light with no shell; the light/dark toggle stays.
- Phone numbers, account numbers and "official" links shown anywhere come **only** from `data/official-contacts.json` or `data/charity-official-accounts.json`; every entry has an `https` `sourceUrl` on the organisation's own site and an ISO `checkedAt`. The model never writes them.
- Identity is a random per-device id in `localStorage`, hashed server-side with the existing HMAC secret (`resolveRuntimeHmacSecret`). No login and no fake login button.
- Community posts publish no images (attached screenshots are only read for text).
- Mobile: tap targets ≥ 48px, body text ≥ 16px, tab labels always visible, `safe-area-inset-bottom` respected, `prefers-reduced-motion` honoured, Easy-read mode applies to new screens, ARIA labels on nav/FABs, focus trap in chat and camera sheets.
- No new heavy dependency; camera sheet and chat panel are lazy-loaded; keep the `T-043` performance level.
- Official holdout numbers (CRITICAL 6/6, FPR 0/17, HIGH 15/20, injection 4/4, Ops drafts 6/6, ~11 VND/case) do not change: new eval cases go to the `dev` split only.
- Every task ends with `npm run typecheck` and `npm test -- --no-file-parallelism` green (the existing 375 tests included). Commit format: `[claude/orchestrator] <type>: <summary>` ending with the Co-Authored-By line.

## Review Focus

1. **Agreeing twice from one device (double tap, two tabs, refresh)**: counted once; the second call returns 409 and `reportCount` does not change. → Task 4 test `rejects a second agree from the same device` (repo level: Task 1 `rejects a second report from the same device`).
2. **Phone or account numbers written oddly in a post or comment** (`0912.345.678`, `+84 912 345 678`, `1903 6543 2109 88`): masked before storage, never shown in full. → Task 3 test `masks phone and account numbers in any spacing`.
3. **AI down or daily quota used up while posting or chatting**: the post is stored as `PENDING_REVIEW` with deterministic masking, and the after-scam plan still renders from data. → Task 3 `falls back to PENDING_REVIEW when the model throws`; Task 11 `builds a plan with no model available`.
4. **No camera, permission denied, or iOS without `BarcodeDetector`**: the sheet offers "Chọn ảnh mã QR" or decodes with `jsQR`; it never dead-ends. → Task 6 `pickDecoder` tests.
5. **Charity account typed with spaces/dots or a campaign that has ended**: normalised before matching; ended campaigns say "đã kết thúc", never "Khớp". → Task 13 tests `normalises account formatting` and `reports an ended campaign as expired`.

---

### Task 1: ADR-010 + community types, repo contract and in-memory repo

**Files:**
- Modify: `.ai/DECISIONS.md` (append `ADR-010`)
- Modify: `src/shared/types.ts`, `src/shared/schemas.ts`, `src/shared/db-interfaces.ts`, `src/shared/in-memory-repos.ts`, `src/shared/constants.ts`
- Modify (exhaustive typology maps that `tsc` flags): `src/lib/detectors/psychology-cues.ts`, `src/lib/detectors/index.ts`, `src/lib/ai/consumer-agent.ts`, `src/lib/db/batch-scorer.ts`, `src/app/api/ops/stress-test/route.ts`, `src/components/shared/plain-copy.ts`
- Test: `tests/shared/community-repo.test.ts`

**Interfaces:**
- Produces (in `src/shared/types.ts`):
  - `ScamTypology` gains `'CHARITY_SCAM'` (also in `ScamTypologyEnum`).
  - `type UserGroup = 'STUDENT' | 'WORKER' | 'SENIOR' | 'ONLINE_SELLER'`
  - `type PostStatus = 'PENDING_REVIEW' | 'UNVERIFIED' | 'VERIFIED' | 'REJECTED' | 'HIDDEN'`
  - `type QuickReplyCode = 'SAME_CALL' | 'SAME_MESSAGE' | 'ALMOST_LOST' | 'LOST_MONEY' | 'THANKS'` (the first four count as an agree)
  - `type RejectReason = 'NO_EVIDENCE' | 'PERSONAL_DATA' | 'NOT_SCAM' | 'DUPLICATE'`
  - `interface CommunityPost { id; title; body; typology: ScamTypology; clusterKey?: string; maskedAccount?: string; domainNormalized?: string; status: PostStatus; rejectReason?: RejectReason; aiFlags: string[]; authorDeviceHash: string; sourceVerdictId?: string; reportCount: number; commentCount: number; isSeed: boolean; createdAt: string; reviewedAt?: string }`
  - `interface PostComment { id; postId; deviceHash; body?: string; quickReply?: QuickReplyCode; status: 'VISIBLE' | 'PENDING_REVIEW' | 'HIDDEN'; createdAt: string }`
  - `interface PostSummary { postId; summary; commentCountAt: number; createdAt: string }`
- Produces (in `src/shared/db-interfaces.ts`), added to `FinShieldRepos` as `community: CommunityRepo`:
  ```ts
  export class DuplicateReportError extends Error {}
  export interface CommunityRepo {
    createPost(input: Omit<CommunityPost, 'id' | 'reportCount' | 'commentCount' | 'createdAt' | 'isSeed'>): Promise<CommunityPost>;
    getPost(id: string): Promise<CommunityPost | null>;
    listCandidates(sinceIso: string, limit: number): Promise<CommunityPost[]>;  // excludes REJECTED/HIDDEN
    listForReview(limit: number): Promise<CommunityPost[]>;                     // PENDING_REVIEW first, then UNVERIFIED by reportCount desc
    addReport(postId: string, deviceHash: string, ipHash: string, kind: 'AGREE' | QuickReplyCode): Promise<CommunityPost>; // throws DuplicateReportError
    countReportsByCluster(clusterKey: string): Promise<number>;
    recentReportIpHashes(postId: string, sinceIso: string): Promise<string[]>;
    addComment(input: Omit<PostComment, 'id' | 'createdAt'>): Promise<PostComment>;
    listComments(postId: string, viewerDeviceHash?: string): Promise<PostComment[]>; // PENDING_REVIEW only for its author
    setPostStatus(id: string, status: PostStatus, rejectReason?: RejectReason): Promise<CommunityPost | null>;
    setCommentStatus(id: string, status: PostComment['status']): Promise<PostComment | null>;
    getSummary(postId: string): Promise<PostSummary | null>;
    saveSummary(summary: PostSummary): Promise<void>;
  }
  ```
- Produces (constants): `COMMUNITY_TITLE_MAX = 120`, `COMMUNITY_BODY_MAX = 1000`, `COMMENT_MAX = 300`, `SUMMARY_MIN_COMMENTS = 5`, `SUMMARY_REFRESH_STEP = 5`, `FEED_WINDOW_DAYS = 30`, `FEED_SEEN_MAX = 200`.

- [ ] **Step 1: Write ADR-010** in `.ai/DECISIONS.md`: status ACCEPTED 28/11, context (spec §2–§3), the exact file list from Global Constraints, consequence (Navbar test and theme tests change; `001_init.sql` untouched).
- [ ] **Step 2: Write the failing tests** in `tests/shared/community-repo.test.ts` against `createInMemoryRepos().community`:
  - `seeds about twelve posts labelled as seed`: `listCandidates` returns ≥ 10 posts, all `isSeed === true`, every `domainNormalized` ends with `.example`, every `maskedAccount` matches `/^\*\*\*\d{4}$/`, at least one has `typology === 'CHARITY_SCAM'` and one `status === 'VERIFIED'`.
  - `rejects a second report from the same device`: `addReport(id,'dev-a','ip-1','AGREE')` then again → rejects with `DuplicateReportError`; `getPost(id).reportCount` increased by exactly 1.
  - `counts reports by cluster key`: two posts with the same `clusterKey`, three reports total → `countReportsByCluster` = 3.
  - `hides pending comments from other viewers`: a `PENDING_REVIEW` comment by `dev-a` appears in `listComments(id,'dev-a')` but not in `listComments(id,'dev-b')`.
  - `excludes rejected and hidden posts from candidates`.
- [ ] **Step 3: Run** `npx vitest run tests/shared/community-repo.test.ts` → FAIL (`community` undefined).
- [ ] **Step 4: Implement** the types, schema enum, interface, constants and an in-memory `CommunityRepo` inside `createInMemoryRepos()` with ~12 fictional seed posts (Vietnamese, `.example` domains, fake accounts, spread across typologies including `CHARITY_SCAM`, `isSeed: true`, initial `reportCount` 5–1240). Add `CHARITY_SCAM` to every exhaustive map `tsc` reports (plain label in `plain-copy.ts`: "Quyên góp giả").
- [ ] **Step 5: Run** the new test, then `npm run typecheck` and `npm test -- --no-file-parallelism` → all PASS.
- [ ] **Step 6: Commit** `[claude/orchestrator] feat(shared): ADR-010 community types, CommunityRepo and in-memory seed`.

### Task 2: Migration 004 + Supabase CommunityRepo

**Files:**
- Create: `supabase/migrations/004_community.sql`, `src/lib/db/community-repo.ts`
- Modify: `src/lib/db/index.ts` (wire `community` in both branches)
- Test: `tests/shared/migration-004.test.ts`, `tests/workspace/community-repo-parity.test.ts`

**Interfaces:**
- Consumes: `CommunityRepo`, `DuplicateReportError` (Task 1).
- Produces: `createCommunityRepo(client: SupabaseClient): CommunityRepo`.

- [ ] **Step 1: Write the failing tests.** `migration-004.test.ts` reads the SQL and asserts: tables `community_posts`, `post_reports`, `post_comments`, `post_summaries` exist; `post_reports` has `UNIQUE (post_id, device_hash)`; RLS is enabled on all four; no `GRANT`/policy gives `anon` select/insert; `community_posts.status` has a CHECK with the five `PostStatus` values; `004` contains no `ALTER TABLE scam_alerts` and no `DROP`. `community-repo-parity.test.ts` runs the Task 1 behaviours against a fake Supabase client the same way `tests/workspace/patterns-parity.test.ts` does, and maps Postgres `23505` to `DuplicateReportError`.
- [ ] **Step 2: Run** both → FAIL.
- [ ] **Step 3: Write `004_community.sql`** (snake_case columns mirroring §7.3 of the spec, indexes on `created_at DESC`, `cluster_key`, `(post_id, created_at)`; RLS on, no anon policies; seed rows are **not** inserted by the migration) and `createCommunityRepo` (row mappers like `eval-runs-repo.ts`; report insert + `report_count` increment in one RPC or two statements guarded by the unique key).
- [ ] **Step 4: Run** tests, typecheck, full suite → PASS.
- [ ] **Step 5: Commit** `[claude/orchestrator] feat(db): migration 004 community tables + Supabase CommunityRepo`.

### Task 3: Community core logic: device hash, moderation, ranking

**Files:**
- Create: `src/lib/community/device.ts`, `src/lib/community/moderation.ts`, `src/lib/community/ranking.ts`, `src/lib/community/group-typologies.ts`
- Test: `tests/core/community-moderation.test.ts`, `tests/core/community-ranking.test.ts`

**Interfaces:**
- Produces:
  - `hashDeviceId(rawId: string, secret: string): string` (HMAC-SHA256 hex; throws on ids not matching `/^[A-Za-z0-9-]{16,64}$/`).
  - `type ModerationResult = { title: string; body: string; status: 'UNVERIFIED' | 'PENDING_REVIEW'; aiFlags: string[]; maskedAccount?: string; clusterKey?: string; domainNormalized?: string }`
  - `moderatePost(input: { title: string; body: string; account?: string; url?: string }, deps: { hmacSecret: string; classify?: (text: string) => Promise<{ flags: string[] }> }): Promise<ModerationResult>` — masking reuses `redactPii` from `src/lib/detectors/pii-redactor.ts`; flags from spec §5.1 (`REAL_NAME`, `FULL_PHONE`, `INSULT`, `ACCUSATION_NO_EVIDENCE`, `OFF_TOPIC`); any flag → `PENDING_REVIEW`; `classify` missing or throwing → `PENDING_REVIEW` with flag `AI_UNAVAILABLE`.
  - `moderateComment(body: string, deps)` → same shape with `status: 'VISIBLE' | 'PENDING_REVIEW'`.
  - `GROUP_TYPOLOGIES: Record<UserGroup, ScamTypology[]>` (spec §7.10 examples).
  - `rankFeed(posts: CommunityPost[], viewer: { group?: UserGroup; interests: ScamTypology[]; seen: Set<string>; deviceHash: string }, now: Date): CommunityPost[]`.

- [ ] **Step 1: Write the failing tests.**
  - `masks phone and account numbers in any spacing`: bodies containing `0912.345.678`, `+84 912 345 678`, `1903 6543 2109 88` → output contains none of those digit runs; `maskedAccount` matches `/^\*\*\*\d{4}$/` when `account` is given.
  - `falls back to PENDING_REVIEW when the model throws`: `classify` rejects → `status === 'PENDING_REVIEW'`, `aiFlags` contains `'AI_UNAVAILABLE'`.
  - `publishes clean posts as UNVERIFIED`: `classify` resolves `{ flags: [] }` → `UNVERIFIED`.
  - `holds accusations without evidence`: `classify` returns `['ACCUSATION_NO_EVIDENCE']` → `PENDING_REVIEW`.
  - `keeps the domain as evidence`: `url: 'https://tongdai-huygoi.example/x'` → `domainNormalized === 'tongdai-huygoi.example'`.
  - Ranking, with `now` fixed: score = `log2(1 + reportCount) * 3 + (VERIFIED ? 4 : 0) + match(0–3) − ageDays * 0.5 − (seen ? 2 : 0)`, where `match` = 2 if the typology is in `interests`, +1 if it is in `GROUP_TYPOLOGIES[group]`, capped at 3. Tests: `verified beats unverified at equal reports`; `more reports rank higher but logarithmically` (1000 reports vs 100 reports differ by < 10 points); `seen posts drop below unseen peers`; `a senior sees authority impersonation first` (two otherwise equal posts); `pending posts appear only to their author`; `returns an empty list for no candidates`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** the four modules (pure functions; no I/O except the injected `classify`).
- [ ] **Step 4: Run** tests + typecheck → PASS.
- [ ] **Step 5: Commit** `[claude/orchestrator] feat(community): device hash, moderation with safe fallback, feed ranking`.

### Task 4: Community API + cluster count

**Files:**
- Create: `src/app/api/community/_lib/handlers.ts`, `src/app/api/community/feed/route.ts`, `src/app/api/community/posts/route.ts`, `src/app/api/community/posts/[id]/route.ts`, `src/app/api/community/posts/[id]/report/route.ts`, `src/app/api/community/posts/[id]/comments/route.ts`
- Modify: `src/lib/ai/consumer-agent.ts` (community-cluster count)
- Test: `tests/consumer/community-api.test.ts`, extend `tests/core/community-cluster.test.ts`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces (handlers take `body`/ids plus `deps = { repos, hmacSecret, classify?, now? }` and return `Response`, like `handleReportEscalate`):
  - `handleFeed(body: { deviceId: string; group?: UserGroup; interests?: ScamTypology[]; seen?: string[] }, deps)` → `{ posts: CommunityPost[] }` (max 20, `authorDeviceHash` stripped, `seen` capped at `FEED_SEEN_MAX`).
  - `handleCreatePost(body: { deviceId; title; body; typology; account?; url?; sourceVerdictId? }, deps)` → 201 `{ post }`; also upserts **one** `scam_alerts` row (`source: 'USER_REPORT'`, `userReported: true`) per post for the `/ops` queue.
  - `handleReport(postId, body: { deviceId; kind: 'AGREE' | QuickReplyCode }, deps, request)` → 200 `{ reportCount }` or 409 on duplicate.
  - `handleListComments(postId, deviceId?, deps)`, `handleAddComment(postId, body: { deviceId; body?; quickReply? }, deps)`; a quick reply of the four "cũng gặp" codes also calls `addReport` (ignore duplicate).
  - Header `x-finshield-device` carries the raw device id for GET routes.
  - Rate limits via `createIpRateLimiter`: posts 5/min, reports 30/min, comments 10/min (and the 10/hour/device comment cap from spec §5.3 enforced in the handler).
- Consumer-agent change: `count = alertsCount + await repos.community.countReportsByCluster(recipientAccountHash)`; thresholds unchanged.

- [ ] **Step 1: Write the failing tests** (in-memory repos, injected `classify`): `creates an UNVERIFIED post and one ops alert`; `rejects a second agree from the same device` (409, count unchanged); `a 'SAME_CALL' quick reply counts as an agree once`; `does not leak authorDeviceHash in the feed`; `returns 400 for an over-length title (121 chars)`; `returns 429 after the post rate limit`; cluster test: `community signal counts feed reports for the same account hash`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** handlers (zod schemas in `src/shared/schemas.ts`), thin `route.ts` files (`runtime = 'nodejs'`, `dynamic = 'force-dynamic'`), the `classify` adapter over `callDeepSeekJson<{ flags: string[] }>` with a short system prompt listing the five flags, and the consumer-agent count change.
- [ ] **Step 4: Run** tests + typecheck + full suite → PASS.
- [ ] **Step 5: Commit** `[claude/orchestrator] feat(api): community feed, posts, agree, comments; cluster counts feed reports`.

### Task 5: App shell, two modes, themes; move the check screen to `/kiem-tra`

**Files:**
- Create: `src/components/shared/AppShell.tsx`, `src/components/shared/BottomNav.tsx`, `src/components/shared/SideRail.tsx`, `src/components/shared/ModeSwitch.tsx`, `src/components/shared/nav-config.ts`, `src/app/(consumer)/kiem-tra/page.tsx`, `src/app/(consumer)/toi/page.tsx`
- Modify: `src/app/layout.tsx` (render `AppShell` instead of `Navbar`), `src/components/shared/ThemeProvider.tsx` (default per role), `src/app/(consumer)/page.tsx` (becomes a placeholder until Task 8: link to `/kiem-tra`), `src/components/shared/JudgeTourPopover.tsx`, `src/components/shared/surface-theme.ts` (role `consumer` light, `ops` dark — already so; keep `guardian` lock)
- Delete: `src/components/shared/Navbar.tsx` after its tests move
- Test: replace `tests/shared/navbar-theme.test.ts` with `tests/shared/app-shell.test.ts`

**Interfaces:**
- Produces:
  - `type AppMode = 'user' | 'specialist'`; `modeForPath(pathname: string): AppMode` (`/ops*` → specialist).
  - `USER_TABS` / `SPECIALIST_TABS`: arrays of `{ href; label; icon }` with labels exactly `Trang chủ · Kiểm tra · Quét QR · Tự vệ · Tôi` and `Duyệt bài · Cảnh báo · Điều tra · Luật · Thống kê`; hrefs `/`, `/kiem-tra`, (`qr` action), `/tu-ve`, `/toi` and `/ops`, `/ops/canh-bao`, `/ops/dieu-tra`, `/ops/luat`, `/ops/thong-ke`.
  - `shellHiddenFor(pathname: string): boolean` (`/guardian*` → true).
  - `ModeSwitch` navigates to `/ops` (existing passcode gate appears when no session cookie) or `/`.
  - `AppShell` exposes `openQrScanner()` through context for Task 6.

- [ ] **Step 1: Write the failing tests** in `app-shell.test.ts`: tab labels/hrefs equal the arrays above; `modeForPath('/ops/luat') === 'specialist'`, `modeForPath('/kiem-tra') === 'user'`; `shellHiddenFor('/guardian/abc') === true`; theme default: consumer role → `'light'`, ops → `'dark'`, guardian → `'light'` with toggle disabled; source checks that `BottomNav.tsx` sets `aria-label` on every tab and uses `env(safe-area-inset-bottom)`; `layout.tsx` no longer imports `Navbar`; `src/app/(consumer)/kiem-tra/page.tsx` renders `UniversalShieldBox`. Move the still-relevant assertions from `navbar-theme.test.ts` (no `xs:inline`, accessible labels).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Move today's `ConsumerShieldPage` body unchanged to `/kiem-tra` (it also accepts `?qr=<payload>` and runs the check on load for Task 6). Bottom nav: 5 slots, centre QR button raised (≥ 56px), hidden ≥ `lg` where `SideRail` shows. Top bar: brand mark + "FinShield" + `ModeSwitch` + Easy-read + theme toggle. Specialist mode dark per role. Update `JudgeTourPopover` steps to `/kiem-tra`, then the feed, then `/ops`, then `/developers`.
- [ ] **Step 4: Run** tests + typecheck + full suite + `npm run build` → PASS. Manually check 375px and 1366px in the preview: no horizontal scroll, nav labels visible.
- [ ] **Step 5: Commit** `[claude/orchestrator] feat(ui): app shell with bottom nav, two modes, light user mode; check screen at /kiem-tra`.

### Task 6: Camera QR sheet

**Files:**
- Create: `src/components/consumer/qr-camera.ts`, `src/components/consumer/QrScannerSheet.tsx`
- Modify: `src/components/shared/AppShell.tsx` (lazy-load the sheet on the centre button)
- Test: `tests/consumer/qr-camera.test.ts`

**Interfaces:**
- Produces: `pickDecoder(env: { hasMediaDevices: boolean; hasBarcodeDetector: boolean; isSecureContext: boolean }): 'barcode-detector' | 'jsqr' | 'upload-only'`; `checkHrefForPayload(payload: string): string` → `/kiem-tra?qr=<encodeURIComponent(payload)>` (payload trimmed, rejected above 2048 chars like `AnalyzeRequestSchema.qrPayload`).

- [ ] **Step 1: Write the failing tests** (`pickDecoder` tests named in Review Focus #4): no media devices → `'upload-only'`; insecure context → `'upload-only'`; media + detector → `'barcode-detector'`; media without detector (iOS) → `'jsqr'`; `checkHrefForPayload` encodes `&` and spaces; a 2049-char payload throws.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** the module and the sheet: `getUserMedia({ video: { facingMode: 'environment' } })`, decode ~8 frames/s (BarcodeDetector or `jsQR` on a canvas), stop all tracks on close and on `visibilitychange` hidden; permission error → message + "Chọn ảnh mã QR" button (existing image upload path); decoded → `router.push(checkHrefForPayload(text))`. Focus trap, close button ≥ 48px.
- [ ] **Step 4: Run** tests + typecheck → PASS; in the preview at 375px, the sheet opens and the denied-permission path shows the upload button.
- [ ] **Step 5: Commit** `[claude/orchestrator] feat(ui): camera QR scanning sheet with upload fallback`.

### Task 7: Device profile + onboarding question

**Files:**
- Create: `src/components/community/device-profile.ts`, `src/components/community/OnboardingGroupSheet.tsx`
- Test: `tests/consumer/device-profile.test.ts`

**Interfaces:**
- Produces: `getOrCreateDeviceId(storage?: Storage): string` (UUID v4 via `crypto.randomUUID`); `readProfile(storage?): { group?: UserGroup; interests: ScamTypology[]; seen: string[]; onboarded: boolean }`; `recordInterest(t: ScamTypology)` (keeps last 10 unique); `markSeen(id)` (keeps last `FEED_SEEN_MAX`); `setGroup(g?: UserGroup)`; every read/write wrapped in `try/catch` so a blocked storage returns a fresh in-memory profile.
- Group labels (plain): `Sinh viên`, `Đi làm`, `Người lớn tuổi`, `Bán hàng online`, plus `Bỏ qua`.

- [ ] **Step 1: Write the failing tests**: id is stable across calls with the same storage; throwing storage still returns an id and a default profile; `markSeen` caps at 200; `recordInterest` dedupes and caps at 10.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement**; the check flow (`/kiem-tra`) calls `recordInterest(verdict.typology)` after each result. **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `[claude/orchestrator] feat(community): per-device profile and onboarding group question`.

### Task 8: Feed home, composer, post detail with comments

**Files:**
- Create: `src/components/community/FeedList.tsx`, `PostCard.tsx`, `PostComposerSheet.tsx`, `CommentList.tsx`, `QuickReplies.tsx`, `community-copy.ts`; `src/app/(consumer)/bai/[id]/page.tsx`
- Modify: `src/app/(consumer)/page.tsx` (feed home), `/kiem-tra` result screen (button "Đăng cảnh báo cho cộng đồng" prefilled from the verdict)
- Test: `tests/consumer/community-ui.test.ts`

**Interfaces:**
- Consumes: Task 4 endpoints, Task 7 profile.
- Produces: `community-copy.ts` exports `STATUS_LABEL: Record<PostStatus, string>` = `{ UNVERIFIED: 'Chưa xác minh', VERIFIED: 'Đã xác minh', PENDING_REVIEW: 'Chờ duyệt', REJECTED: 'Bị từ chối', HIDDEN: 'Đã ẩn' }`, `SEED_LABEL = 'Bài mẫu'`, `QUICK_REPLY_LABEL: Record<QuickReplyCode, string>` = `SAME_CALL: 'Tôi cũng bị gọi y hệt'`, `SAME_MESSAGE: 'Tôi cũng nhận tin nhắn này'`, `ALMOST_LOST: 'Tôi suýt mất tiền'`, `LOST_MONEY: 'Tôi đã mất tiền'`, `THANKS: 'Cảm ơn đã cảnh báo'`, `REJECT_REASON_LABEL` for the four reasons, composer placeholder `'Bạn vừa gặp chiêu lừa nào? Đăng cảnh báo…'`.

- [ ] **Step 1: Write the failing tests**: the label maps above are exact; `community-copy.ts` passes the plain-language banned-word check used in `tests/shared/plain-copy.test.ts`; `PostCard` source renders `SEED_LABEL` when `isSeed`; the composer enforces 120/1000 chars client-side; an empty feed renders the empty-state text `'Chưa có cảnh báo nào. Hãy là người đầu tiên cảnh báo cộng đồng.'`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Home: composer card at top, then `FeedList` (POST `/api/community/feed` with profile; marks seen on view; "Đồng tình" button optimistic, reverts on 409; shows report and comment counts). Composer sheet: title, plain typology picker (`plain-copy.ts`), optional account/link, description; shows "Chờ duyệt" to the author when held. Detail page: post, AI summary slot (Task 14), quick replies, comment box (300 chars), list. Respect Easy-read and 48px targets.
- [ ] **Step 4: Run** tests + typecheck + build → PASS; preview at 375px: post → appears as "Chưa xác minh"; agree twice → count +1 once.
- [ ] **Step 5: Commit** `[claude/orchestrator] feat(ui): community feed home, composer, post detail with quick replies`.

### Task 9: Specialist mode: five tabs + review queue

**Files:**
- Create: `src/app/(ops)/ops/canh-bao/page.tsx`, `dieu-tra/page.tsx`, `luat/page.tsx`, `thong-ke/page.tsx`; `src/components/ops/ReviewQueue.tsx`; `src/app/api/ops/community/route.ts`, `src/app/api/ops/community/[id]/route.ts`, `src/app/api/ops/community/_lib/handlers.ts`
- Modify: `src/app/(ops)/ops/page.tsx` (becomes "Duyệt bài"; current sections move to the four new routes unchanged, mule graph and CSV batch stay desktop-only with a "Mở trên máy tính" note below `lg`)
- Test: `tests/workspace/ops-community.test.ts`

**Interfaces:**
- Produces: `handleReviewList(deps)` → `{ posts, comments, bursts: { postId: string; reports: number; distinctIps: number }[] }` where a burst is ≥ 20 reports in 2 hours from ≤ 3 distinct `ipHash`; `handleReviewAction(id, body: { target: 'post' | 'comment'; action: 'APPROVE' | 'VERIFY' | 'REJECT' | 'HIDE'; reason?: RejectReason }, deps)`; both behind `requireOpsSession(request)`. `APPROVE` on a `PENDING_REVIEW` post → `UNVERIFIED`; `VERIFY` → `VERIFIED` + `reviewedAt`; `REJECT` requires `reason`; every action appends an audit log entry (`actor: 'HUMAN_ANALYST'`, `action: 'COMMUNITY_<ACTION>'`, `targetId: id`).

- [ ] **Step 1: Write the failing tests**: `returns 401 without an ops session`; `verifies a post and records an audit entry`; `rejects without a reason with 400`; `flags a burst of 25 reports from 2 IPs in one hour`; `hides a comment from the public list`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** handlers, routes, `ReviewQueue` (cards with Duyệt / Xác minh / Từ chối (reason picker) / Ẩn), and the route split of the existing `/ops` page. **Step 4: Run** tests + typecheck + full suite + build → PASS; preview: switch to Chuyên viên → passcode → five tabs, dark theme.
- [ ] **Step 5: Commit** `[claude/orchestrator] feat(ops): five specialist tabs and community review queue`.

### Task 10: Official contact and charity data files (researched, sourced)

**Files:**
- Create: `data/official-contacts.json`, `data/charity-official-accounts.json`, `src/shared/official-data.ts` (zod schemas + typed loaders)
- Modify: `README.md` §7 (data sources table)
- Test: `tests/shared/official-data.test.ts`

**Interfaces:**
- Produces:
  - `OfficialContact = { id: string; kind: 'BANK' | 'WALLET' | 'POLICE' | 'REPORT_PORTAL'; name: string; phone?: string; url?: string; note?: string; sourceUrl: string; checkedAt: string }`; `getContacts(kind?)`; `getBankContact(bankId)`.
  - `CharityAccount = { id; organization: string; campaign: string; bankBin: string; bankName: string; accountNumber: string; accountName: string; campaignEndsAt?: string; sourceUrl: string; checkedAt: string }`; `getCharityAccounts()`.

- [ ] **Step 1: Research (no code):** open each organisation's **own** website in the browser (banks' and wallets' official support pages; the police/report portals; the Fatherland Front and Red Cross donation pages). Copy only values shown there. Record `sourceUrl` and today's date. Do **not** copy from news sites. Skip any value you cannot see on an official page. Include at least the 10 largest banks, the main e-wallets, the police emergency number and the online scam-report portal(s), and every currently published official donation account you can verify. Ask the Team Lead to review the list before Step 5.
- [ ] **Step 2: Write the failing tests**: every entry parses; `sourceUrl` starts with `https://` and is not a known news domain (`vnexpress.net`, `tuoitre.vn`, `thanhnien.vn`, `dantri.com.vn`, `vtcnews.vn`, `lsvn.vn`, `luatminhkhue.vn`); `checkedAt` is an ISO date ≤ today; account numbers are digits only; no duplicate `(bankBin, accountNumber)`.
- [ ] **Step 3: Run** → FAIL until the files exist and are valid. **Step 4: Implement** loaders; add both files to README §7 with source, scope and legal basis ("thông tin công khai do chính đơn vị công bố").
- [ ] **Step 5: Run** → PASS. **Commit** `[claude/orchestrator] data: sourced official contacts and charity accounts (checked 2026-11-xx)`.

### Task 11: After-scam plan ("Lỡ bị lừa?")

**Files:**
- Create: `src/lib/assistant/recovery.ts`, `src/components/assistant/RecoveryPlan.tsx`
- Test: `tests/core/recovery-plan.test.ts`

**Interfaces:**
- Consumes: Task 10 loaders.
- Produces:
  - `type RecoveryAnswers = { channel: { kind: 'BANK' | 'WALLET'; contactId?: string }; elapsed: 'UNDER_30_MIN' | 'UNDER_24_H' | 'OVER_24_H'; exposed: Array<'PASSWORD' | 'OTP' | 'ID_PHOTO' | 'STRANGE_APP'> }`
  - `type RecoveryStep = { id: 'CALL_BANK' | 'REPORT_POLICE' | 'KEEP_EVIDENCE' | 'NO_MORE_TRANSFERS' | 'BEWARE_RECOVERY_SCAM' | 'SECURE_ACCOUNTS' | 'REMOVE_APP' | 'WARN_COMMUNITY'; title: string; detail: string; contact?: OfficialContact }`
  - `buildRecoveryPlan(answers: RecoveryAnswers): RecoveryStep[]` (deterministic; `CALL_BANK` first when `UNDER_30_MIN` or `UNDER_24_H`; `SECURE_ACCOUNTS` included when `PASSWORD` or `OTP` exposed; `REMOVE_APP` when `STRANGE_APP`; `BEWARE_RECOVERY_SCAM` and `NO_MORE_TRANSFERS` always; `contact` filled only from Task 10 data).
  - `personalizeWording(steps, answers, callModel?)`: optional model rewrite of `title`/`detail` only; output passed through `stripUnsourcedNumbers(text: string, allowed: string[]): string` which removes any digit run of ≥ 6 digits (after removing spaces/dots/dashes) not in `allowed`; on any model error returns `steps` unchanged.

- [ ] **Step 1: Write the failing tests**: `builds a plan with no model available` (callModel undefined → steps present, `CALL_BANK.contact.sourceUrl` set when the bank is known); order for `UNDER_30_MIN`; `SECURE_ACCOUNTS` present only with `PASSWORD`/`OTP`; `stripUnsourcedNumbers` removes `1900 1234 56` but keeps an allowed number; a model returning an invented phone number is stripped.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** module + `RecoveryPlan` component (3 questions as large chips, then a checklist with ticks saved in `localStorage`, tap-to-call `tel:` links only for sourced numbers, "Nguồn: <site>, tra ngày <date>" under each contact, button "Đăng cảnh báo cho cộng đồng" opening the Task 8 composer prefilled). **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `[claude/orchestrator] feat(assistant): sourced after-scam plan with number guard`.

### Task 12: Assistant chat (floating button on the home page)

**Files:**
- Create: `src/lib/assistant/router.ts`, `src/app/api/assistant/route.ts`, `src/app/api/assistant/_lib/handler.ts`, `src/components/assistant/AssistantFab.tsx`, `src/components/assistant/AssistantPanel.tsx`, `src/components/assistant/nudges.ts`
- Modify: `src/app/(consumer)/page.tsx` (mount `AssistantFab`, lazy)
- Test: `tests/core/assistant-router.test.ts`, `tests/consumer/assistant-api.test.ts`, `tests/consumer/assistant-nudges.test.ts`

**Interfaces:**
- Produces:
  - `type Intent = 'RECOVERY' | 'ANALYZE' | 'CHARITY' | 'DRAFT_POST' | 'QA' | 'NAVIGATE' | 'OUT_OF_SCOPE'`; `routeIntent(text: string, classify?: (t: string) => Promise<Intent>): Promise<Intent>` — keyword rules first (e.g. "bị lừa", "lỡ chuyển" → `RECOVERY`; a URL, account number or quoted message → `ANALYZE`; "quyên góp", "từ thiện", "ủng hộ" → `CHARITY`), model only when no rule matches, `OUT_OF_SCOPE` on model error.
  - `handleAssistant(body: { deviceId: string; message?: string; chip?: Intent; history?: { role: 'user' | 'assistant'; text: string }[] }, deps)` → `{ intent, reply: string, card?: { kind: 'VERDICT' | 'CHARITY' | 'PLAN' | 'DRAFT'; data: unknown }, actions?: { label: string; href: string }[] }`. `ANALYZE`/`CHARITY` call the existing `analyzeShieldInput` (with Task 13 charity signals); `DRAFT_POST` returns a draft for the composer; replies pass through `stripUnsourcedNumbers`. Refuses transactions, promises of recovery and any "dịch vụ lấy lại tiền". History is not stored server-side. Rate limit 12/min/IP.
  - `NUDGES = ['Bạn vừa bị lừa? Báo cáo ngay', 'Nhận được tin nhắn lạ? Hỏi mình nhé', 'Định quyên góp? Kiểm tra tài khoản trước']`; `nudgeSchedule({ reducedMotion, dismissed, shownCount })` → first after 20 000 ms, each visible 6 000 ms, max 3 per session, none when dismissed.

- [ ] **Step 1: Write the failing tests**: router keyword cases (8 Vietnamese inputs → expected intents), model error → `OUT_OF_SCOPE`; API: `never returns an unsourced phone number` (model stub replies with `Gọi 0987654321`) → reply lacks it; `refuses to promise money back`; `ANALYZE returns a verdict card`; nudges: schedule numbers above, none after dismiss, max 3.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement**; panel slides up, chips `Tôi vừa bị lừa` · `Kiểm tra tin nhắn` · `Quyên góp có thật không?`, renders `RecoveryPlan` for `RECOVERY`, focus trap, Easy-read sizes, no motion with `prefers-reduced-motion`. **Step 4: Run** tests + typecheck + build → PASS.
- [ ] **Step 5: Commit** `[claude/orchestrator] feat(assistant): floating chat with intent router and nudges`.

### Task 13: Charity check

**Files:**
- Create: `src/lib/detectors/charity.ts`
- Modify: `src/lib/detectors/index.ts` (add charity signals), `src/lib/ai/consumer-agent.ts` (charity context for the model), `/kiem-tra` UI (a "Quyên góp" mode chip and the result block), `data/eval-cases.json` (+10 fictional `dev` cases)
- Test: `tests/core/charity-detector.test.ts`

**Interfaces:**
- Consumes: Task 10 `getCharityAccounts()`.
- Produces: `type CharityMatch = { status: 'MATCH_ACTIVE' | 'MATCH_EXPIRED' | 'IMPERSONATION' | 'NOT_LISTED'; account?: CharityAccount; redFlags: string[] }`; `checkCharity(input: { text?: string; bankBin?: string; accountNumber?: string; recipientName?: string }, now: Date, list?: CharityAccount[]): CharityMatch`. `IMPERSONATION` when the text names an organisation in the list but the account is absent from it. Red flags (spec §5.5): `PERSONAL_ACCOUNT_AS_FUND`, `NAME_MISMATCH`, `URGENCY`, `MULTI_ACCOUNT`, `OTP_OR_LINK`, `NO_DISCLOSURE`. Result copy: `MATCH_ACTIVE` → `'Khớp tài khoản công bố trên trang chính thức của {org} (tra ngày {date})'`; `MATCH_EXPIRED` → `'Tài khoản này từng được công bố cho chiến dịch {campaign} (đã kết thúc). Hãy kiểm tra trang chính thức trước khi chuyển.'`; `NOT_LISTED` → `'Không có trong danh sách chính thức'`. The "Trước khi quyên góp" checklist (spec §5.5) always shows.

- [ ] **Step 1: Write the failing tests** with a fixture list (not the real file): `normalises account formatting` (`'0011 00.1932-418'` matches `'0011001932418'`); `reports an ended campaign as expired`; `flags impersonation when the organisation is named but the account is unknown`; `flags a personal account presented as a fund`; `NOT_LISTED with no organisation named`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** detector, signal wiring (`typology: 'CHARITY_SCAM'` when `IMPERSONATION` or ≥ 2 red flags), UI block, eval cases in `dev`. **Step 4: Run** tests + `npm run eval` (deterministic) → holdout table unchanged from the published numbers; restore `docs/research/EVAL_RESULTS.md` if the run rewrites it. 
- [ ] **Step 5: Commit** `[claude/orchestrator] feat(detectors): charity check against sourced official accounts`.

### Task 14: "Tự vệ" tab, "Tôi" tab, comment AI summary

**Files:**
- Create: `src/app/(consumer)/tu-ve/page.tsx`, `data/awareness.json` (lessons + 5-question quiz, written from the sourced guidance), `src/lib/community/summary.ts`
- Modify: `src/app/(consumer)/toi/page.tsx` (group, local check history, Easy-read, links to `/story` `/trust` `/developers` `/status`), `src/app/(consumer)/bai/[id]/page.tsx` (summary slot)
- Test: `tests/consumer/tu-ve.test.ts`, `tests/core/comment-summary.test.ts`

**Interfaces:**
- Produces: `shouldRefreshSummary(commentCount: number, existing?: PostSummary): boolean` (true when count ≥ `SUMMARY_MIN_COMMENTS` and no summary, or count − `existing.commentCountAt` ≥ `SUMMARY_REFRESH_STEP`); `summarizeComments(comments, callModel)` → text labelled `AI tóm tắt`, no names, passed through `stripUnsourcedNumbers`; model error → no summary (slot hidden).

- [ ] **Step 1: Write the failing tests**: refresh rule at 4/5/9/10 comments; summary failure hides the slot; `/tu-ve` page source renders the `RecoveryPlan` entry card first ("Lỡ bị lừa hoặc lỡ chuyển tiền?") then "Nhận biết" with "Chiêu mới tuần này" (top `VERIFIED` post of the last 7 days), "Quyên góp an toàn", "Thử sức: 5 câu hỏi"; `awareness.json` quiz has exactly 5 questions each with one correct answer.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** tests + typecheck + build → PASS.
- [ ] **Step 5: Commit** `[claude/orchestrator] feat(ui): Tự vệ and Tôi tabs, comment AI summary`.

### Task 15: Docs, smoke, release

**Files:**
- Modify: `DESIGN.md` (Overview: user mode light by default; Navigation; new components: bottom nav, QR button, chat FAB, post card, composer), `PRODUCT.md` (surfaces, tour, judges 11), `README.md` (features, routes, data, tests count), `src/app/(developers)/trust/page.tsx` (device personalization, feed moderation, data sources), `deliverables/product-guide/*` (ops passcode line), the `T-016` smoke script/checklist (feed post → agree → specialist verify → ranks higher; QR camera; "Lỡ bị lừa?"; charity), `.ai/STATE.md`, `.ai/BACKLOG.md`, handoff + report.
- Test: whole suite.

- [ ] **Step 1:** Update the documents above (plain language on user-facing pages).
- [ ] **Step 2: Run** `npm run typecheck`, `npm test -- --no-file-parallelism`, `npm run build` → all PASS; record counts.
- [ ] **Step 3:** Apply `004_community.sql` on Supabase (Team Lead runs it in the SQL editor or via the existing migration script) and seed the ~12 demo posts through the API; confirm `/api/health` still reports `supabase`.
- [ ] **Step 4:** With the Team Lead's go-ahead, deploy production from `main` (Vercel MCP `create_deployment`), then run the smoke checklist on the production URL at 375px and 1366px; note the deployment id; keep the previous deployment id for rollback.
- [ ] **Step 5: Commit** `[claude/orchestrator] docs: mobile community + assistant release (STATE, BACKLOG, README, DESIGN, PRODUCT, trust, guide, handoff, report)`.
