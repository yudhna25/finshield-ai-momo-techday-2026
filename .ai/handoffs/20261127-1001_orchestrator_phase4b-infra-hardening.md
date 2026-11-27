# HANDOFF 20261127-1001 — Phase 4b: Claude xong phần hạ tầng/P0 code + chốt ADR-003/004/007; chờ Team Lead dựng Supabase/Vercel/DeepSeek

- **Handoff ID:** `20261127-1001_orchestrator_phase4b-infra-hardening`
- **Timestamp (GMT+7):** `2026-11-27 10:01`
- **From:** `Claude (Opus 5.5)` — Role: `Orchestrator`
- **To:**
  - Team Lead (yudhna25), đang giữ cả 3 Lane.
  - `Codex` (review chéo nhánh này + §2.2 dispatch).
  - `Antigravity` (§2.3 dispatch).
- **Role Failover / Usage Exhaustion?:** `No`
- **Git Branch / Commit:** `feat/p4-orchestrator-infra-hardening` (từ `main @ 79f59e6`). **Chưa merge, chưa push.**

---

## 1. Current State & Context

- **Phase:** `Phase 4b — P0/P1 Hardening song song` (`ADR-007` đã chốt: holdout · Vision text-only fallback · Cooling-Off khi bấm "Tiếp tục chuyển").
- **Đã làm trong phiên:**
  - Toàn bộ phần **không cần hạ tầng thật** của bước 1–5 (Claude): cổng `/api/health`, fallback DeepSeek + smoke 2 bước, KB parity, sửa lỗi `npm run dev` 404, SSE ẩn tab, script `.env.local`, SQL kiểm tra migration, README "How to Run", chốt ADR-003/004.
  - Đã giao việc cho Codex/Antigravity theo [dispatch 0948](./20261127-0948_orchestrator_parallel-p1-dispatch.md); tài liệu dispatch đã ở `main` local `79f59e6`.
- **Còn chặn:** Supabase project, Vercel project và DeepSeek API key do Team Lead tạo. Claude **không** tạo tài khoản và **không** nhập khoá thật vào form.

## 2. Completed in This Session

- [x] `ADR-007` (Human duyệt) và chốt `ADR-003`, `ADR-004` theo hiện trạng (`.ai/DECISIONS.md`).
- [x] Dispatch handoff + BACKLOG/STATE owner (`main @ 79f59e6`).
- [x] `T-014A` (code):
  - `src/lib/db/health-service.ts`: production + in-memory → **503 `misconfigured`**; thêm `warnings[]` (chỉ tên biến, không giá trị): AI, passcode, HMAC, khoá ký.
  - `vercel.json`: `"regions": ["sin1"]`.
- [x] `T-015A` (code):
  - `src/lib/ai/deepseek-client.ts`: cờ `DEEPSEEK_VISION_ENABLED`; retry text-only khi ảnh bị từ chối (400/413/415/422; không retry 401/402/429); trả thêm `imageUsed`.
  - `tests/evals/smoke-deepseek.ts`: 2 bước có mã thoát 0/1/2.
  - `npm run smoke:deepseek`.
- [x] `T-025`: `src/lib/db/patterns-repo.ts` xếp hạng KB giống hệt in-memory, cache 5 phút; RPC `search_scam_patterns_kb` không còn được gọi (giữ trong migration 002).
- [x] `T-027`:
  - `src/lib/db/index.ts`: cache repo trên `globalThis`.
  - `src/lib/db/batch-scorer.ts`: khoá HMAC tạm cũng lên `globalThis`.
  - Test hồi quy `tests/workspace/dev-route-isolation.test.ts` đã **xác nhận FAIL trên code cũ**.
- [x] `T-029`: `src/app/(ops)/ops/workspace-realtime.ts` đóng `EventSource` khi tab ẩn, mở lại và refresh khi hiện; không mở stream nếu tab bắt đầu ở trạng thái ẩn.
- [x] Hạ tầng:
  - `scripts/init-env-local.mjs` (`npm run env:init`): sinh `.env.local` với khoá ngẫu nhiên, không in giá trị, không ghi đè nếu thiếu `--force`.
  - `supabase/verify/post-migration-checks.sql`: 15 kiểm tra chỉ-đọc.
  - `.env.example` thêm `DEEPSEEK_VISION_ENABLED`.
- [x] `T-020`/`T-031`: README §3 viết lại (3.A in-memory · 3.B Supabase + bảng env · 3.C test/eval · 3.D Vercel); §2 bỏ `pgvector`; §5 khai báo font Inter/JetBrains Mono (OFL-1.1); §7 khai báo 3 ảnh mẫu tự sinh.

## 3. In-Progress / Unfinished Items

- Nhánh `feat/p4-orchestrator-infra-hardening` **chờ Codex review chéo** (dispatch §1.5) rồi Orchestrator merge `--no-ff` vào `main`.
- Smoke DeepSeek thật (`T-015A` phần chạy) và deploy (`T-014`) **chờ khoá/hạ tầng thật**.

## 4. Exact Next Steps

1. **Team Lead (hạ tầng):**
   - `npm run env:init`.
   - Tạo Supabase (Singapore) → chạy 3 migration → chạy `supabase/verify/post-migration-checks.sql` (15 dòng `ok = true`) → dán URL/anon/service_role/legacy JWT secret vào `.env.local`.
   - Lấy DeepSeek key → `npm run smoke:deepseek`. Thoát mã 2 → đặt `DEEPSEEK_VISION_ENABLED=false`.
2. **Team Lead:** khởi động Codex và Antigravity bằng prompt ở §3 của [dispatch 0948](./20261127-0948_orchestrator_parallel-p1-dispatch.md). Nếu agent chạy trên cloud, cần push `main` trước.
3. **Codex:** review nhánh này. **Orchestrator:** merge vào `main`, rồi Codex/Antigravity rebase nhánh của mình lên `main` mới (để có `T-027` cho `npm run dev`).
4. **Deploy (`T-014`):**
   - Vercel import repo, nạp env bảng README §3.B cho Production.
   - `/api/health` tab ẩn danh phải có `dbMode: "supabase"` và `warnings: []`.
5. **Sau khi Codex xong `T-024`:** chạy live eval trên holdout (`T-015`) → chốt số cho Slide.

## 5. Blockers & Decisions Needed

- **Hạ tầng & khoá thật** (Team Lead): Supabase Free, Vercel Hobby, DeepSeek API key.
- **Có merge nhánh này vào `main` trước khi Codex review không?** Khuyến nghị: merge ngay nếu Codex chưa khởi động được trong hôm nay, vì `T-027` giúp Antigravity chạy `npm run dev` đúng.

## 6. Compliance Deltas

- **Pre-existing assets added:** `None`.
- **OSS libraries added:** `None` (không thêm dependency; `--env-file` là tính năng có sẵn của Node).
- **AI tools/models used:** `Claude (Opus 5.5)` (Orchestrator).
- **Datasets added/updated:** `None`.
- **Đã cập nhật `README.md` chưa?:** `Yes` (§2, §3, §5 font OFL, §7 ảnh mẫu).

## 7. Files Next Agent Must Read First

1. `AGENTS.md`
2. `.ai/STATE.md`
3. `.ai/ROSTER.md`
4. File này
5. `.ai/handoffs/20261127-0948_orchestrator_parallel-p1-dispatch.md`
6. `.ai/DECISIONS.md` (`ADR-003`, `ADR-004`, `ADR-007`)
7. `README.md` §3
