# SESSION REPORT 20261127-1001 — Phase 4b: hạ tầng triển khai, P0 code gates & sửa P1 Lane 3

- **Report ID:** `20261127-1001_orchestrator_phase4b-infra-hardening`
- **Date (GMT+7):** `2026-11-27 10:01` (kiểm chứng cuối `10:1x`)
- **Author:** `Claude (Opus 5.5)` — Active Role: `Orchestrator`
- **Related Handoff:** `.ai/handoffs/20261127-1001_orchestrator_phase4b-infra-hardening.md`
- **Tasks Covered:** `T-014A` (code), `T-015A` (code), `T-020` (README), `T-025`, `T-027`, `T-029`, `T-031`; `ADR-003`, `ADR-004`, `ADR-007`; dispatch Codex/Antigravity.
- **Nhánh:** `feat/p4-orchestrator-infra-hardening` (từ `main @ 79f59e6`)

---

## 1. Executive Summary

Team Lead tạm giữ cả 3 Lane và yêu cầu chạy song song bước 1–5 của kế hoạch Phase 4. Trong phiên này:

- Team Lead **duyệt 3 quyết định** → `ADR-007`: eval dev/holdout, Vision lùi về text-only, Cooling-Off bật khi bấm "Tiếp tục chuyển".
- **Giao việc song song** cho Codex (AI/eval/rate-limit) và Antigravity (ảnh ELA/UX/AI-UI): mỗi agent một worktree, phạm vi file không chồng lấn, có prompt khởi động sẵn.
- **Claude hoàn tất mọi phần không cần hạ tầng thật:**
  - Cổng `/api/health` chống deploy ở chế độ in-memory.
  - Fallback text-only + smoke DeepSeek 2 bước.
  - Threat KB trên Supabase xếp hạng giống eval.
  - Sửa lỗi `npm run dev` làm Guardian/Báo cáo 404, xác minh trên `next dev` thật.
  - SSE `/ops` đóng khi tab ẩn.
  - Script `.env.local`, SQL kiểm tra migration.
  - README "How to Run" 2 chế độ; chốt ADR-003/004.
- **Còn chặn:** Supabase/Vercel/DeepSeek key do Team Lead tạo.

## 2. Deliverables & Files Touched

| File / Artifact | Hành động | Mô tả |
| :--- | :--- | :--- |
| `.ai/DECISIONS.md` | Modified | `ADR-007` mới; `ADR-003`, `ADR-004` → `ACCEPTED` (as-built) |
| `.ai/handoffs/20261127-0948_orchestrator_parallel-p1-dispatch.md` | Created (trên `main` `79f59e6`) | Phân công Claude/Codex/Antigravity, worktree, DoD, review chéo, prompt mẫu |
| `src/lib/db/health-service.ts` | Modified | 503 `misconfigured` khi production + in-memory; `warnings[]` (tên biến, không giá trị) |
| `vercel.json` | Modified | `"regions": ["sin1"]` (gần Supabase Singapore) |
| `src/lib/ai/deepseek-client.ts` | Modified | `DEEPSEEK_VISION_ENABLED`; retry text-only cho 400/413/415/422; trả `imageUsed` |
| `tests/evals/smoke-deepseek.ts` | Rewritten | Bước 1 JSON văn bản → bước 2 Vision; mã thoát 0/1/2 kèm khuyến nghị env |
| `src/lib/db/patterns-repo.ts` | Rewritten | `rankPatterns` giống hệt in-memory; cache 5 phút; bỏ gọi RPC AND-tsquery |
| `src/lib/db/index.ts`, `src/lib/db/batch-scorer.ts` | Modified | Cache repo + khoá HMAC tạm lên `globalThis` (sửa 404 khi `next dev`) |
| `src/app/(ops)/ops/workspace-realtime.ts` | Modified | Đóng/mở `EventSource` theo `visibilitychange` |
| `scripts/init-env-local.mjs`, `package.json` | Created/Modified | `npm run env:init`, `npm run smoke:deepseek` |
| `supabase/verify/post-migration-checks.sql` | Created | 15 kiểm tra chỉ-đọc sau 3 migration |
| `.env.example` | Modified | Thêm `DEEPSEEK_VISION_ENABLED=true` |
| `README.md` | Modified | §2 bỏ `pgvector`; §3 How to Run (3.A–3.D, bảng env); §5 font OFL-1.1; §7 ảnh mẫu tự sinh |
| `tests/workspace/{dev-route-isolation,init-env-local,patterns-parity}.test.ts` | Created | Test hồi quy mới |
| `tests/core/deepseek-client.test.ts`, `tests/workspace/{health-cron,ops-realtime-recovery,p2-quality-hardening}.test.ts` | Modified | Test fallback, cổng health, SSE ẩn tab; cập nhật assertion RPC → TS ranking |
| `.ai/STATE.md`, `.ai/BACKLOG.md` | Modified | Vai trò, phân công, trạng thái task |

## 3. Verification & Evidence

- `npm test` → **PASS `44/44` file, `278/278` test** (trước phiên: 41/261; thêm 3 file, 17 test).
- `npm run typecheck` → **PASS** (0 lỗi).
- `npm run eval -- --mode=deterministic` → **5/5 Đạt, không đổi** (CRITICAL 14/14, FPR 1/20, p95 0,22 ms, injection 6/6, drafts 6/6, HIGH 5/48). Đã hoàn nguyên `EVAL_RESULTS.md`.
- `npm run build` → **PASS** (`✓ Compiled successfully`, đủ route).
- **Test hồi quy T-027 phải bắt được lỗi:** tạm khôi phục `src/lib/db/index.ts` bản HEAD thì `dev-route-isolation.test.ts` → **2/2 FAIL**; áp bản sửa → 2/2 PASS.
- **`next dev` thật (port 3100, in-memory)**, gọi lần lượt `analyze` → `guardian` → `report`: `POST /api/shield/guardian` **201** (trước 404), `POST /api/shield/report` **200** (trước 404). `/api/health` trả `mock-mode` + `warnings` chỉ có tên biến.
- `npx tsx tests/evals/smoke-deepseek.ts` khi chưa có env → thoát mã 1, thông báo rõ 3 biến thiếu. Đã xác nhận `tsx --env-file` nạp được file env.
- **Chưa kiểm chứng:**
  - Smoke DeepSeek với key thật.
  - `post-migration-checks.sql` trên Supabase thật (máy không có `psql`).
  - Deploy Vercel.
  - `package-submission.ps1 -VerifyBuild` (để dành cho `T-021`).

## 4. Key Findings, Decisions & Trade-offs

1. **`ADR-007`:** cả 3 khuyến nghị được Team Lead duyệt qua câu hỏi trực tiếp.
2. **KB parity thay cho RPC `search_scam_patterns_kb` (Codex P2 #13):**
   - Với 20 dòng, index không đem lại lợi ích; điều quan trọng là production phải khớp eval.
   - RPC vẫn nằm trong migration 002 (migration chỉ cộng thêm), chỉ là không còn được gọi.
   - Test parity chạy trên toàn bộ 82 câu eval + 3 câu thực tế: **0 khác biệt**.
3. **Fallback Vision nằm trong `deepseek-client.ts`**, không đụng `consumer-agent.ts` (thuộc phạm vi Codex), tránh xung đột song song.
4. **Không thao tác thay người dùng:** Claude không tạo tài khoản Supabase/Vercel, không nhập API key hay secret vào form/MCP, không push. `.env.local` do script sinh tại máy; giá trị không in ra.
5. **Lưu ý phụ:** dispatch 0948 ghi base `960fd5e`; `main` thực tế đang ở `79f59e6`, đã chứa chính dispatch. Agent tạo worktree từ `main` sẽ lấy đúng bản mới nhất.

## 5. Compliance & Risk Assessment

- **Thể lệ:**
  - Không thêm dependency hay dataset; README đã khai báo font OFL và ảnh mẫu tự sinh.
  - Không có secret trong diff (packager chỉ quét `sk-`/`sb_secret_`/JWT/AWS/GH/private key; file mới không chứa các mẫu này).
  - Repo vẫn PRIVATE.
- **Rủi ro:**
  - *Codex chưa có usage* → Antigravity nhận §2.2 sau §2.3 (đã ghi trong prompt).
  - *Agent chạy cloud không thấy `main` local* → cần Team Lead push.
  - *DeepSeek không có Vision* → đã có cờ và retry text-only; smoke test cho biết ngay.

## 6. Backlog & Timeline Status

- **DONE (trên nhánh, chờ review + merge):** `T-025`, `T-027`, `T-029`, `T-031`.
- **Code xong, chờ hạ tầng:**
  - `T-014A`: xác minh trên Vercel.
  - `T-015A`: chạy smoke với key thật.
- **`T-020`:** README xong; còn `-VerifyBuild` trước khi nộp.
- **Đang giao cho agent khác:**
  - Codex: `T-024`, `T-028`, `T-030` (backend).
  - Antigravity: `T-026`, `T-032`, `T-030` (UI).
- **Tiếp theo:** Team Lead dựng hạ tầng (27/11) → deploy `T-014` (28/11) → live eval holdout `T-015` (29/11) → `T-016` Feature Freeze (01/12).

---

## 7. Bổ sung — Kiểm tra live trên máy Team Lead (`27/11 ~10:45`)

- **`.env.local`:** đủ khoá. Kiểm tra cấu trúc không in giá trị: legacy JWT `anon`/`service_role` đúng role và cùng project ref; Legacy JWT Secret **khớp chữ ký** anon key; DeepSeek key dạng `sk-`.
  - Đã sửa 1 lỗi: `NEXT_PUBLIC_SUPABASE_URL` bị dán kèm đuôi `/rest/v1/`; đã cắt về URL gốc.
- **Supabase (22/22 OK)** qua `supabase-js`:
  - 9 bảng; seed 4 luật nền, 20 mẫu KB, API key sandbox; cột `sender_on_call`.
  - RPC `search_scam_patterns_kb` + `ops_decide_policy_tx` (`INVALID_ACTION` không gây thay đổi); seed eval `NULL`.
  - Khoá anon **không** đọc được `scam_alerts`/`api_keys_demo`/`guardian_requests`/`audit_logs`, đọc được 4 luật ACTIVE, **bị chặn** gọi RPC duyệt luật (`42501`).
- **`npm run smoke:deepseek` → thoát 0:**
  - [1/2] văn bản OK, `deepseek-flash`.
  - [2/2] **Vision OK** (đọc đúng màu), nên giữ `DEEPSEEK_VISION_ENABLED=true`.
  - Chi phí ước tính khoảng 5 VND.
- **End-to-end trên `next dev` + Supabase + DeepSeek thật: 17/17 OK.**
  - Health `ok`, `warnings: []`.
  - Shipper → CRITICAL 100 (luật nền).
  - Link phishing → DeepSeek thật, CRITICAL 95, khoảng 3 s, ~10,5 VND.
  - Guardian 201 + có JWT Realtime riêng; Report 200.
  - Ops passcode → VERIFIED; passcode sai → 401; alert hiện trong hàng đợi (`••••8821`).
  - 3-Agent → `DRAFT_BY_AI` (Forensics/Mule DONE, **Policy Drafter FALLBACK**).
  - Duyệt → ACTIVE (contained 1) → API v1 khớp luật ngay → thu hồi luật thử 200.
  - SSE Ops nhận `connected` từ Supabase Realtime.
- **Trình duyệt:**
  - Preset `fake-bill-8m5` → **CRITICAL 97** nhờ Vision (khoảng 4 s); banner Realtime hiện luật vừa duyệt.
  - Vẫn chỉ 1 bằng chứng EXIF, không có ô ELA (`T-026`).
  - Chi phí hiển thị "~23,666đ" dễ hiểu nhầm.
  - Thời gian từng tầng bị cộng dồn.
- **Dữ liệu thử đã ghi vào Supabase:** khoảng 3 alert, 1 yêu cầu Guardian, 1 hồ sơ điều tra, 1 luật (đã **REVOKED**), audit log và khoảng 8 lượt quota DeepSeek. Không ảnh hưởng demo; có thể giữ làm dữ liệu minh hoạ.
- **Việc mới giao:**
  - Codex: Policy Drafter fallback + thời gian từng tầng (`T-030`).
  - Antigravity: định dạng chi phí (`T-032`).
  - Chi tiết ở dispatch §6.

## 8. Bổ sung — Deploy production Vercel (`T-014`, `27/11 ~11:35`)

- **Qua Vercel MCP** (Team Lead duyệt quyền truy cập scope):
  - Tạo project `finshield-ai` (Next.js, region `sin1`, liên kết repo GitHub private).
  - Claude nạp 7 biến **không bí mật**. Team Lead tự dán **7 khoá bí mật** trên dashboard (Sensitive; Claude không nhập secret).
- **Deploy production:** `dpl_B54NnVCBagWtSrNws6isaEWCbpAY` từ `main @ 50cc3ed`, READY sau khoảng 65 s.
  - Domain production: **https://finshield-ai-phi.vercel.app**.
- **Truy cập ẩn danh (curl không đăng nhập):**
  - `finshield-ai-phi.vercel.app/` → 200; `/api/health` → 200 `{"status":"ok","dbMode":"supabase","warnings":[]}`.
  - URL theo scope (`*-duys-projects-*.vercel.app`) → 302 tới Vercel SSO: **không đổi cài đặt bảo vệ**, vì domain production chính đã public.
- **E2E trên production: 17/17 OK** (lần chạy đầu 16/17):
  - Lần đầu, bước API v1 dùng request "sạch". Luật do LLM soạn có điều kiện `typologies + accountHashes` ghép AND, nên không khớp. Đây là **đúng thiết kế**.
  - Chạy lại với request mẫu shipper (giống `/developers`) → `CRITICAL`, khớp luật vừa duyệt.
  - Ops 3-Agent: `DONE` cả 3 agent, khoảng 7,6 s, `deepseek-flash` không fallback.
  - DeepSeek consumer khoảng 4–6 s, ~20–25 VND/lần.
- **Dữ liệu thử trên DB production:** thêm khoảng 6 alert, 2 yêu cầu Guardian, 2 hồ sơ điều tra, 2 luật (đã **REVOKED**), audit log.
- **Còn lại:**
  - Kiểm tra Vercel Cron (`/api/health` 01:00 UTC) xuất hiện trong Settings → Cron Jobs.
  - Freeze-mode sau khi nộp (`T-023`): mỗi push lên `main` đều tự redeploy production.

## 9. Bổ sung — `T-034` + khởi động agent (`27/11 ~12:10`)

- **Nguyên nhân gốc của fallback:**
  - Probe trực tiếp cho thấy `deepseek-flash` trả `reasoning_tokens` 394–724, tính vào `max_tokens ≤ 900`. 2/3 lần gọi prompt Forensics bị cắt JSON ("Unterminated string").
- **Sửa** (`9c0e0f2`, `src/lib/ai/deepseek-client.ts`):
  - `completionTokenBudget` = phần hiển thị + 2.000 token suy luận (trần 4.096).
  - `finish_reason=length` → `ModelOutputTruncatedError` + log.
  - Test 7/7; toàn bộ 44/44 file, 280/280 test; build xanh.
  - API thật: **6/6 OK**, tối đa 4,5 s, 12–21 VND/lần.
- **Production** `dpl_HXyJk5yrzuw3rsjbgSDowbPUco7C` (READY, gắn `finshield-ai-phi.vercel.app`):
  - Health `ok`, `warnings: []`.
  - Điều tra 3-Agent trên UI (phiên Team Lead): **Forensics DONE 2,9 s · Mule DONE 2,0 s · Policy Drafter DONE 3,4 s (BLOCK)**, tổng 8,3 s (trước 16,9 s với 2 fallback). Không còn thông báo dự phòng.
  - Còn "\*\*\*0000 VNĐ" (Codex) và chi phí "45.2574đ" (Antigravity).
- **Khởi động agent qua CLI (theo yêu cầu Team Lead):**
  - Codex: `codex exec --approve-for-me -C .worktrees/codex --add-dir <root>/.git` (model mặc định `gpt-6.2-sol` xhigh). Lần đầu lỗi do dùng chung `-s` với `--approve-for-me`; đã chạy lại.
  - Antigravity: `agy -p … --model gemini-4-neon-xhigh --mode auto --add-dir <root>/.git`. CLI báo không có terminal sandbox nên chạy default mode.
  - Prompt, log và kết quả cuối nằm ở `.worktrees/` (gitignored).

## 10. Bổ sung — Hợp nhất agent, eval live & deploy (`27/11 ~12:35`)

- **Antigravity** (`agy`, `gemini-4-neon-xhigh`): 4 commit, đúng phạm vi.
  - Claude review chéo: ELA ảnh bill **75/100** + `img-ela-anomaly` + bbox; nhánh 287/287 test, tsc, build.
  - Merge `e4d4afb`.
- **Codex** (`codex exec`, `gpt-6.2-sol`): 4 commit (`T-024`, `T-028`, `T-030` backend, Ops fixes), đúng phạm vi.
  - Xung đột `BACKLOG.md` do Claude gộp tay.
  - Merge `b610de1`.
  - README §7 khai báo thêm 10 ảnh `data/eval-receipts/*`.
- **`main` sau merge:** 46/46 suites, **308/308 tests**, tsc, build.
- **Live eval holdout (43 ca, `deepseek-flash`, ADR-007):**
  - CRITICAL 6/6 · FPR 0/17 · **HIGH 14/20 (70%)** · injection 4/4 (không APK 2/2) · Ops drafts 6/6 · ~11 VND/ca.
  - Ghi `eval_runs` Supabase + `docs/research/EVAL_RESULTS.md`.
- **Production `dpl_9c6KUrfMzmu5YDL9hsGwWBfUUvLg` @ `e10813c` (READY):**
  - Health `ok`/`warnings: []`.
  - Tin nhắn xin OTP → CRITICAL 95, `deepseek-flash`, không fallback, 2,5 s, có **"AI giải thích"**.
  - Preset bill → 98/100, **ô khoanh "#1 ELA 8×8" trên số tiền**, khối AI giải thích Vision, CTA "Không hoàn tiền…", không tự bật Cooling-Off.
  - `/ops` KPI: **Recall 100% · FPR 0,0% · p95 L1 45 ms · ~11đ/ca** (nguồn `shield-live-holdout`).
- **Còn lại:**
  - `T-016` smoke Feature Freeze 01/12.
  - Dọn dữ liệu thử trước khi nộp (`T-021`).
  - Kiểm tra Vercel Cron.
  - `T-033` (P2).
  - Deliverables `T-017`..`T-019`.
  - Gỡ worktree agent sau khi không cần.

