# SESSION REPORT — Integrated browser QA, direct batch 7

- Date (GMT+7): 30/11/2026, 12:45–13:50.
- Author: Codex directly — Acting Orchestrator / Lead Engineer / Acting Lead Developer. No agents called.
- Related handoff: `.ai/handoffs/20261130-1350_orchestrator_integrated-browser-qa.md`.
- Tasks: T-016 (local rehearsal only), T-047, T-048.
- Product under test: main `4b94a15`; documentation HEAD at start `f67a427`.

## 1. Outcome

Completed the authorized local browser QA batch. Main user flows worked in the tested conditions, but the release UI gate is **not passed**: two Important findings and two accessibility Minors remain. This batch changes documentation only; no application fix was made. Attribution of the findings is not established as an integration regression.

## 2. Environment and limits

Next production build served only at `127.0.0.1:4317`. Two isolated Chrome DevTools browser contexts used 375×812 and 1366×900 viewports, separate local device profiles, user light and specialist dark themes. Supabase and DeepSeek keys were explicitly blank; health reported `dbMode: in-memory` and `AI_DETERMINISTIC_ONLY`. A synthetic local ops passcode was used; no production credential was read or used.

The preview initially used the existing static mock verdict. After noticing that this could not validate charity matching, the QA helper was changed to `USE_MOCK_AI=false`, with the model key still blank. The actual deterministic analyzer then handled the charity fixture; the model client rejects before network access when no key is configured. The server restart cleared local memory before community lifecycle tests. The helper remains gitignored at `.superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/start-qa-preview.cjs`.

Screenshots were inspected inline, not saved as repository image files. Evidence below records browser measurements, observed UI transitions and owning source. This is not physical-phone, real-camera, live-model, Supabase or deployed-production verification. Reduced-motion native OS/CSS behavior and full legacy Consumer↔Ops rule loop were not rechecked here.

## 3. Verification and evidence

| Area | Directly observed result |
| :--- | :--- |
| Shell/feed | Mobile bottom navigation and desktop left rail rendered; no horizontal overflow on inspected routes. All 12 synthetic cards retained Bài mẫu. Student and online-seller profiles produced different feed ordering. |
| Reports | Agree changed 1240→1241 once. Reload retained 1241; a repeated agree returned duplicate without increment. THANKS added a visible comment without increasing report count. |
| Comments | A free-text fictional QA comment entered pending review, visible only to its author; another device could not see it. Ops Duyệt made it public. With five visible comments and AI unavailable, summary endpoint returned 200 `{}` and the summary slot stayed absent while normal comments remained usable. This checks failure fallback, not successful model summarization. |
| Post lifecycle | Composer masked synthetic account as `***0000`. Another device received 404 for pending post. Ops approve → UNVERIFIED and public 200; verify → VERIFIED. A later authenticated API HIDE returned 200/HIDDEN and public 404. The UI could not revisit this ordinary verified post: QA-U2 below. |
| Assistant | Focus entered Close; Tab/Shift+Tab wrapped; Escape closed and restored the FAB focus. Offline Analyze returned CAUTION rather than false SAFE. Recovery card worked without model; bank/time/exposure choices persisted to Tự vệ. Recovery scroll position failed: QA-U1. |
| QR lifecycle | Controlled permission denial retained upload fallback; a late grant after closing was stopped. Mounted video attached the correct stream. Hiding stopped/detached tracks; explicit Mở lại máy ảnh reacquired only after video mount. All observed fake/native tracks stopped after completion. |
| QR decoding | Actual upload handler decoded the sample PNG into Kiểm tra. Actual jsQR video decoder decoded a QR drawn into a canvas capture stream (`qa-camera.example/case-video`) and handed off internally to Kiểm tra. This is browser media simulation, not a physical camera. |
| Tự vệ/Tôi | Recovery appeared before Nhận biết. Approved contact source links/dates were present; bank and exposure changed the ordered actions. Keyboard-enabled Easy-read persisted across navigation, enlarged body text to 18.24px and did not cause horizontal overflow. Tôi showed local history/preferences. |
| Charity | Actual deterministic pipeline matched a published official fixture as MATCH_ACTIVE, with organization/bank/account, source URL/date and explicit caveat that matching does not guarantee fundraiser legitimacy. No money transfer or banking integration. Expired/unlisted/wrong-account cases were not browser-repeated in this batch. |
| Ops | Unauthenticated community API returned 401; fixture login enabled 200. Five mobile tabs and `/ops/canh-bao`, `/ops/dieu-tra`, `/ops/luat`, `/ops/thong-ke` rendered without horizontal overflow; pending content stayed private until moderation. Concurrent-session races and production audit persistence were not browser-validated. |

Browser console contained repeated Next CSS preload warnings and expected 404/409 responses from deliberate private-content/duplicate probes. One connection-refused entry coincided with the intentional local server restart. No additional uncaught application exception was identified in the inspected error output. Script errors during harness setup (raw storage parsing, scalar argument mistaken for element UID) were corrected and are not product findings. Programmatic textarea fill sometimes failed to dispatch React input; trusted Space/Backspace synchronized state, so this was not reported as a composer defect.

Prior automated integration evidence remains the **previous batch's** 88 suites / 1080 tests, typecheck, production build and 11 offline PostgreSQL groups. These were not rerun for a read-only UI batch.

## 4. Open findings

### QA-U1 — Important: recovery reply opens at its end

`src/components/assistant/AssistantPanel.tsx:121` unconditionally assigns `scrollTop = scrollHeight` when messages/busy/open change. The same scroll container holds the entire RecoveryPlan. Clicking Tôi vừa bị lừa therefore jumps past the bank/exposure questions and urgent first action, showing the final community step instead. Confirmed at 375px (443px client / ~4083px content) and 1366px (550px client / 4039px content; scrollTop 3490, atBottom true). The user can manually scroll, but urgent guidance is initially skipped. Proposed fix: bring the beginning of the new response/card into view and preserve the reader's position during card interaction; do not scroll the entire recovery card to its end.

### QA-U2 — Important: ordinary verified post cannot be revisited to hide in ops UI

The QA post disappeared after Xác minh. `/api/ops/community` excluded its ID and returned eight UNVERIFIED posts. `listForReview` in both repos selects only PENDING_REVIEW/UNVERIFIED. `handleReviewList` adds VERIFIED only when a report burst is flagged, and ReviewQueue has no lookup/filter to revisit an ordinary verified post. HIDE is supported by the authenticated backend (verified directly, 200→HIDDEN→public404). Proposed fix: provide an authenticated way to retrieve/manage a verified post without crowding or weakening the existing pending queue; keep both repos and access controls consistent.

### QA-M1 — Minor: Easy-read can shrink a 48px control to 46px

`src/app/globals.css:521` sets generic Easy-read button min-height to46px. A feed agree button with `min-h-[48px]` measured46px in Easy-read, despite18.24px root text. Normal-mode inspected mobile controls met48px. Proposed scoped correction: ensure Easy-read target minimum is at least48px. This is an existing global rule, not established as a new regression.

### QA-M2 — Minor: inherited Kiểm tra helper/action text remains below mobile body target

Browser measurements found the Guardian helper/button14.5px, report confirmation14px, and cooling-off action labels15px. Sources: `GuardianCoSignDrawer.tsx` helper/action around281–295; `ReportToOpsButton.tsx` confirmation around36; `CognitiveCoolingOffModal.tsx` action class around48. These are inherited components, not established as integration regressions. Proposed fix only the observed user guidance/actions to the mobile16px body target; do not blanket-enlarge technical codes/measurement captions or unrelated pages.

## 5. Closeout and next batch

Only QA documentation/checkpoint changed. No new library, dataset, AI model, source feature, ignore or suppression. Synthetic local post was hidden after test; all other local records were ephemeral. Own two QA tabs closed; pre-existing localhost tab left untouched. Verified preview process29820 was stopped; final cleanup/check is recorded in the handoff. No push, Supabase migration, live AI request, external contact or deployment.

T-016 production remains TODO. T-047/T-048 remain IN_PROGRESS. Historical minors, including late agree-response count ordering and nudge rearming, were not silently closed. After user OK, propose one direct fix batch for QA-U1/U2/M1/M2 with meaningful behavior checks, local build and targeted browser replay, then report and wait again. Migration004/seed/deploy remain separate later gates.
