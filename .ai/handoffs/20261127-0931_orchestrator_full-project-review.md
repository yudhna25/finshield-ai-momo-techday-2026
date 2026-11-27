# HANDOFF 20261127-0931 — Full-Project Review xong; mở Phase 4 (Deploy + Live Eval) & giao việc P0/P1

- **Handoff ID:** `20261127-0931_orchestrator_full-project-review`
- **Timestamp (GMT+7):** `2026-11-27 09:31`
- **From:** `Claude (Opus 5.5)` — Role: `Orchestrator`
- **To:**
  - Human M3 (Team Lead): hạ tầng Supabase/Vercel.
  - Khanh (L1) + Hydrogen: eval & AI core.
  - Dương (L2): sample/UX.
  - Antigravity: Acting Lead Engineer + Lead Developer, review các bản sửa.
- **Target Role:** thực thi `T-014A`, `T-015A`, `T-024`..`T-031`.
- **Role Failover / Usage Exhaustion?:** `No` — Claude nhận lại Orchestrator lúc `09:19` (ROSTER #3). Antigravity vẫn giữ Acting Lead Engineer vì Codex chưa quay lại.
- **Git Branch / Commit:** `main @ fb80722`. Phiên này chỉ sửa tài liệu và **chưa commit**.

---

## 1. Current State & Context

- **Current Phase:** `Phase 4 — Production Deploy, Live Eval & P1 Hardening` (cổng Full-Project Review: **ĐÃ XONG**).
- **Tóm tắt:**
  - `main` xanh: `261/261` test, `tsc`, build 20 route, eval deterministic 5/5; repo PRIVATE.
  - Review phát hiện **3 cổng P0** (env/DB-mode, kiểm chứng DeepSeek Vision, freeze auto-deploy) và **9 mục P1**. Chi tiết và bằng chứng trong [report](../reports/20261127-0931_orchestrator_full-project-review.md).
  - Không có P0 nào là lỗi code chặn build; tất cả là **cổng cấu hình/kiểm chứng** cần qua khi deploy.

## 2. Completed in This Session

- [x] Resume Procedure: `.ai/ROSTER.md` (#3), `AGENTS.md` §2, `CLAUDE.md`, `README.md` §6.1.
- [x] Thẩm định 20 route, 3 migration, PII/RLS/JWT/Auth/Rate-limit/Prompt-injection, Realtime, cấu hình Vercel/Supabase.
- [x] Chạy lại `npm test`, `typecheck`, `eval --mode=deterministic`, `build`, đều PASS.
- [x] Chạy 4 preset BGK với ảnh mẫu thật và đo ELA.
- [x] Đi luồng demo trên trình duyệt (`next dev` + đối chứng `next start`).
- [x] Phân tích trần HIGH-cohort ở live (≤ 20/48) và độ lệch Threat KB giữa Supabase và in-memory.
- [x] Ghi task mới vào `.ai/BACKLOG.md`, cập nhật `.ai/STATE.md`.

## 3. In-Progress / Unfinished Items

- Chưa sửa mã nguồn: mọi P0/P1 đều là việc của lane theo bảng dưới.
- Chưa commit các thay đổi tài liệu của phiên này. Cần commit `[claude/orchestrator] docs: ...` khi Human đồng ý.

## 4. Exact Next Steps (Kế hoạch Phase 4 → 6)

### 4.1. Phase 4 — Deploy & Live Eval

**Thứ 6 · 27/11 — Hạ tầng (Human M3, có Antigravity hỗ trợ)**

1. **`T-007C`: Supabase Free.**
   - Tạo project ở region **Singapore (`ap-southeast-1`)**.
   - SQL Editor chạy lần lượt `001_init.sql` → `002_ops_security_and_tx.sql` → `003_guardian_nudges.sql`.
   - Kiểm tra 3 điểm:
     - `select * from pg_publication_tables where pubname='supabase_realtime'` có `scam_alerts`, `policy_rules`.
     - `realtime.messages` có policy `guardian_private_broadcast_select`.
     - `select count(*) from scam_patterns_kb` = 20.
   - Lấy **legacy** `anon`, `service_role` và **legacy JWT secret** (Settings → API / JWT Keys). Nếu project chỉ có JWT Signing Keys mới, ghi chú lại; Guardian sẽ lùi về polling.
2. **`T-015A` (P0-2), làm ngay sau bước 1, do Khanh:** tạo `.env.local` cục bộ (**không commit**) rồi chạy:
   ```powershell
   npx tsx tests/evals/smoke-deepseek.ts
   ```
   - PASS → giữ thiết kế hiện tại.
   - FAIL ở phần Vision (4xx/sai màu) → thêm `DEEPSEEK_VISION_ENABLED=false` + retry text-only trong `src/lib/ai/consumer-agent.ts`/`deepseek-client.ts`; ghi ADR bổ sung cho `ADR-002`.
   - Nếu model id `deepseek-flash` sai → sửa `DEEPSEEK_MODEL`, ghi lại trong `ADR-002`.
3. **`T-014` + `T-014A`: Vercel Hobby.**
   - Import repo private, Framework Next.js, chọn function region **`sin1`**.
   - Env Production:

     | Biến | Giá trị / Yêu cầu |
     | :--- | :--- |
     | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET` | Lấy từ bước 1 |
     | `DEEPSEEK_API_KEY` | Key thật |
     | `DEEPSEEK_BASE_URL` | `https://api.deepseek.com/v1` |
     | `DEEPSEEK_MODEL` | Theo kết quả bước 2 |
     | `DEEPSEEK_DAILY_CALL_CAP` | `1000` (sau khi có `T-028`; trước đó giữ `400`) |
     | `FINSHIELD_HMAC_SECRET`, `FINSHIELD_OPS_SESSION_SECRET` | 2 chuỗi ngẫu nhiên ≥ 32 ký tự, khác nhau |
     | `OPS_DEMO_PASSCODE` | Chuỗi dễ gõ, sẽ in trong Product Guide |
     | `OPS_VERIFIED_ANALYST_NAME` | Ví dụ `BGK Analyst` |
     | `USE_MOCK_AI` | `false` |

   - **Không** đặt `SUPABASE_REALTIME_PRIVATE=false`.
   - Deploy, rồi mở `https://<prod>.vercel.app/api/health` bằng tab ẩn danh: phải thấy `"dbMode":"supabase"`, `"status":"ok"`.

**Thứ 7 · 28/11 — Sửa P1 song song (mỗi lane trên nhánh riêng, PR về `main`, Antigravity review)**

| Task | Lane | File chính | Định nghĩa xong |
| :--- | :--- | :--- | :--- |
| `T-014A` *(phần code)* | L3 | `src/lib/db/health-service.ts` | `/api/health` → 503 khi `VERCEL_ENV=production` và in-memory; có test |
| `T-025` (P1-2) | L3 | `src/lib/db/patterns-repo.ts` | Xếp hạng KB trong TS giống `in-memory-repos.ts`; test parity 2 repo trên cùng 5 query |
| `T-026` (P1-3) | L2 (+L1) | `tests/consumer/generate-samples.ts`, `public/samples/sample-bill-tampered.jpg` | ELA mẫu ≥ 65 tại vùng số tiền; test assert `img-ela-anomaly` + `bboxZone`; overlay hiện ô khoanh trên trình duyệt |
| `T-027` (P1-4) | L3 | `src/lib/db/index.ts`, `src/lib/db/ops-events.ts` | Cache trên `globalThis`; `npm run dev` → preset shipper → tạo link Guardian 200 |
| `T-028` (P1-6) | L1 + L2 | `src/app/api/shield/analyze/route.ts` (+ limiter dùng chung) | 429 sau ~10 req/phút/IP; cap mới trên Vercel |
| `T-029` (P1-7) | L3 | `src/app/(ops)/ops/workspace-realtime.ts` | Đóng `EventSource` khi tab ẩn, mở lại khi hiện; test |

**Chủ nhật · 29/11 — Chiều sâu AI & Eval (L1 Khanh + Hydrogen)**

- **`T-024` (P1-1):**
  - Mở cổng LLM (`needsModel`) cho `CHAT_CHECK`/`RECEIPT_CHECK` có nội dung đáng kể.
  - Bổ sung từ khóa L1 (OTP/mật khẩu, đặt cọc, nộp phí để rút, viện phí, tài khoản thuê).
  - Viết lại `data/eval-cases.json`: tin nhắn ngôi thứ nhất, ảnh thật cho 10 ca biên lai, ≥ 40 ca sạch, injection không có APK.
  - Tách `dev` / `holdout` (thêm trường `split`). **Không chỉnh lexicon dựa trên holdout.**
- **`T-030` (P1-8):** thêm `reasonVi` vào assessment và signal `VISION_AI`; hiển thị "AI giải thích" trên `VerdictHeroCard`; nhánh luật nền hiện "Chặn ngay bằng luật — 0đ, không cần AI"; sửa stage `0 ms`.
- **`T-015` (live):**
  ```powershell
  npm run eval -- --mode=live
  ```
  Chạy cả dev và holdout; ghi `eval_runs` và `docs/research/EVAL_RESULTS.md`. **Mục tiêu holdout:** CRITICAL ≥ 90%, FPR ≤ 5%, HIGH-cohort ≥ 70%, injection không-APK 100%.

**Thứ 2 · 30/11 — Quản trị & tài liệu (Orchestrator + L3)**

- **`T-031` (P1-9):** chốt `ADR-003`/`ADR-004` theo hiện trạng (+ ADR bổ sung nếu đổi Vision). Sửa README: bỏ `pgvector`, thêm font Inter/JetBrains Mono (OFL-1.1), thêm `public/samples/*` vào bảng dữ liệu.
- **`T-020` (P1-5):** viết lại README §3 "How to Run" cho 2 chế độ:
  - **(a) In-memory demo:** `npm ci && npm run dev`.
  - **(b) Supabase:** migrations theo thứ tự, bảng env, cách chạy eval, passcode Ops, khoá session tối thiểu khi `npm start`.
- Chạy lại toàn bộ `npm test` / `typecheck` / `build` / `eval`.

**Thứ 3 · 01/12 — `T-016` Feature Freeze Smoke (cả đội, đến 23:59)**

Trên **Production URL**, tab ẩn danh, desktop + điện thoại:

1. `/api/health` có `dbMode: supabase`.
2. 4 preset: shipper CRITICAL, quishing CRITICAL, bill có ô ELA khoanh số tiền, ăn trưa SAFE.
3. Shipper → "Nhờ người thân" → mở link `/guardian/[token]` **trên điện thoại khác** → chọn Dừng → màn hình người gửi cập nhật trong ≤ 5 giây.
4. `/ops` → nhập passcode → alert mới xuất hiện → Investigate 3-Agent (có trace `DONE` hoặc `FALLBACK` rõ ràng) → Approve.
5. Banner "luật mới" xuất hiện trên `/` (Realtime hoặc poll).
6. Gọi API v1 kiểm tra luật được áp ngay:
   ```powershell
   curl.exe -X POST https://<prod>/api/v1/shield/check -H "x-api-key: fs_live_demo_momo2026_finshield" -H "content-type: application/json" -d "{\"channel\":\"TRANSFER\",\"text\":\"test\",\"recipientAccount\":\"...\"}"
   ```
   `matchedPolicyIds` phải chứa luật vừa duyệt.
7. `/developers` playground chạy được.
8. Thu hồi luật thử nghiệm sau khi xong.

Sau khi PASS: **Feature Freeze**, chỉ sửa bug P0.

### 4.2. Phase 5 — Deliverables (Thứ 4 · 02/12)

- **`T-017` (M3 + Orchestrator):** Slide PDF ≤ 10 trang, dùng **nguyên cho Chung kết**:
  - (1) Vấn đề kèm số liệu A05/NCA.
  - (2) Persona & hành trình.
  - (3) Kiến trúc 5 tầng + "LLM chỉ nâng, không hạ".
  - (4) Demo Consumer.
  - (5) Guardian.
  - (6) Ops 3-Agent + HITL.
  - (7) API v1 & mở rộng.
  - (8) Eval **holdout live** kèm chú thích phương pháp.
  - (9) Bảo mật/PII/tuân thủ (Nghị định 13).
  - (10) Tác động & lộ trình.

  Orchestrator rà soát lần cuối trước khi xuất PDF.
- **`T-018` (M3 + cả đội):** Video MP4 dài 2:35–2:55, quay trên Production URL theo đúng kịch bản smoke §4.1 bước 2–6; có phụ đề.
- **`T-019` (L2 Dương):** Product Guide PDF ≤ 1 trang A4, gồm Production URL, **passcode `/ops`**, link `/guardian` mẫu (hướng dẫn tạo) và lộ trình 3 phút. Chạy `deliverables/product-guide/export-guide.mjs`.

### 4.3. Phase 6 — Audit, Nộp & Freeze (Thứ 5 · 03/12)

- **`T-021` (Orchestrator + Antigravity), xong trước 15:00:**
  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/package-submission.ps1 -VerifyBuild
  ```
  - Giải nén sang thư mục sạch, chạy theo README chế độ (a).
  - Đối chiếu checklist `docs/contest/RULES_COMPLIANCE.md` §5.
  - Kiểm tra repo vẫn PRIVATE.
- **`T-022` (Team Lead):** nộp Google Form **trước 18:00** (hạn chót 23:59:59).
- **`T-023` (M3 + Orchestrator) — Freeze Mode ngay sau khi nộp (P0-3):**
  - Vercel → Settings → Git → *Ignored Build Step* = `exit 0`, hoặc *Disconnect*.
  - Bật branch protection cho `main`.
  - Ghi `deployment id` đã nộp vào `STATE.md`.
  - Từ 04/12 đến 11/12: mỗi ngày kiểm tra `/api/health`, Vercel Usage, Supabase usage và log Cron. **Không deploy lại.**

## 5. Blockers & Decisions Needed

- **Human M3:** cung cấp/tạo Supabase project, Vercel project và DeepSeek API key (budget `$20`, `ADR-002`). Đây là tiền đề cho mọi việc P0.
- **Quyết định cần chốt (Orchestrator đề xuất, Human duyệt):**
  1. Đồng ý tách eval thành dev/holdout và chỉ công bố số holdout? *(Khuyến nghị: Có.)*
  2. Nếu DeepSeek không hỗ trợ Vision: chấp nhận demo bill dựa trên EXIF + ELA + LLM text, hay đổi model? *(Đổi model cần ADR mới; khuyến nghị giữ DeepSeek, retry text-only, vì thời gian còn ít.)*
  3. Cooling-Off cho preset BGK: giữ tự bật hay chỉ bật khi bấm "Tiếp tục chuyển"? *(Khuyến nghị: chỉ bật khi bấm tiếp tục, để giữ 3 phút demo.)*

## 6. Compliance Deltas

- **Pre-existing assets added:** `None`.
- **OSS libraries added:** `None`. Font Inter & JetBrains Mono (OFL-1.1) **đang dùng nhưng chưa khai báo**, đã giao cho `T-031`.
- **AI tools/models used:** `Claude (Opus 5.5)` với vai trò Orchestrator (đã cập nhật README §6.1).
- **Datasets added/updated:** `None`. Ảnh `public/samples/*` cần được khai báo (giao cho `T-031`).
- **Đã cập nhật `README.md` chưa?:** `Yes` (§6.1). Các điểm còn lại thuộc `T-031`/`T-020`.

## 7. Files Next Agent Must Read First

1. `AGENTS.md`
2. `.ai/STATE.md`
3. `.ai/ROSTER.md`
4. `.ai/handoffs/20261127-0931_orchestrator_full-project-review.md` (file này)
5. `.ai/reports/20261127-0931_orchestrator_full-project-review.md` (findings và bằng chứng đầy đủ)
6. `.ai/BACKLOG.md` (các task `T-014A`, `T-015A`, `T-024`..`T-033`)
7. Theo task:
   - `src/lib/ai/consumer-agent.ts`, `src/lib/ai/deepseek-client.ts` (L1)
   - `tests/consumer/generate-samples.ts` (L2)
   - `src/lib/db/{index,patterns-repo,health-service}.ts`, `src/app/(ops)/ops/workspace-realtime.ts` (L3)
