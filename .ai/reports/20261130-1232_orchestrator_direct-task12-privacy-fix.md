# SESSION REPORT — Direct Task12 privacy fix, round4

- Date (GMT+7): 2026-11-30 12:32.
- Author: Codex controller directly; no agents or agent CLIs.
- Tasks: T-047 / T-048 Task12.
- Lane: `feat/m-codex`, `8f61806..d350840d868c32d7199637dd92b57caf584ae7d1`, clean after commit.
- Matching handoff: `.ai/handoffs/20261130-1232_orchestrator_direct-task12-privacy-fix.md`.

## Outcome

Directly implemented and self-checked the two remaining privacy findings. Credential detection now runs on raw bounded text before any URI/name/number filter can remove its cue. **398/398 focused tests in15 suites and typecheck PASS.** Re-ran the actual-path diagnostic matrix: all26 current-version paths completed, no private canary leak in the checked provider/draft cases; actual generated OTP/PASSWORD recovery warnings remain readable. No independent-review claim is made for my own implementation.

## Changes

Exactly three files, 126 insertions/14 deletions, commit `d350840`:

- `src/lib/assistant/privacy.ts`: inspect original credential-bearing content before lossy filtering; normalize individual tokens only for URI recognition and then discard the entire original token. Numeric categories remain intact until numeric masking, preventing Roman-numeral identifiers from becoming ordinary text. Remove format characters during credential recognition. In drafts, redact raw credential spans before name masking, including raw titles.
- `src/app/api/assistant/_lib/handler.ts`: apply the provider privacy projection to raw current/reference input before moderation, and sanitize raw drafts before moderation can consume another field's cue. Raw deterministic/analyzer evidence remains unchanged; provider output constraints and existing tool routes are unchanged.
- `tests/consumer/assistant-privacy-boundaries.test.ts`:36 behavioral cases exercising actual classifier/QA/analyzer payloads, references, server drafts, preview sanitizer and prefill. Includes spaced passphrases, no-space colons, Unicode schemes/labels, next-line values, combined name/credential cues, title masking and useful-prose/numeric controls.

## Verification

1. Before source changes, the new suite reproduced **32 failures /4 passes** (exit1), recorded in lane `.next/task-12-fix4-red.log`.
2. First corrected run: new36 plus previous round3's100 cases, **136/136 PASS**.
3. Final covering command, fake/offline environment:

```text
npm.cmd test -- tests/consumer/assistant-privacy-boundaries.test.ts tests/consumer/assistant-round3.test.ts tests/consumer/assistant-round2.test.ts tests/consumer/assistant-safety.test.ts tests/consumer/assistant-conversation.test.ts tests/consumer/assistant-api.test.ts tests/consumer/assistant-nudges.test.ts tests/core/assistant-router.test.ts tests/core/consumer-agent.test.ts tests/consumer/analyze-engine.test.ts tests/consumer/analyze-validation.test.ts tests/consumer/community-ui.test.ts tests/core/recovery-plan.test.ts tests/core/charity-detector.test.ts tests/consumer/charity-result.test.tsx --no-file-parallelism --testTimeout=30000
```

Observed **15 files passed,398 tests passed**, exit0,24.02seconds. Output: lane `.next/task-12-fix4-focused.log`. The existing intentional timeout stub is not a live-provider request or failed check.

4. `npm.cmd run typecheck` -> `tsc --noEmit`, exit0/no diagnostics; lane `.next/task-12-fix4-typecheck.log`.
5. `node .superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/direct-task12-rr3.cjs rr4 8f61806` -> exit0;52 comparison rows across base/current,26 on current, zero current canary leaks. Result `direct-task12-rr4-results.json`; old rr3 evidence was preserved. This diagnostic matrix includes expected failures from the base revision and is not52 passing product tests.
6. Inspected the two production-file diff, confirmed scope, passed staged diff checks and committed. No full suite/build/mounted UI run or merge in this batch.

## Review findings and limits

- C2 provider privacy: no longer reproduced by current/reference/classifier passphrase and compatibility-URI probes. The original labels are checked before moderation; complete raw URI tokens disappear before number normalization can split their private suffixes.
- Draft privacy: server response, repeated preview and prefill no longer retain the tested spaced or next-line values after a name cue. Credential-title values are also withheld. Existing generated Task11 warning/narrative checks passed.
- Privacy remains deliberately conservative: credential-bearing provider text is withheld wholesale, and later untrusted draft prose can be discarded after a credential cue. This preserves the existing safety policy and can remove useful context. These tests do not establish correctness for unrestricted unlabeled secrets or all natural language.
- This is direct implementation plus self-verification under the user's no-agent rule, not a separate-model independent review. No agent escalation was attempted. No new dependency, data source, model, frozen core/schema change, or actual DB/AI call.

## Next gate

Task12 is ready for a separately approved integration batch, with Task14B already approved at `f971a93`. Proposed next: merge both reviewed/tested branches locally, preserve all shared CommunityRepo/RPC additions, run whole-suite/typecheck/build and offline database checks. Production migration/seed/deploy still requires Team Lead approval. T-048 remains IN_PROGRESS. Stop after this report and await OK.
