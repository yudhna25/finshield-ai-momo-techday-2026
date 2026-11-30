# Task12 fix round3 — direct review

- Date (GMT+7): 2026-11-30 12:16.
- Reviewer: Codex controller directly, as requested; no agent calls.
- Range: `80c02b2dffd6270c44296b370a6c0511e5dba3e7..8f618066f60ca2055a2ca98e4afc0f486a9e92b1`, clean `.worktrees/m-codex`.
- Related: T-047/T-048; matching handoff in `.ai/handoffs/`.

## Verdict

**Spec Compliance FAIL. Task Quality FAIL. Hold the branch: 1 Critical and 1 Important remain.** Routing/negation and explicit draft-decline recovery are addressed. The exact prior security-alias/URI and simple draft examples are improved, but the changed privacy pipeline still exposes private values in other concrete cases.

## Finding verdicts

### C2 — NOT ADDRESSED, Critical: early URI stripping removes credential cues

Source: `src/lib/assistant/privacy.ts:10`, `:25`, `:39`; `src/app/api/assistant/_lib/handler.ts:85`, `:87`.

Synthetic input `password:FIRSTWORD CURRENTSECRET` is treated as a URI token before the credential check. `password:FIRSTWORD` disappears, so the remaining `CURRENTSECRET` no longer has a recognized credential cue. The actual classifier receives `{message:"[Đã ẩn đường dẫn] CURRENTSECRET"}`. With the QA, ANALYZE and CHARITY chips, the real handler/analyzer paths also forward the tail of the current value and the matching synthetic reference value. The equivalent `pwd:` case reproduces it.

Comparison against the previous revision using the same real code loader and stubs: `80c02b2` omitted those credential-bearing inputs wholesale; `8f61806` sends the tails. This is new breakage in the fix diff, not just a missing synonym. Keep credential provenance until the credential-bearing content has been withheld; do not infer safety after deleting its label.

One residual URI-normalization case also remains under C2: `ⓓⓐⓣⓐ:text/plain,SYNTHETIC42CURRENTSECRET`. Compatibility letters are recognized only after numeric masking has already split the token, leaving its private suffix in provider input. This occurred at both revisions and is a residual of the same URI privacy finding, not a new regression.

Controls: the original `Mã xác minh` and ordinary `data:` reproductions now remove both current and reference canaries in all three provider paths. History remains absent. Those literal fixes do not close C2 while the confirmed exposures above remain.

### I1 — ADDRESSED: coordinated Vietnamese requests and negated recovery services

Source: `src/lib/assistant/router.ts:19`, `:38`.

The original coordinated call request now receives OUT_OF_SCOPE with zero provider calls. The negated recovery-service list followed by the victim's account returns RECOVERY. A genuine accented imperative after a negated action is still refused. The changed code distinguishes the accented imperative before folding and preserves ordinary coordination. No new blocking issue identified in this scoped path.

### Declined-draft urgent recovery — ADDRESSED

Source: `src/lib/assistant/router.ts:56`; existing conversation controller uses that same precedence.

The original `Tôi vừa bị lừa. Không cần soạn cảnh báo, giờ tôi phải làm gì?` returns RECOVERY with zero provider calls. The actual client conversation controller with a pending DRAFT_POST selection also returns RECOVERY. The prior version returns DRAFT_POST for both.

### Draft privacy — NOT ADDRESSED, Important: removing labels can leave values in cards

Source: `src/app/api/assistant/_lib/handler.ts:121`; `src/lib/assistant/privacy.ts:49`, `:56`, `:72`.

Two synthetic reproductions reach the actual server draft response, the shared panel preview sanitizer and composer prefill:

1. `Ghi lại cảnh báo. password:FIRSTWORD CURRENTSECRET` retains CURRENTSECRET after the new URI pre-pass removes the credential label. The prior revision removed it. This is a new regression introduced by the same ordering change on the display/draft boundary.
2. `Ghi lại cảnh báo. Chủ TK: Alex Sample. Mật khẩu.\nCURRENTSECRET` becomes `Ghi lại cảnh báo. *** CURRENTSECRET`. Name masking consumes the later credential label before the credential filter can see it; the value on the next line survives. This compound case also failed at the previous revision, so it is a residual split-value privacy gap rather than a newly introduced exposure.

The original standalone labelled-name example and standalone split-password example are now masked. Those improvements are insufficient when masking one field deletes another field's cue. The confirmed exposure is the response/preview/prefill path; no post or public publication was performed or claimed.

## Verification and limits

I personally inspected the pinned diff, privacy helper, handler boundaries, router, conversation controller and prefill/preview use. I ran **52 comparison cases (26 paths at each of two revisions)** with `node .superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/direct-task12-rr3.cjs` (exit0). This is an investigative matrix containing confirmed failures, not 52 passing product tests.

The script transpiles actual TypeScript in memory, loading the current handler, analyzer, moderation and shared client helpers. For the base comparison it overrides only the three changed production modules with exact `git show 80c02b2:<path>` contents. Only provider functions/runtime inputs are synthetic; the scrubbing/routing/serialization logic is application code. Network fetch is disabled, default provider throws, repositories are in memory, and real-service settings are blank. No secrets, live DB, provider quota or product source writes.

Matrix contents per revision: 15 current/reference provider cases, 1 classifier case, 4 routing/client-context cases, 4 draft/preview/prefill cases and 2 actual generated Task11 OTP/PASSWORD warning checks. Actual generated warning/narrative remain readable. Head has confirmed leaks in 9 provider rows, the classifier row and 2 draft rows; these are the two grouped findings above, not twelve separate findings.

Artifacts: SDD `direct-task12-rr3.cjs`, `direct-task12-rr3-results.json`, and `review-task12-fix3.diff`. An initial harness stub had the wrong `modelName` signature; that harness-only error was corrected before the completed matrix, with product code unchanged. No old author suite was rerun: the 362/362 tests, 14 suites and typecheck remain prior author evidence. Full suite/build/mounted browser/live integration are outside this direct review.

## Workflow and closeout

Team Lead clarified **native = controller does the work directly, without any agent**, correcting the earlier interpretation. This batch is review only; no fix or merge. Updated AGENTS/ROSTER/STATE/BACKLOG/README for that rule and the actual result. No new model/dependency/dataset, push, migration or deployment. Existing design config/sketches and guide drafts preserved.

Next proposed batch, after explicit Team Lead OK: directly fix the two remaining privacy findings and run covering tests/typecheck. Task14B remains approved/unmerged. T-048 remains IN_PROGRESS.
