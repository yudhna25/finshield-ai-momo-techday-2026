# T-016 — Mobile community release smoke

Status: **30/11 15:30 — migration 004 + 12 seeds applied; deployed `dpl_9tWZx9cM5ZdiA57S4aChVzs8snse` @ `f2d55eb`. Read-only production smoke 375/1366 PASS** (health supabase, pages 200, ops APIs 401 without cookie, 12 seed cards, assistant opens at reply start, Kiểm tra live AI 95/100, no overflow, no runtime errors) — see `.ai/reports/20261130-1530_orchestrator_triage-migration-deploy.md`. Still pending (Team Lead): ops login moderation/lookup, real writes (post/agree/comment/summary), real phone camera over HTTPS.

Local rehearsal30/11 completed on product main`4b94a15` at375×812/1366×900 using isolated Chrome contexts, in-memory DB and no model/DB keys. **UI gate: 2 Important+2 Minor found, fixed 30/11 15:05 on branch `codex/ui-qa-fixes-20261130` and re-checked at 375/1366 (merged `b663027`, deployed)**, recorded in [QA report](../../.ai/reports/20261130-1350_orchestrator_integrated-browser-qa.md). Summary-unavailable fallback, fixture moderation, QR upload/video simulation, deterministic active-charity match and recovery were exercised; successful live summary, physical camera, native reduced motion, full legacy rule loop and production persistence were not. All production Evidence cells below remain pending. The earlier automated integration run was88suites/1080tests; not rerun for this UI rehearsal.

Record commit, deployment ID, `/api/health` response, viewport, browser and evidence path per run. Run at **375×812** and **1366×900**, light and specialist dark; repeat critical actions with Easy-read and reduced motion. Keep the previous Vercel deployment for rollback. Camera hardware permission requires a real device check as well as fallback testing.

| Check | Actions and expected result | Evidence |
| :--- | :--- | :--- |
| Online readiness | Anonymous `/api/health` is 200 with `dbMode: supabase`; no missing-migration errors. Main pages open without local tools. | Pending production |
| Shell | User starts light; four labelled destinations and central QR; switch to specialist prompts passcode; guardian link opens light without shell. No horizontal overflow or navigation covering content. | Pending |
| Feed identity | Use two separate browser profiles, select different groups/interests, see ranking inputs differ. Storage denial still leaves a usable in-memory profile. Bài mẫu remains visible on all synthetic posts. | Pending |
| Warning lifecycle | Compose fictional warning using `.example` and synthetic identifiers. Masked preview; suspicious content held; author sees Chờ duyệt but another device cannot read pending/rejected/hidden content. | Pending |
| Reports | Agree once; refresh or double tap returns duplicate without increment. A second browser device can add one report. Thanks does not add a report; matching quick replies do. | Pending |
| Specialist moderation | Without cookie every moderation API is 401. Login, approve pending post → Chưa xác minh, verify → Đã xác minh, see audit entry and ranking promotion. Hide removes it from public detail/feed. Try two sessions concurrently. | Pending |
| Comments and summary | Post visible comments, pending PII is private; five visible comments enable labelled AI summary when AI is available. Hiding source comments removes invalid summaries; AI failure hides slot without breaking comments. | Pending |
| Camera | Allow permission and scan a synthetic QR; result goes to Kiểm tra. Close/tab hide stops tracks. Deny/no camera/decoder failure offers image upload. Verify real phone over HTTPS. | Pending |
| Before transfer | Shipper, tampered bill, clean sample. Evidence still visible. Brake opens only on Tiếp tục chuyển; simulated 30-minute lock requires critical risk and stranger call. Guardian advice returns to sender. | Pending |
| Recovery | Tự vệ starts with recovery. Different bank/time/exposure changes ordered checklist; source URL/date and bank contact are from approved data. Reload checklist survives; draft is masked and reviewed before submission. | Pending |
| Charity | Active published fixture, expired fixture, unlisted account, claimed organisation with wrong account. No-match is not a fraud verdict; active match is not proof of fundraiser legitimacy. Source/date + checklist remain visible. | Pending |
| Assistant | Home floating button, chips, focus trap/Escape/restore focus. Recovery card works without model. Analyze and charity use existing pipeline. Draft requires user action. Refuse transfers/refund promises/recovery services; hallucinated phone/URL absent. Dismiss/reduced motion suppress nudges. | Pending |
| Existing loop | Report → ops investigation → human-approved demo rule → consumer/API update; API key checks, rate limits and guardian TTL remain effective. Revoke demo rules after run via normal UI. | Pending |
| Final assets | Guide PDF is one A4 page with live URL and approved demo passcode (never commit a secret); counts/routes/source declarations agree with release. Submission ZIP excludes secrets, worktrees, `.superpowers`, generated logs. | Pending |

## Database change, after approval

1. Confirm the target project and backup/check existing migrations 001–003. Review `supabase/migrations/004_community.sql`; it is a transaction and is not rerun-safe after successful application.
2. Team Lead applies 004 through SQL Editor. Run read-only `supabase/verify/community-checks.sql`: four tables have RLS; anon/authenticated lack direct SELECT; RPC execute access is service role only.
3. Generate the reviewable seed **offline**: `node --import tsx scripts/prepare-community-seed.ts > community-seed.sql`. Review twelve inserts with `is_seed=true`, stable UUIDs, fictional cases and simulated counts. Apply after approval. Reapplication skips those IDs and never overwrites user posts. The ordinary post API intentionally cannot set the Bài mẫu flag, so seed SQL preserves that label.
4. Confirm twelve seed IDs, API health `supabase`, public feed and specialist session. Only then deploy the approved main commit.
5. On failed app smoke, restore the prior Vercel deployment. Do not drop community tables or delete real reports as an automated rollback; assess the forward fix separately.
