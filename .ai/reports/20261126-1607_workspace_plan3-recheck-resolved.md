# SESSION REPORT 20261126-1607 — Xử lý triệt để báo cáo Recheck Plan 3 (Codex 20261126-1541)

- **Report ID:** `20261126-1607`
- **Date (GMT+7):** `2026-11-26 16:07`
- **Author:** `Antigravity (Gemini 4 Neon)` — Active Role: `Acting Orchestrator + Lead Developer`
- **Related Handoff:** `.ai/handoffs/20261126-1607_workspace_plan3-recheck-resolved.md`
- **Tasks Covered (`BACKLOG.md`):** `T-011C`, `T-011D`, `T-011W`, `T-007C`, `T-020`

---

## 1. Executive Summary
Đã xử lý triệt để toàn bộ **11 phát hiện còn tồn đọng và phát sinh** (2 P1 + 9 P2/tích hợp trong phạm vi Lane 3) từ báo cáo kiểm chứng độc lập của Codex (`20261126-1541`) trên nhánh `feat/lane-3-ops-workspace`. Toàn bộ giải pháp tuân thủ tuyệt đối nguyên tắc không sửa `src/shared/*` và `supabase/migrations/001_init.sql`, đi kèm 12 bài test hồi quy chuyên biệt (`tests/workspace/recheck-fixes.test.ts`), vượt qua 100% kiểm tra tự động (85/85 test, `tsc --noEmit`, `next build`, và `scripts/package-submission.ps1 -VerifyBuild` với 147 file sạch, 0 vi phạm).

---

## 2. Đối chiếu từng mục trong Báo cáo Recheck (`20261126-1541`)

| Mục | Loại | Giải pháp kỹ thuật đã triển khai | File chính |
| :--- | :---: | :--- | :--- |
| **New P1 #1 · RPC ACLs** | `P1` | `REVOKE ALL` trên cả 3 RPC `SECURITY DEFINER` (`ops_decide_policy_tx`, `increment_api_key_usage`, `search_scam_patterns_kb`) khỏi `PUBLIC`, `anon`, và `authenticated`; chỉ `GRANT EXECUTE ... TO service_role`. | `supabase/migrations/002_ops_security_and_tx.sql` |
| **Orig #1 · Ops Auth & Isolation** | `P1` | Ném `OpsSessionConfigError` (`503`) nếu production thiếu secret mạnh (`>= 16` ký tự, không phải `change-me...`); server tự ấn định danh tính (`resolveAuthoritativeAnalystName`) bỏ qua `body.analystName`; từ chối mở phiên `DEMO` trên live Supabase (`503 OPS_AUTH_NOT_CONFIGURED`) nếu chưa có `OPS_DEMO_PASSCODE` hoặc `OPS_ALLOW_DEMO_SESSION=true`; chặn `DEMO` thu hồi luật đã được Chuyên viên xác thực ký (`403 DEMO_SCOPE_RESTRICTED`). | `src/lib/db/ops-session.ts`, `src/app/api/ops/session/route.ts`, `src/lib/db/ops-policy-service.ts`, `src/app/api/ops/policies/route.ts`, `src/app/(ops)/ops/page.tsx` |
| **Orig #2 · PII & Legacy Rows** | `P2` | Che tài khoản ngắn `<= 4` chữ số không lộ toàn bộ (`1234 -> ***34`, `12 -> ***2`), bổ sung `ensureMaskedAccount`, mở rộng che nhãn `Họ tên/Chủ TK/Tên KH/Địa chỉ/CMND/CCCD` + giới hạn preview `140` ký tự, và áp dụng phòng vệ trên cả chiều ghi lẫn chiều đọc cho bản ghi cũ. | `src/lib/db/batch-scorer.ts`, `src/lib/db/alerts-repo.ts`, `src/app/api/ops/alerts/route.ts` |
| **Orig #4 · Policy AST Floor** | `P2` | Áp sàn rủi ro theo đúng Spec Lane 1 mục 3.2: `BLOCK >= 90`, `REQUIRE_GUARDIAN >= 85`, `COOLING_OFF >= 65`, `WARN >= 45` để mẫu khớp luật không bị rơi về `SAFE` hoặc bị batch bỏ sót. | `src/lib/db/batch-scorer.ts` |
| **Orig #5 · Guardian Broadcast JWT** | `P2` | Bổ sung & export `mintGuardianRealtimeJwt(token, ttlSeconds = 1800)` ký HS256 với `SUPABASE_JWT_SECRET` chứa claim `guardian_token` khớp policy `realtime.messages` cho Lane 2 tích hợp. | `src/lib/db/guardian-repo.ts`, `src/lib/db/index.ts` |
| **Orig #6 · Containment Preservation** | `P2` | Chỉ chuyển trạng thái `NEW -> INVESTIGATING`; giữ nguyên `CONTAINED` khi điều tra lại cảnh báo đã có luật chặn hiệu lực. | `src/app/api/ops/investigate/route.ts`, `src/app/(ops)/ops/page.tsx` |
| **Orig #7 · Eval Provenance** | `P2` | Cho phép `eval_runs.prompt_injection_resistance` nhận `NULL` trong migration `002`, lưu `null` thay vì `1.0` trong `eval-runs-repo.ts`, ẩn thanh `Chống Injection` khi chưa đo và gắn badge `SEED PRE-RUN` trong `ActivePoliciesDrawer`. | `supabase/migrations/002_ops_security_and_tx.sql`, `src/lib/db/eval-runs-repo.ts`, `src/components/ops/ActivePoliciesDrawer.tsx` |
| **Orig #8 · Strict CSV & Line Numbers** | `P2` | Từ chối `1.5`, `1..000`, quote lạc giữa trường chưa bọc ngoặc và ký tự dư sau ngoặc đóng; theo dõi đúng số dòng vật lý 1-based sau dòng trống và record nhiều dòng. | `src/lib/db/csv-parser.ts` |
| **Orig #12 · Dialog Focus Stability** | `P2` | Lưu `onClose` trong `useRef` (dependency `[open, containerRef]`) và bọc callback bằng `useCallback` để re-render/refresh dữ liệu không làm mất focus input đang nhập. | `src/components/ops/useDialogA11y.ts`, `src/app/(ops)/ops/page.tsx` |
| **Orig #13 · FTS & `pg_trgm`** | `P2` | Đặt `SET search_path = public, extensions` và truy vấn nhánh dự phòng bằng `WHERE k.pattern_text % p_query ORDER BY similarity(...) DESC` tận dụng chỉ mục GIN `idx_scam_patterns_trgm`. | `supabase/migrations/002_ops_security_and_tx.sql` |
| **New P2 #2 · Sub-2s Alert Stream** | `P2` | Tạo SSE có xác thực `GET /api/ops/alerts/stream` (401 nếu chưa đăng nhập; nối event bus nội bộ `< 50ms` + server-side `service_role` Supabase Realtime, 0 `anon` SELECT), phát sự kiện từ `alerts`/`policies`/`stress-test`, nối `EventSource` tại `/ops` kèm fallback 20s khi mất kết nối. | `src/lib/db/ops-events.ts`, `src/app/api/ops/alerts/stream/route.ts`, `src/app/api/ops/{alerts,policies,stress-test}/route.ts`, `src/app/(ops)/ops/page.tsx`, `src/components/ops/AlertQueuePanel.tsx` |

---

## 3. Verification & Evidence (Bằng chứng kiểm chứng thực tế)
Chạy tươi sau chỉnh sửa cuối cùng:
- `npm.cmd test` -> **14/14 test files passed, 85/85 tests passed** (`tests/workspace/recheck-fixes.test.ts` 12/12 PASS, `p1-security-hardening.test.ts` 14/14 PASS, `p2-quality-hardening.test.ts` 8/8 PASS, `package-audit.test.ts` 3/3 PASS).
- `npm.cmd run typecheck` -> `tsc --noEmit` **exit 0** (0 lỗi).
- `npm.cmd run build` -> `next build` (Next.js 15.5.29) **exit 0**, phát hành sạch route `ƒ /api/ops/alerts/stream` cùng toàn bộ API/UI `/ops` và `/developers`.
- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/package-submission.ps1 -VerifyBuild` ->
  - `EXTRACT VERIFIED: Required project files present in extracted archive.`
  - `BUILD VERIFIED: Extracted submission ZIP passed clean npm ci + npm run build.`
  - `AUDIT PASSED: Packaged 147 clean files (1025.1 KB) -> deliverables/submission-zip/FinShield_AI_MoMo_TechContest_2026.zip (0 secret/path violations).`
- `git diff --check` -> **exit 0**.

---

## 4. Key Findings, Decisions & Trade-offs
- **Bảo toàn ranh giới đa lane:** Không đụng vào `src/shared/*` và `001_init.sql`. Mọi cấu hình SQL bổ sung (ACL, nullable `eval_runs`, `search_path = public, extensions`) đặt trong `supabase/migrations/002_ops_security_and_tx.sql`.
- **Tránh lộ dữ liệu qua Realtime mà vẫn đạt `< 2s`:** Thay vì mở lại `anon SELECT` trên `scam_alerts`, server mở SSE `GET /api/ops/alerts/stream` yêu cầu cookie HttpOnly đã ký và tự lắng nghe `postgres_changes` bằng `service_role`, đảm bảo nguyên tắc đặc quyền tối thiểu.
- **Bộ kiểm toán bí mật hoạt động thực chiến:** Trong quá trình chạy `-VerifyBuild`, script đã tự phát hiện một chuỗi test mẫu mang tiền tố khóa Supabase trong `recheck-fixes.test.ts` và chặn gói ZIP; sau khi đổi sang chuỗi dummy an toàn, kiểm toán đạt 0 vi phạm.

---

## 5. Compliance & Risk Assessment (Thể lệ MoMo Tech Contest 2026)
- **Tuân thủ Thể lệ (Điều 10, 12, 28, 31):** Đạt — repo Private, 0 bí mật/PII thật, không thêm dependency/tài sản/dữ liệu mới chưa khai báo, ZIP sạch cài đặt và build lại độc lập thành công.
- **Rủi ro còn lại ở Phase 4:**
  - Cần kiểm chứng thực địa trên Postgres/Supabase thật (kiểm tra `has_function_privilege`, kế hoạch truy vấn `EXPLAIN` của `search_scam_patterns_kb`, và WebSocket Private Broadcast với Lane 2).
  - Cần chạy `tests/evals/run-eval.ts` sau khi Lane 1 hoàn thiện để thay số liệu `SEED PRE-RUN` bằng kết quả đo thật trước hạn `03/12/2026 18:00`.

---

## 6. Backlog & Timeline Status
- **Hoàn thành trong phiên:** `T-011C` (phạm vi Lane 3), `T-011D` (phạm vi Lane 3), `T-011W`.
- **Còn lại ưu tiên P0:** Hoàn thiện Lane 1 (`T-008`, `T-010A/B`, `T-015`), Lane 2 (`T-009`, `T-011A/B`), rồi hợp nhất triển khai thật (`T-014`, `T-016`) trước Feature Freeze `01/12/2026 23:59`.
