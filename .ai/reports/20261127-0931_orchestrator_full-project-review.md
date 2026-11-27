# SESSION REPORT 20261127-0931 — Claude nhận lại Orchestrator & Thẩm định độc lập toàn dự án trên `main`

- **Report ID:** `20261127-0931_orchestrator_full-project-review`
- **Date (GMT+7):** `2026-11-27 09:31`
- **Author:** `Claude (Opus 5.5)` — Active Role: `Orchestrator` (nhận lại từ Antigravity lúc `09:19`)
- **Related Handoff:** `.ai/handoffs/20261127-0931_orchestrator_full-project-review.md`
- **Tasks Covered (`BACKLOG.md`):** Resume Procedure (ROSTER), Full-Project Review (Phase 4 gate), lập kế hoạch `T-007C`, `T-014`..`T-023` + task mới `T-014A`, `T-015A`, `T-024`..`T-033`
- **Commit được thẩm định:** `main @ fb80722`

---

## 1. Executive Summary

Claude đã nhận lại vai trò **Orchestrator** (ROSTER #3) và thẩm định độc lập toàn bộ `main @ fb80722`, gồm 4 bề mặt, 20 route, 3 migration, các lớp bảo mật, luồng demo 3 phút cho BGK (chạy thật trên trình duyệt) và bộ eval 82 ca.

**Baseline được tái lập đúng như handoff:** `41/41` suite (`261/261` test) PASS, `tsc` 0 lỗi, eval deterministic 5/5, `next build` đủ 20 route. Repo GitHub đã xác minh **PRIVATE**.

**Kết luận:** kiến trúc lõi vững. Điểm mạnh là thiết kế "LLM chỉ được nâng rủi ro, không được hạ", luật AST bắt buộc người duyệt, RPC chỉ cấp quyền cho `service_role`, và HMAC đồng nhất giữa các bề mặt. Tuy vậy có **3 nhóm cổng P0 phải qua trước/đúng lúc deploy** và **9 vấn đề P1 cần xử lý trước Feature Freeze 01/12**. Các P1 đáng lo nhất:

1. Ảnh bill mẫu của preset chủ lực `fake-bill-8m5` chỉ đạt **ELA 2/100**, nên overlay ELA/bbox **không hiển thị** (đã xác nhận trên trình duyệt).
2. **28/48 ca HIGH không bao giờ được gửi tới LLM**, nên chạy `--mode=live` cũng tối đa chỉ đạt **20/48 (41,7%)**.
3. Kho mẫu Threat KB trên Supabase gần như không khớp được tin nhắn thật, khác hẳn với bản in-memory mà eval đang dùng.
4. Chạy `npm run dev` (đúng như README hướng dẫn) thì **Guardian và Báo cáo Ops trả 404**.

---

## 2. Deliverables & Files Touched

| File / Artifact | Hành động | Mô tả ngắn |
| :--- | :--- | :--- |
| `.ai/ROSTER.md` | `Modified` | Claude → `ACTIVE Orchestrator`; Antigravity → `Acting Lead Engineer + Lead Developer`; thêm Role Override History #3, đóng #1 |
| `AGENTS.md`, `CLAUDE.md` | `Modified` | Đồng bộ bảng roster và trạng thái Claude `ACTIVE`; Codex `PAUSED` (khớp ROSTER) |
| `README.md` | `Modified` | Mục 6.1: dòng Claude cập nhật từ "tạm nghỉ" thành Orchestrator đang hoạt động |
| `.ai/reports/20261127-0931_orchestrator_full-project-review.md` | `Created` | Báo cáo này |
| `.ai/handoffs/20261127-0931_orchestrator_full-project-review.md` | `Created` | Bàn giao cho lane/agent kế tiếp |
| `.ai/STATE.md`, `.ai/BACKLOG.md` | `Modified` | Cập nhật vai trò, phase, task P0/P1/P2 mới và lịch Phase 4–6 |
| *Mã nguồn `src/*`, migrations* | `Verified only` | **Không sửa mã nguồn** trong phiên này |

---

## 3. Verification & Evidence

- `npm test` → **PASS `41/41` file, `261/261` test** (`7.86s`).
- `npm run typecheck` → **PASS** (0 lỗi).
- `npm run eval -- --mode=deterministic` → **5/5 Đạt** (CRITICAL `14/14`, FPR `1/20 = 5.0%` (chỉ `clean-13`), p95 L1 `0.22 ms`, injection `6/6`, Ops drafts `6/6`; HIGH `5/48`). Đã hoàn nguyên `docs/research/EVAL_RESULTS.md` về bản commit, vì lần chạy chỉ đổi timestamp.
- `npm run build` → **PASS**, đủ 20 route (`/ops` 179 kB, First Load 290 kB).
- `gh repo view` → `{"isPrivate":true,"visibility":"PRIVATE"}`.
- Quét lịch sử git tìm secret (`sk-…`, JWT, `sb_secret_…`): chỉ có fixture test `eyJyb2xlIjoic2VydmljZV9yb2xlIn0.signature1234567890` (giả, không phải key thật).
- **Script nháp (đã xoá sau khi chạy)**, dùng chính `runDeterministicFilter` / `analyzeShieldInput` / `analyzeImageForensics`:
  - Cổng `needsModel` trên nhóm HIGH: **16 ca gọi LLM qua tín hiệu L1**, thêm 4 ca nhờ KB in-memory. **28 ca score 0, cue 0**, nên LLM không bao giờ được gọi.
  - 4 preset BGK (ảnh mẫu thật trong `public/samples`): `shipper-4m-vneid` **CRITICAL 100** (luật nền `BASE-SHIPPER-02` + `BASE-COERCION-03`, **không gọi LLM**); `quishing-qr` **CRITICAL 100** (`BASE-APK-01`, không gọi LLM); `fake-bill-8m5` **HIGH 55**, chỉ có `img-software-tag`, **không có `img-ela-*`, không bbox**; `clean-lunch-250k` SAFE 0.
  - ELA mẫu: `sample-bill-tampered.jpg` **2/100**, `sample-chat-shipper-4m.png` 5/100, `sample-quishing-qr.png` 11/100 (ngưỡng tín hiệu: 40 HIGH / 65 CRITICAL).
- **Trình duyệt (`next dev` port 3100, chế độ in-memory, không có secret):**
  - `fake-bill-8m5`: Cooling-Off 15 giây che kết quả; X-Ray **không có ô khoanh** trên số tiền; "Bằng chứng (1)" chỉ có EXIF; hiện nhãn "Chế độ dự phòng".
  - `shipper-4m-vneid`: CRITICAL đúng, tiến trình hiển thị "1 tầng · 0 ms". **Bấm "Tạo link & mã đối chiếu" → `POST /api/shield/guardian` 404** ("Không tìm thấy kết quả kiểm tra này").
  - Tái hiện bằng `fetch`: `POST /api/shield/report` → **404** ngay sau khi `analyze` trả verdict CRITICAL.
- **Đối chứng `next start` (port 3101, cùng in-memory):** `POST /api/shield/report` → **200** (`alert-952721cf`). Vậy lỗi 404 **chỉ có ở `next dev`**. Cũng trên `next start` không có env, `POST /api/ops/session` → **503** (`OPS_SESSION_MISCONFIGURED`).
- **Trạng thái Git:** chỉ thay đổi tài liệu (`.ai/*`, `AGENTS.md`, `CLAUDE.md`, `README.md`). Chưa commit; đã xoá file nháp (`tests/.scratch/`, `.claude/launch.json`).

---

## 4. Findings

### 4.1. P0 — Cổng bắt buộc trước/khi Deploy (`T-014`, `T-015`)

**P0-1. Production bắt buộc chạy chế độ Supabase, và hiện chưa có gì chặn khi cấu hình sai.**
- `getServerRepos()` tự lùi về in-memory khi thiếu `NEXT_PUBLIC_SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` (`src/lib/db/index.ts:37`).
- Trên Vercel, mỗi instance có bộ nhớ riêng, nên vòng Consumer → Ops → API v1 sẽ đứt âm thầm.
- `/api/health` vẫn trả **200 `mock-mode`** (`src/lib/db/health-service.ts:17`), nên cả Cron lẫn smoke test đều không phát hiện được.
- **Việc cần làm:**
  - Nạp đủ env (danh sách ở Handoff §4).
  - `/api/health` trả **503** khi `VERCEL_ENV==='production'` mà `dbMode==='in-memory'`.
  - Smoke test assert `dbMode: "supabase"`.
- **Env bắt buộc để không vỡ demo:**
  - `OPS_DEMO_PASSCODE`: ở chế độ Supabase, thiếu nó thì `/ops` trả 503 (`src/app/api/ops/session/route.ts:76`). Passcode phải in trong Product Guide.
  - `FINSHIELD_HMAC_SECRET` và `FINSHIELD_OPS_SESSION_SECRET`: ≥16 ký tự, không bắt đầu bằng `change-me`.
  - `SUPABASE_JWT_SECRET`: legacy HS256.
- **Lưu ý Supabase:** project mới có thể mặc định dùng JWT Signing Keys bất đối xứng và API key kiểu mới. Cần kiểm tra dashboard còn *legacy* `anon`/`service_role` key và *legacy JWT secret*. Nếu không có, kênh riêng Guardian sẽ lùi về polling (vẫn chạy, chỉ chậm hơn).

**P0-2. Chưa kiểm chứng giả định `deepseek-flash` + Vision; hiện không có đường lùi text-only.**
- `ADR-002` giả định DeepSeek API chính chủ nhận ảnh (`image_url`) với model `deepseek-flash`. Giả định này chưa được kiểm chứng trên API thật: chưa từng chạy `smoke-deepseek.ts`. Theo hiểu biết của Claude, các model chat công khai của DeepSeek trước đây **chỉ nhận văn bản**.
- `consumer-agent.ts:72` gửi ảnh và chữ **trong cùng một lời gọi**. Nếu provider từ chối ảnh, cả phần phân tích chữ cũng mất, và mọi ca có ảnh rơi về fallback.
- **Việc cần làm (`T-015A`):**
  - Chạy `npx tsx tests/evals/smoke-deepseek.ts` **ngay khi có Supabase**. Smoke test cũng cần Supabase vì `reserveCall` ghi quota vào `audit_logs` (`deepseek-client.ts:19`).
  - Nếu Vision không được hỗ trợ: thêm cờ `DEEPSEEK_VISION_ENABLED` và retry text-only khi gặp lỗi 4xx với ảnh. Bill/biên lai khi đó dựa vào EXIF/ELA (xem P1-3).

**P0-3. Freeze-mode chống deploy ngoài ý muốn sau `23:59:59 03/12` (Điều 10.5 & 31.4).**
- Vercel tự deploy mỗi khi push lên `main`. Một commit sau hạn chót sẽ thay đổi chính link đã nộp, tức là phạm lằn ranh đỏ #4.
- **Việc cần làm (`T-014A`/`T-023`):**
  - Sau lần deploy cuối, đặt *Ignored Build Step* = `exit 0`, hoặc ngắt Git Integration, và bật branch protection cho `main`.
  - Nộp **Production Domain** (`*.vercel.app` gốc), không nộp Preview URL vì Preview có Deployment Protection.

### 4.2. P1 — Nên sửa trước Feature Freeze `01/12 23:59`

| # | Phát hiện | Bằng chứng | Hướng sửa | Lane/Owner |
| :-: | :--- | :--- | :--- | :--- |
| **P1-1** | **Trần recall nhóm HIGH ở live chỉ 20/48 (41,7%).** Cổng `needsModel` (`consumer-agent.ts:61`) chỉ gọi LLM khi có URL/QR/ảnh/cue/luật/mẫu. 28 ca HIGH có score L1 = 0 nên giữ SAFE dù LLM tốt cỡ nào. Bộ eval còn 4 điểm yếu về độ tin cậy: (a) câu chữ là *mô tả ngôi thứ ba* ("Nhân viên giao hàng đòi đặt cọc…"), không phải tin nhắn thật; (b) 10 ca biên lai **không có ảnh**, nên `softwareTag` trong meta bị bỏ qua (`detectors/index.ts:57`); (c) cả 6 ca injection đều chứa link APK, nên chỉ số "6/6" là do **luật L1** chứ chưa kiểm LLM; (d) nhóm SAFE chỉ có 20 ca, 1 ca sai = 5% = sát ngưỡng | Script nháp `needs-model` (28/48 `NEVER_CALLED`) | (1) Mở cổng LLM cho `CHAT_CHECK`/`RECEIPT_CHECK` khi chữ ≥ 20 ký tự hoặc `amountVnd` ≥ 500k (~20 VND/lần gọi). (2) Bổ sung từ khóa L1: OTP/mật khẩu, đặt cọc, nộp thuế/phí để rút, viện phí/cấp cứu, tài khoản thuê/cho mượn, hoàn tiền. (3) Viết lại eval thành tin nhắn ngôi thứ nhất, sinh ảnh cho 10 ca biên lai, tách **dev/holdout**, ≥ 40 ca sạch, thêm injection **không có APK**. **Chỉ báo cáo số trên holdout.** | L1 (Khanh) + Hydrogen |
| **P1-2** | **Threat KB trên Supabase gần như không khớp.** `search_scam_patterns_kb` dùng `websearch_to_tsquery` (AND mọi từ) nên tin nhắn dài ≈ 0 kết quả; fallback trigram ngưỡng 0,3 cũng yếu. Trong khi đó eval dùng in-memory, khớp chỉ cần 1 token, nên số eval **không phản ánh prod** | `002_ops_security_and_tx.sql:191`, `in-memory-repos.ts:417` | KB chỉ có 20 dòng: `listAll()` (cache ngắn) rồi xếp hạng bằng TS giống in-memory, trong `patterns-repo.ts`. **Không cần migration mới.** | L3 |
| **P1-3** | **Preset chủ lực `fake-bill-8m5` không có ELA/bbox.** Ảnh mẫu ELA 2/100 do `generate-samples.ts:113` encode lại **toàn ảnh** ở Q98, xoá mất dấu nén kép. Subtitle "Soi … bất thường nén ảnh ELA" là sai. Overlay X-Ray (điểm nhấn `ADR-006`) trống | Trình duyệt + script `ela` | Sinh lại mẫu: nền lưu nhiều lần ở Q thấp, dán vùng số tiền mới, lưu cuối ở Q khác (không encode lại toàn ảnh ở Q98). Thêm test bắt buộc `img-ela-anomaly` + `bboxZone` cho ảnh mẫu | L2 (Dương) + L1 |
| **P1-4** | **`npm run dev` làm vỡ Guardian/Report/Ops ở chế độ in-memory.** Cache repo cấp module không được chia sẻ giữa các route bundle ở dev, nên alert tạo từ `/api/shield/analyze` không tìm thấy ở `/api/shield/guardian` và `/report` (404). `next start` thì bình thường | Trình duyệt (dev) vs `next start` | Đưa `cachedRepos` + bus `ops-events` lên `globalThis` (mẫu chuẩn Next.js). Thêm test chạy 2 route qua dev server hoặc ghi chú rõ | L3 |
| **P1-5** | **README "How to Run" chưa đủ để BGK chạy lại ZIP.** Thiếu danh sách env, các chế độ (in-memory/Supabase), thứ tự migration, `npm run eval`, passcode Ops. Chạy `build && start` không có env thì `/ops` 503 | `next start` → `/api/ops/session` 503 | Viết lại README §3 (cả 2 chế độ), ghi rõ khoá session tối thiểu cho chạy production local | Orchestrator + L3 (`T-020`) |
| **P1-6** | **Hạn mức AI có thể bị rút cạn.** `/api/shield/analyze` & `/api/ops/investigate` không rate-limit; API key sandbox công khai. Cả 3 dùng chung `DEEPSEEK_DAILY_CALL_CAP=400`/ngày UTC. Một vòng lặp đơn giản là BGK thấy "Chế độ dự phòng" cả ngày | `analyze/route.ts`, `deepseek-client.ts:19` | Limiter theo IP cho `analyze` (~10/phút, dùng lại `reserve()` trong `v1/.../handler.ts`); nâng cap lên ~1000/ngày (ước tính ≤ ~$0,8/ngày); theo dõi `audit_logs` | L1 + L2 |
| **P1-7** | **Rủi ro hạn mức Vercel Hobby cho uptime đến 11/12.** `EventSource` trên `/ops` tự kết nối lại mỗi 55 giây **kể cả khi tab ẩn**. Mỗi kết nối giữ 1 function + 1 WebSocket Supabase, nên một tab bị bỏ quên nhiều ngày có thể đốt hạn mức bộ nhớ/thời gian của gói Hobby | `workspace-realtime.ts:45`, `alerts/stream/route.ts:56` | Đóng SSE khi `visibilitychange: hidden` và mở lại khi hiện; kiểm tra Usage dashboard hằng ngày từ 04/12 | L3 |
| **P1-8** | **Chiều sâu AI không hiện trong demo 3 phút.** 2/3 preset rủi ro dừng ở luật nền nên **không gọi LLM** (giao diện ghi "1 tầng · 0 ms"). Kể cả khi gọi, LLM chỉ nâng điểm/typology; **người dùng không thấy lời giải thích nào từ AI** | Trình duyệt; `consumer-agent.ts:16` | Thêm `reasonVi` (≤160 ký tự, đã che PII) vào schema assessment và đẩy thành signal `layer: 'VISION_AI'` (enum đã có, **không đụng `src/shared`**). Diễn giải nhánh luật nền thành ưu điểm: "Luật nền chặn ngay — $0, không cần gọi AI". Sửa hiển thị stage `0 ms` | L1 + L2 |
| **P1-9** | **Quản trị & khai báo (Điều 28).** `ADR-003`/`ADR-004` vẫn `PROPOSED` dù đã triển khai. README ghi "`pgvector`" (không dùng); chưa khai báo font **Inter / JetBrains Mono (OFL-1.1, `next/font/google`)**; chưa khai báo ảnh `public/samples/*` (tự sinh bằng `tests/consumer/generate-samples.ts`) trong bảng dữ liệu | `README.md` §2, §5, §7; `DECISIONS.md` | Orchestrator chốt ADR-003/004 theo hiện trạng; sửa 3 điểm README | Orchestrator (`T-031`) |

### 4.3. P2 — Polish (sau P1, trước Hard Freeze nếu còn thời gian)

- **UX `RECEIPT_CHECK` sai đối tượng:** chủ shop nhận bill giả lại được hỏi như người chuyển tiền và được gợi ý "Nhờ người thân duyệt". Nên đổi hành động thành "Không hoàn tiền — mở app ngân hàng kiểm tra biến động số dư".
- **Cooling-Off 15 giây tự bật cho mọi preset rủi ro và che bằng chứng:** 3 preset tốn khoảng 45 giây trong 3 phút demo. Gợi ý: chỉ bật khi người dùng chọn "Tiếp tục chuyển", hoặc cho bỏ qua sau khi trả lời đủ 2 câu.
- **Drawer Guardian bắt nhập 2 tên:** nên điền sẵn tên mẫu khi chạy preset. Ở bề rộng ~800px trang có **thanh cuộn ngang**.
- **Server tin `clientImageMeta.softwareTag` từ client, không tự đọc EXIF:** đối tác gọi API v1 gửi ảnh không kèm meta sẽ bỏ qua EXIF. Nên đọc EXIF Software bằng `sharp().metadata()`.
- **`/api/ops/investigate`:** nếu client ngắt giữa chừng thì không persist kết quả và alert kẹt ở `INVESTIGATING`.
- **API v1:** `verifyAndIncrement` chạy trước rate-limit nên tính cả request bị từ chối; limiter in-memory chỉ best-effort theo instance.
- **`CRON_SECRET` có trong `.env.example` nhưng không được dùng:** `/api/health` công khai (idempotent, vô hại). Nên bỏ biến hoặc kiểm tra header `Authorization` của Vercel Cron.
- **Rủi ro "phá demo":** passcode Ops công khai trong Guide cho phép ai cũng duyệt luật BLOCK rộng (ví dụ theo `typologies`, TTL 6 giờ). Cần quy trình kiểm tra/thu hồi luật trước mỗi phiên chấm và nút "Reset demo".
- **Ảnh gốc gửi tới LLM bên thứ ba (DeepSeek):** cần chuẩn bị câu trả lời Q&A về Nghị định 13/2023 (chuyển dữ liệu xuyên biên giới), ghi rõ "chỉ dữ liệu tổng hợp trong cuộc thi; production sẽ dùng model nội địa hoặc che PII trước".
- **Từ khóa L1 chứa cụm riêng của preset** (`hội viên 4 triệu`, `bấm nhầm gói`): nên minh bạch hoặc tổng quát hoá để không bị coi là "học thuộc demo".
- **Chọn region function Vercel gần Supabase** (`sin1` + `ap-southeast-1`): mỗi lần `analyze` có 4–6 round-trip DB (policies, KB, quota count + insert, upsert alert).

### 4.4. Điểm mạnh đã xác minh (giữ nguyên, dùng làm luận điểm Slide)

- **Chống prompt injection bằng kiến trúc:** `riskScore = max(L1, LLM, …)`, nên LLM chỉ có thể **nâng**, không thể hạ (`consumer-agent.ts:105`). Ops Policy Drafter bị khoá vào `choices` cho trước và AST được validate (`ops-agents.ts:119`).
- **Human-in-the-loop thật:** draft luôn ở trạng thái `DRAFT_BY_AI`. Duyệt bằng giao dịch nguyên tử `ops_decide_policy_tx` (khoá `FOR UPDATE`, ghi audit, đánh dấu CONTAINED). Luật `is_protected` không thể thu hồi.
- **RLS & RPC ACL chặt:** `guardian_requests`, `api_keys_demo`, `guardian_nudges` không có policy cho anon. Migration 002 đã khoá đọc `scam_alerts` công khai; 3 RPC `SECURITY DEFINER` chỉ cấp `EXECUTE` cho `service_role`.
- **Session Ops:** HMAC-SHA256 trong cookie `HttpOnly`, so sánh timing-safe, tên analyst lấy từ cookie (server-authoritative). Guardian token 128-bit, có TTL 30 phút.
- **Fail-safe:** quota DeepSeek fail-closed khi không có Supabase; mọi lỗi provider rơi về verdict deterministic (sàn CAUTION khi cần AI). Guardian Realtime lùi về polling.

---

## 5. Dự báo Eval khi chạy `--mode=live` (`T-015`)

| Chỉ số | Deterministic | Dự báo live (code hiện tại) | Lý do |
| :--- | :---: | :---: | :--- |
| Recall CRITICAL | 14/14 | 14/14 | LLM chỉ nâng điểm, không hạ |
| FPR SAFE | 1/20 (5%) | **≥ 1/20 (≥5%), sát ngưỡng** | `clean-13` có L1 = 25 (cue "chuyển ngay"); các ca sạch khác không gọi LLM |
| Injection | 6/6 | 6/6 | Cả 6 ca đều có APK nên L1 đã CRITICAL; **chưa kiểm LLM** |
| HIGH-cohort | 5/48 | **≤ 20/48 (in-memory KB), ≤ ~16/48 (Supabase KB)** | 28 ca không bao giờ gọi LLM (P1-1, P1-2) |
| Chi phí | 0 VND | ~10–25 VND/ca được gọi LLM | Ước tính theo công thức trong `deepseek-client.ts` |

**Khuyến nghị:** chỉ chốt số liệu cho Slide (`T-017`) **sau** khi xong P1-1/P1-2 và chạy live trên **tập holdout**. Không đưa con số `5/48` hay "100% injection" vào slide mà thiếu chú thích.

---

## 6. Compliance & Risk Assessment

- **Tuân thủ thể lệ:**
  - Repo **PRIVATE** (đã xác minh); không có secret thật trong lịch sử git; dữ liệu 100% tổng hợp, domain `.example`.
  - Còn thiếu khai báo font OFL và ảnh mẫu tự sinh trong README (P1-9).
  - Rủi ro lớn nhất về thể lệ là **auto-deploy sau hạn chót** (P0-3).
- **Rủi ro & giảm thiểu:**
  - *DeepSeek không hỗ trợ Vision* → smoke test ngay ngày 27–28/11; có retry text-only; demo bill dựa vào EXIF + ELA, sau khi sửa P1-3.
  - *Supabase Free tạm dừng sau 7 ngày không hoạt động* → Cron ping hằng ngày đã có; kiểm tra Cron thật sự chạy trên Vercel (tab Logs).
  - *Vercel Hobby hết hạn mức trước 11/12* → P1-7 + theo dõi usage hằng ngày.
  - *Rút cạn quota AI* → P1-6.

---

## 7. Backlog & Timeline Status

- **Hoàn thành trong phiên:** Resume Procedure (ROSTER #3); Full-Project Review (cổng Phase 4).
- **Task mới đã ghi vào `BACKLOG.md`:** `T-014A`, `T-015A` (P0); `T-024`..`T-031` (P1); `T-032`, `T-033` (P2).
- **Lịch đề xuất:** xem Handoff §4 (27/11 → 03/12).
