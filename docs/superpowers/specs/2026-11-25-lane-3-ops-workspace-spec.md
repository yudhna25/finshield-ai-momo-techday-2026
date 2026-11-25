# LANE 3 SPECIFICATION — Agentic Ops Workspace, Developer API Portal, Infra & Deliverables (Team Lead / yudhna25)

> **Owner:** **Team Lead / `yudhna25` (M3)** | **AI Pair:** `Antigravity (Acting Orchestrator + Lead Dev)` + `Codex / Hydrogen`  
> **Master Spec tham chiếu:** [`2026-11-25-finshield-ai-master-design.md`](./2026-11-25-finshield-ai-master-design.md)  
> **Git Branch:** `feat/workspace-*` | **Lane Board:** `.ai/lanes/lane-3-workspace.md`

---

## 1. Mục tiêu & Sứ mệnh của Lane 3

Lane 3 đảm nhận 3 vai trò chiến lược quyết định chiều sâu kỹ thuật, khả năng vận hành thật đến `11/12/2026`, và điểm Chung kết:
1. **Trung tâm Điều tra & Phòng vệ Agentic (`/ops` — Hướng B / Future Workspace):** Biến các báo cáo ẩn danh thật từ người dùng (`/`) và dữ liệu lô giao dịch/cảnh báo CSV/JSON thành **hồ sơ điều tra đa-Agent**, trực quan hóa **Đồ thị Tài khoản Mule**, và đặt **cổng duyệt luật Human-in-the-Loop** phát ngược Realtime về toàn hệ thống.
2. **Cổng Lập trình viên & API Sandbox (`/developers` — Phương án B):** Trưng bày & cho BGK gọi thử trực tiếp **`POST /api/v1/shield/check`** (cấp sẵn Sandbox API Key, live JSON response, `curl`/JS/Python snippet, và thống kê lượt gọi thật) để khẳng định tiềm năng mở rộng sang hệ sinh thái MoMo/ngân hàng/shop online.
3. **Hạ tầng Sống còn & 4 Thành phần Nộp bài:** Quản lý **Supabase** (8 bảng + Realtime + Full-Text index), **Vercel Production Deploy** + **Daily Cron `/api/health`** chống ngủ DB, **Slide Chung kết `<= 10` trang PDF** (cố định sau `03/12`!), **Video Demo `<= 3` phút MP4**, và script đóng gói `.zip` sạch.

---

## 2. Phạm vi Thư mục Độc quyền (Chỉ Lane 3 chỉnh sửa)

```text
src/lib/db/
├── supabase-server.ts               # Server-side Supabase client (service role cho API routes)
├── supabase-browser.ts              # Client-side Supabase anon client cho Realtime subscriptions
├── alerts-repo.ts                   # Truy vấn/ghi `scam_alerts` + import lô CSV/JSON thật
├── policies-repo.ts                 # Đọc/tạo draft/duyệt/thu hồi `policy_rules` + ghi `audit_logs`
├── patterns-repo.ts                 # Truy vấn `scam_patterns_kb` (Postgres FTS + pg_trgm — $0 embedding-free)
├── guardian-repo.ts                 # CRUD `guardian_requests` (single-use + TTL 30p + phát Realtime Broadcast `guardian:${token}`)
├── investigations-repo.ts           # Lưu & đọc hồ sơ điều tra `investigation_cases`
├── eval-runs-repo.ts                # Ghi & đọc kết quả benchmark định lượng `eval_runs` cho Header Metrics của `/ops`
└── api-keys-repo.ts                 # Kiểm tra & đếm lượt dùng `api_keys_demo` cho API v1 của Lane 1
src/app/(ops)/ops/
└── page.tsx                         # Agentic Fraud & SecOps Investigation Workspace (Precision Obsidian Dark UI)
src/components/ops/
├── AlertQueuePanel.tsx              # Danh sách cảnh báo Realtime đổ từ `/` + nút Import CSV/JSON thật + bộ lọc mức rủi ro
├── BatchUploadModal.tsx             # Cho phép chuyên viên/BGK tải lên file CSV/JSON giao dịch/cảnh báo thật để xử lý
├── AgentTraceStream.tsx             # Dòng telemetry trực tiếp 3 AI Agents (Forensics -> Mule Graph -> Policy Drafter)
├── EntityMuleGraph.tsx              # Đồ thị thực thể tương tác (Nạn nhân ẩn danh -> TK Mule -> Domain Phishing -> Thiết bị)
├── PolicyApprovalPanel.tsx          # Xem trước PolicyRuleAST + tác động ước tính + nút "Approve & Broadcast" 1 chạm
├── ActivePoliciesDrawer.tsx         # Quản lý danh sách luật đang ACTIVE (bật/thu hồi tức thì) & xem kết quả Eval
└── IncidentStressControls.tsx       # Nút "Chạy thử sự cố mô phỏng" gọn phụ (ATO, Mule Ring, Phishing Wave) để kiểm thử tải
src/app/(developers)/developers/
└── page.tsx                         # Cổng tài liệu & Live Playground cho `POST /api/v1/shield/check`
src/components/developers/
├── ApiKeyCard.tsx                   # Hiển thị Sandbox API Key dùng thử + quota còn lại + số lượt gọi thật
├── LiveApiPlayground.tsx            # Chỉnh JSON payload & bấm "Gửi Request Thật" xem response + headers latency
└── CodeSnippetsTabs.tsx             # Mẫu tích hợp copy 1 chạm (cURL, TypeScript/Fetch, Python)
src/app/api/ops/
├── alerts/route.ts                  # GET danh sách cảnh báo & POST import lô CSV/JSON thật
├── investigate/route.ts             # POST streaming gọi `runOpsInvestigation` của Lane 1, lưu `investigation_cases` & draft policy
├── policies/route.ts                # GET danh sách luật & POST duyệt/thu hồi (`APPROVE` / `REVOKE`) kích hoạt Realtime
└── stress-test/route.ts             # POST bơm sự cố giả lập có gắn nhãn `[SIMULATED_DRILL]` vào hàng đợi kiểm thử
src/app/api/health/route.ts          # GET ping Supabase + kiểm tra sẵn sàng hệ thống (dùng cho Vercel Daily Cron)
deliverables/pitch-deck/             # Slide PDF <= 10 trang (cố định cho Chung kết 11/12!)
deliverables/demo-video/             # Kịch bản & Video Demo MP4 <= 3 phút
scripts/
└── package-submission.ps1           # Script đóng gói `.zip` sạch loại bỏ `.git`, `.env`, `node_modules` & test giải nén
```

---

## 3. Đặc tả Chi tiết Từng Bề mặt & Hạ tầng

### 3.1. Trung tâm Điều tra Agentic `/ops` (*Precision Obsidian Dark UI*)
- **Truy cập nhanh cho BGK:** Khi mở `/ops`, nếu chưa có phiên chuyên viên, hiện thanh chào gọn có nút 1 chạm **"Vào chế độ Chuyên viên An ninh (Demo Analyst)"** (lưu tên chuyên viên giả lập `Analyst #01` vào session để ghi rõ vào `approved_by_human` trong `audit_logs` — minh bạch 100% tính trách nhiệm con người!).
- **Bố cục 3 cột cân đối (Desktop) / Tab gọn (Tablet):**
  1. **Cột Trái — Live Alert Inbox (`AlertQueuePanel`):**
     - Lắng nghe Supabase Realtime bảng `scam_alerts`: ngay khi người dùng ở `/` bấm báo cáo (hoặc hệ thống tự gửi tín hiệu rủi ro cao đã che PII), cảnh báo mới **nhấp nháy xuất hiện tức thì ở đầu danh sách** với điểm rủi ro, loại thủ đoạn và tài khoản đã che.
     - Nút **`+ Tải lô CSV/JSON thật`** (`BatchUploadModal` **`[Engineering Call]`**): giới hạn tối đa **`100` dòng/lượt**, có nút **tải file CSV mẫu** chuẩn cột (`text, amount_vnd, recipient_account, bank_code, url, device_id, account_age_days` + tự nhận alias tiếng Việt phổ biến); server chỉ chạy **tầng lọc xác định Layer 1 + `redactPii` + `evaluator.ts` của Lane 1 (`\$0`, `< 1s`)** thay vì gọi DeepSeek cho từng dòng, rồi nhóm ngay các cảnh báo rủi ro vào hàng đợi & đồ thị Mule!
     - Có nút phụ gọn ở góc cuối: *"Diễn tập sự cố (Drill)"* để bắn nhanh 1 chùm 4 cảnh báo *Money Mule Ring* khi muốn kiểm tra tải đồ thị.
  2. **Cột Giữa — 3-Agent Investigation Trace & Entity Graph (`AgentTraceStream` + `EntityMuleGraph`):**
     - Nút chính **`Điều tra bằng 3 AI Agents`** -> stream trực tiếp tiến trình của 3 Agent từ Lane 1:
       - `Agent 1 · Forensics`: bóc tách chứng cứ & thực thể.
       - `Agent 2 · Mule Graph`: tìm các tài khoản/domain liên kết chéo & tính tổng tiền rủi ro (Blast Radius).
       - `Agent 3 · Policy Drafter`: soạn bản nháp luật chặn xác định.
     - **Đồ thị Thực thể (`EntityMuleGraph`):** Trực quan hóa nút & cạnh tương tác (click vào nút để xem chi tiết tài khoản mule ngủ đông, số nạn nhân liên quan, tên miền phishing, tổng số tiền VNĐ bị đe dọa).
  3. **Cột Phải — Human-in-the-Loop Policy Gatekeeper (`PolicyApprovalPanel`):**
     - Hiển thị rõ huy hiệu: **`CHỜ CON NGƯỜI PHÊ DUYỆT — AI không có quyền tự phát hành luật`**.
     - Hiện bản nháp `PolicyRuleAST` dễ đọc (kèm toggle xem JSON gốc) + thẻ **Dự báo Tác động**: *"Dự kiến chặn thêm `X` giao dịch lừa đảo · Tỷ lệ chặn nhầm ước tính `Y%`"*.
     - Chuyên viên có thể chỉnh nhẹ ngưỡng tiền/hiệu lực (qua kiểm tra `validatePolicyRule` của Lane 1) rồi bấm **`✓ Duyệt & Phát Luật Trực tuyến`** -> cập nhật `status = 'ACTIVE'` và **`expires_at = NOW() + 6 hours`** trên Supabase (hiển thị đếm ngược hiệu lực `6h` cho luật thử nghiệm; 4 luật nền có `is_protected = true, expires_at = NULL` không thể xóa nhầm) -> Realtime phát tức thì về `/` và có hiệu lực ngay trên `POST /api/v1/shield/check`!
- **Thanh Chỉ số & Minh bạch Eval (Header Metrics Strip):** Hiển thị số liệu thực từ Supabase: *Số cảnh báo đã chặn*, *Số luật đang hiệu lực*, *Kết quả Benchmark Eval từ bảng `eval_runs`* (Recall, FPR, p95 Latency, Chi phí trung bình/lượt).

### 3.2. Cổng Lập trình viên `/developers` (Phương án B — Public Shield API)
- **Mục tiêu:** Trong 30 giây, giám khảo kỹ thuật MoMo thấy ngay **FinShield AI** không chỉ là web app cá nhân mà còn là **hạ tầng phòng vệ API nhúng được vào bất kỳ ví điện tử/ngân hàng nào**.
- **Nội dung trang gọn gàng, đẹp chuẩn Stripe/Resend Docs:**
  1. **`ApiKeyCard`:** Cấp sẵn 1 Sandbox API Key hiển thị rõ (`fs_live_demo_momo2026_...`) kèm nút Copy 1 chạm + bộ đếm số request đã gọi thật + ghi chú rate limit (`20 req/phút`).
  2. **`LiveApiPlayground`:** Form JSON chỉnh sửa trực tiếp (có 3 nút điền nhanh payload: *Quishing Link*, *VietQR + Tin nhắn giả Shipper*, *Giao dịch sạch*) -> bấm **`Gọi POST /api/v1/shield/check`** -> gọi thật vào API của Khanh và hiển thị JSON Response có tô màu cú pháp, HTTP Status, và độ trễ `ms` thật!
  3. **`CodeSnippetsTabs`:** 3 tab `cURL`, `TypeScript`, `Python` tự động điền đúng URL đang chạy (`window.location.origin`) để BGK copy chạy thử ngay trong terminal máy họ!

### 3.3. Hạ tầng Bền vững & Keep-Alive tới `11/12/2026`
- **Supabase Migration (`supabase/migrations/001_init.sql`):**
  - Bật extension `pg_trgm`; tạo đủ 8 bảng; khóa `anon` `SELECT` trên `guardian_requests` (dùng Realtime Broadcast từ server cho kênh `guardian:${token}`); bật `ALTER PUBLICATION supabase_realtime ADD TABLE scam_alerts, policy_rules;`.
  - Seed sẵn `20+` mẫu `scam_patterns_kb`, `4` luật phòng vệ nền (`ACTIVE`, `is_protected = true`), `1` Sandbox API key trong `api_keys_demo`, `1` bản ghi eval ban đầu, và `6` cảnh báo lịch sử hư cấu (kèm `recipient_account_hash`, `device_hash`, `account_age_days`) để mở `/ops` lên có sẵn chiều sâu dữ liệu!
- **Vercel Cron (`vercel.json`):**
  ```json
  {
    "crons": [
      { "path": "/api/health", "schedule": "0 1 * * *" }
    ]
  }
  ```
  `GET /api/health` thực hiện 2 việc nhẹ mỗi ngày: (1) query bảng `policy_rules` giữ Supabase Free **thức 100%** suốt giai đoạn `03/12–11/12/2026`, và (2) tự động chuyển `status = 'EXPIRED'` cho các luật thử nghiệm không bảo vệ đã quá `expires_at` (`6 giờ`) để giữ môi trường luôn sạch sẽ cho nhiều Giám khảo chấm nối tiếp.

### 3.4. Quy chuẩn 4 Deliverables Bắt buộc (Chốt 02/12, Nộp trước `18:00 03/12`)
1. **Slide PDF (`<= 10` trang, cố định cho Chung kết `11/12`!):**
   - Khung 10 trang đề xuất: (1) Bìa & Định vị, (2) Nỗi đau thật tại VN (số liệu A05/NCA: 18.900 tỷ, 89% hỏi người thân muộn, 54% không trình báo), (3) Giải pháp Vòng lặp khép kín FinShield AI, (4) Trải nghiệm B2C & Phanh nhận thức + Guardian, (5) Không gian Điều tra 3-Agent `/ops` & Human-in-the-Loop, (6) Kiến trúc AI 5 tầng không-wrapper + Public API v1, (7) Kết quả Benchmark Eval định lượng thật, (8) Kinh tế đơn vị & Khả năng mở rộng quy mô 30M user MoMo, (9) Bảo mật, PII & Tuân thủ pháp lý, (10) Lộ trình & Lời kết.
2. **Video Demo MP4 (`<= 3` phút — mục tiêu `2:45`):** Quay 100% sản phẩm chạy live trên Vercel HTTPS (không quay localhost!): 20s đặt vấn đề -> 65s trải nghiệm B2C thật + Phanh 15s + Link Người thân Realtime -> 55s `/ops` 3-Agent vẽ Đồ thị Mule + Duyệt luật bắn ngược về `/` -> 25s gọi thật API `/developers` + số liệu Eval -> kết!
3. **Script đóng gói `.zip` (`scripts/package-submission.ps1`):** Tự động xuất gói `.zip` sạch loại trừ `.git/`, `.env*`, `node_modules/`, `.next/`, `deliverables/demo-video/*.mp4` và tự test giải nén ra thư mục tạm để chạy `npm ci && npm run build`.

---

## 4. Điểm giao tiếp với Lane 1 & Lane 2 (Không đè file)

- Lane 3 tạo và export các hàm truy cập DB sạch trong `src/lib/db/*` -> Lane 1 & Lane 2 import dùng chung, không ai tự mở kết nối Supabase riêng rẽ.
- Trong thời gian chờ Lane 1 hoàn tất `runOpsInvestigation`, `src/app/api/ops/investigate/route.ts` dùng mock streaming từ `src/shared/mocks.ts` -> **Lane 3 dựng trọn vẹn giao diện `/ops`, Đồ thị Mule và `/developers` song song 100%**.

---

## 5. Acceptance Criteria của Lane 3 (Definition of Done)

- [ ] `/ops` nhận cảnh báo thật từ `/` qua Supabase Realtime trong `< 2 giây`, hỗ trợ upload file CSV/JSON thật.
- [ ] Đồ thị Thực thể (`EntityMuleGraph`) hiển thị sắc nét, tương tác click được từng nút để xem bằng chứng.
- [ ] Bấm **Approve & Broadcast** trên `/ops` đổi trạng thái luật thành `ACTIVE`, ghi `audit_logs`, và đẩy thông báo Realtime sang `/`.
- [ ] `/developers` cho phép bấm gửi request thật tới `POST /api/v1/shield/check` và copy đúng lệnh `cURL` chạy thành công từ terminal ngoài.
- [ ] `GET /api/health` trả `200 OK` (DB connected) và Cron trong `vercel.json` hoạt động trên Vercel Production.
- [ ] Hoàn thiện Slide PDF `<= 10` trang, Video MP4 `<= 3` phút, và kiểm thử giải nén `.zip` sạch trước `18:00 03/12/2026`.
