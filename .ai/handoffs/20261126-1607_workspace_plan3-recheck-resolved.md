# HANDOFF 20261126-1607 — Hoàn tất xử lý toàn bộ 11 mục trong báo cáo Recheck Codex (Lane 3)

- **Handoff ID:** `20261126-1607`
- **Timestamp (GMT+7):** `2026-11-26 16:07`
- **From:** `Antigravity (Gemini 4 Neon)` — Role: `Acting Orchestrator + Lead Developer`
- **To:** `Codex (Lead Engineer) / Lane 1 & Lane 2 Owners` — Target Role: `Lead Engineer / Integration`
- **Role Failover / Usage Exhaustion?:** `No` (giữ nguyên override: Claude Opus 5.5 vẫn đang OUT OF USAGE)
- **Git Branch / Commit:** `feat/lane-3-ops-workspace` *(commit sau closeout này)*

---

## 1. Current State & Context
- **Current Phase:** `Phase 3 — Lane 3 hoàn tất 100% phạm vi nội bộ sau lượt Recheck Codex 20261126-1541`
- **Active Role Override:** Antigravity (`Gemini 4 Neon`) giữ `Acting Orchestrator + Lead Developer`.
- **Tóm tắt bối cảnh:** Toàn bộ 11 mục còn lại / phát sinh từ báo cáo kiểm chứng độc lập của Codex (`20261126-1541`) đã được xử lý triệt để trên nhánh `feat/lane-3-ops-workspace`, bao phủ bằng 12 test hồi quy mới trong `tests/workspace/recheck-fixes.test.ts`. Toàn bộ chuỗi xác minh (`npm test` 85/85, `tsc --noEmit`, `next build`, `package-submission.ps1 -VerifyBuild`, `git diff --check`) đạt exit 0 mà không chạm tới `src/shared/*` hay `supabase/migrations/001_init.sql`.

---

## 2. Completed in This Session
- [x] **New P1 #1 (RPC ACLs):** Thu hồi `EXECUTE` trên cả 3 hàm `SECURITY DEFINER` (`ops_decide_policy_tx`, `increment_api_key_usage`, `search_scam_patterns_kb`) khỏi `PUBLIC`, `anon`, và `authenticated`, chỉ `GRANT EXECUTE ... TO service_role` trong `supabase/migrations/002_ops_security_and_tx.sql`.
- [x] **Orig #1 (Ops Auth & Scope Separation):** Cấm fallback secret trên `NODE_ENV=production` (`OpsSessionConfigError` -> `503`), loại bỏ `analystName` tự khai báo từ client (`resolveAuthoritativeAnalystName`), từ chối mở phiên `DEMO` tự do trên live Supabase (`503 OPS_AUTH_NOT_CONFIGURED`) trừ khi có `OPS_DEMO_PASSCODE` hoặc `OPS_ALLOW_DEMO_SESSION=true`, và chặn phiên `DEMO` thu hồi luật do Chuyên viên xác thực ký (`403 DEMO_SCOPE_RESTRICTED`) tại `src/lib/db/ops-session.ts`, `src/app/api/ops/session/route.ts`, `src/lib/db/ops-policy-service.ts`.
- [x] **Orig #2 (PII & Short Accounts + Legacy Records):** Che tài khoản `<= 4` chữ số không lộ hết số (`maskBankAccount`, `ensureMaskedAccount`), mở rộng che nhãn `Họ tên / Chủ TK / Tên KH / Địa chỉ / CMND / CCCD` & cắt preview `140` ký tự trong `src/lib/db/batch-scorer.ts`, đồng thời áp dụng phòng vệ trên cả chiều ghi lẫn chiều đọc cho bản ghi cũ tại `src/lib/db/alerts-repo.ts` và `GET /api/ops/alerts`.
- [x] **Orig #4 (Policy AST Score Floors):** Nối sàn điểm rủi ro khớp Spec Lane 1 mục 3.2 (`BLOCK >= 90`, `REQUIRE_GUARDIAN >= 85`, `COOLING_OFF >= 65`, `WARN >= 45`) trong `src/lib/db/batch-scorer.ts` để giao dịch khớp luật không bị rớt về `SAFE` hoặc bị batch bỏ qua.
- [x] **Orig #5 (Guardian Broadcast JWT Helper):** Bổ sung và export `mintGuardianRealtimeJwt(token, ttlSeconds = 1800)` (HS256, `role: authenticated`, `guardian_token: token`) từ `src/lib/db/guardian-repo.ts` & `src/lib/db/index.ts` khớp policy `realtime.messages` trong migration `002`.
- [x] **Orig #6 (Containment Preservation):** Chỉ chuyển `NEW -> INVESTIGATING`, giữ nguyên `CONTAINED` khi điều tra lại tại `src/app/api/ops/investigate/route.ts` và `src/app/(ops)/ops/page.tsx`.
- [x] **Orig #7 (Eval Provenance):** `ALTER TABLE eval_runs ALTER COLUMN prompt_injection_resistance DROP NOT NULL / DROP DEFAULT` trong migration `002`, lưu `null` thay vì giả lập `1.0` trong `src/lib/db/eval-runs-repo.ts`, ẩn cột `Chống Injection` khi thiếu số đo và gắn nhãn `SEED PRE-RUN` rõ ràng trong `src/components/ops/ActivePoliciesDrawer.tsx`.
- [x] **Orig #8 (Strict CSV Parser & Physical Lines):** Từ chối số thập phân/sai dấu ngăn cách (`1.5`, `1..000`), từ chối quote lạc giữa trường không ngoặc kép và ký tự thừa sau ngoặc đóng, theo dõi chính xác số dòng vật lý 1-based qua dòng trống và record nhiều dòng trong `src/lib/db/csv-parser.ts`.
- [x] **Orig #12 (Dialog Focus Stability):** Lưu `onClose` trong `useRef` tại `src/components/ops/useDialogA11y.ts` và bọc `handleCloseBatch` / `handleCloseDrawer` bằng `useCallback` tại `src/app/(ops)/ops/page.tsx` để không bao giờ cướp focus khi re-render.
- [x] **Orig #13 (FTS & `pg_trgm` Indexability):** Đặt `SET search_path = public, extensions` cho `search_scam_patterns_kb` và dùng `WHERE k.pattern_text % p_query ORDER BY similarity(...) DESC` khớp chỉ mục GIN `idx_scam_patterns_trgm`.
- [x] **New P2 #2 (Sub-2s Authenticated Alert Push):** Tạo luồng SSE xác thực `GET /api/ops/alerts/stream` (`src/app/api/ops/alerts/stream/route.ts`) kết nối event bus nội bộ (`src/lib/db/ops-events.ts`) và `service_role` Supabase Realtime trên server (0 `anon` SELECT), phát sự kiện từ `alerts`, `policies`, `stress-test`, và nối `EventSource` tại `/ops` (kèm fallback poll 20s chỉ chạy khi SSE đứt).
- [x] **Env Template & Regression Suite:** Cập nhật `.env.example` (chỉ tên biến rỗng) và viết `tests/workspace/recheck-fixes.test.ts` (12 test).

---

## 3. In-Progress / Unfinished Items
- `T-012B` (Live Playground) & `T-014` (Deploy Supabase/Vercel thật): Đang chờ hoàn tất Lane 1 (`POST /api/v1/shield/check`, evaluator dùng chung, `tests/evals/run-eval.ts`), Lane 2 (`/guardian/[token]` đọc `mintGuardianRealtimeJwt` hoặc endpoint poll có xác thực), và biến môi trường production.

---

## 4. Exact Next Steps (Hành động tiếp theo cho Agent kế tiếp)
1. **Codex (Lead Engineer):** Chạy kiểm chứng nhanh lại migration `002` trên PGlite (xác nhận `has_function_privilege('authenticated', ...)` = `false` cho cả 3 RPC và `search_scam_patterns_kb` chạy sạch khi `pg_trgm` nằm trong schema `extensions`) và xác nhận chốt cổng Lane 3.
2. **Lane 1 (Khanh):** Khi merge Phase 4, nối `evaluateActivePolicies` dùng chung giữa Layer 1 `/api/v1/shield/check`, `/api/shield/analyze`, và batch scorer; cung cấp `tests/evals/run-eval.ts` để thay số đo `SEED PRE-RUN`.
3. **Lane 2 (Dương):** Khi xây `/guardian/[token]`, gọi `mintGuardianRealtimeJwt(token)` (từ `@/lib/db`) ở server endpoint có xác thực để mở private channel `guardian:<token>`, hoặc dùng poll endpoint xác thực theo token làm đường dự phòng.
4. **Phase 4 Production (`T-014`):** Chạy `001_init.sql` + `002_ops_security_and_tx.sql` trên Supabase thật, cấu hình đủ `FINSHIELD_OPS_SESSION_SECRET`, `OPS_DEMO_PASSCODE`, `SUPABASE_JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `DEEPSEEK_API_KEY` trên Vercel rồi smoke-test ẩn danh.

---

## 5. Blockers & Decisions Needed
- Chưa có credentials Supabase Project thật & DeepSeek API key thật để thực thi `T-014` (đợi Team Lead cung cấp trong môi trường `.env.local` / Vercel Dashboard).
- Nhắc Team Lead kiểm tra email xác nhận đăng ký từ `techday@mservice.com.vn` trước mốc cứng `27/11/2026 23:59:59`.

---

## 6. Compliance Deltas (Thay đổi cần ghi nhận cho Thể lệ MoMo)
- **Pre-existing assets added:** `None`
- **OSS libraries added:** `None`
- **AI tools/models used:** `Antigravity (Gemini 4 Neon)` — đã khai báo trong `README.md`.
- **Datasets added/updated:** `None`
- **Đã cập nhật `README.md` chưa?:** `No` (không phát sinh thư viện, tài sản, bộ dữ liệu hay công cụ AI mới).

---

## 7. Files Next Agent Must Read First
1. `AGENTS.md`
2. `.ai/STATE.md`
3. `.ai/ROSTER.md`
4. `.ai/handoffs/20261126-1607_workspace_plan3-recheck-resolved.md`
5. `.ai/reports/20261126-1607_workspace_plan3-recheck-resolved.md`
