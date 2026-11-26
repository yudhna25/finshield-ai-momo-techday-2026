# FinShield AI — Dàn ý Slide Chung kết (ĐÚNG 10 TRANG — CỐ ĐỊNH SAU 03/12/2026)

> **Cảnh báo Thể lệ (Điều 10.5 & 31.4):** Bản PDF `<= 10` trang nộp trước `23:59:59 03/12/2026` sẽ là **bản trình bày cố định cho Vòng Chung kết `11/12/2026` tại The Adora Premium**. Mọi số liệu benchmark ở Slide 7 phải điền số liệu thật từ `docs/research/EVAL_RESULTS.md` trước khi xuất PDF.

---

## Slide 1 — Bìa & Định vị (*Human Centered. AI Powered*)
- **Tiêu đề:** **FinShield AI** — Lá chắn Giao dịch & Không gian Điều tra Gian lận Agentic
- **Định vị:** Sản phẩm B2C thật cho Người dùng & Gia đình Việt Nam (`/` + `/guardian/[token]`), khép vòng Realtime với Không gian Điều tra 3-Agent (`/ops`) và Public Shield API v1 (`/developers`).
- **Chủ đề dự thi:** Chống lừa đảo × Trợ lý AI (Thanh toán & Tài chính) × An ninh mạng.
- **Thông tin đội thi + QR mở trực tiếp Live Demo HTTPS (Vercel).**

## Slide 2 — Nỗi đau Thật tại Việt Nam (Dữ liệu A05 & NCA 2024–2026)
- **18.900 tỷ VNĐ** thiệt hại ước tính từ lừa đảo trực tuyến tại Việt Nam (NCA); thủ đoạn liên tục biến hóa (*Shipper hủy gói 4 triệu/tháng*, *Giả danh Công an/VNeID cài `.apk`*, *Bill chuyển khoản chỉnh sửa*, *Quishing dán đè mã QR*).
- **2 đứt gãy chí tử khiến giải pháp hiện tại thất bại:**
  1. **Điểm mù 60 giây trước khi bấm Chuyển tiền:** `89%` nạn nhân chỉ hỏi người thân *sau khi đã mất tiền*; khi bị thao túng tâm lý qua điện thoại, cảnh báo chữ nhỏ bị bấm lướt trong 1 giây.
  2. **Đứt gãy giữa Người dùng & Đội Fraud Ops:** `54%` nạn nhân không trình báo; đội Fraud Ops tốn hàng giờ truy vết thủ công tài khoản mule ngủ đông và mất nhiều ngày mới deploy được rule chặn mới.

## Slide 3 — Giải pháp Vòng lặp Khép kín 2 Chiều (FinShield AI Closed-Loop)
- **Sơ đồ 3 bề mặt liên thông thời gian thực:**
  - **1. Người dùng & Gia đình (`/` & `/guardian/[token]`):** Kiểm tra ảnh chat, bill, VietQR, link trong `< 1.5s` → Phanh nhận thức `15s` + 1 chạm gửi Người thân đồng duyệt từ xa.
  - **2. Đội ngũ Fraud / SecOps (`/ops`):** Nhận tín hiệu ẩn danh (Zero-PII) Realtime → 3 AI Agents truy vết Đồ thị Mule & soạn bản nháp luật → **Con người duyệt 1-click** (TTL `6h` cho demo).
  - **3. Hệ sinh thái Mở (`/developers` — `POST /api/v1/shield/check`):** Luật vừa duyệt trên `/ops` lập tức có hiệu lực trên cả ứng dụng B2C lẫn Public API cho ví điện tử / ngân hàng / shop online.

## Slide 4 — Trải nghiệm B2C Nhân bản: Phanh Nhận thức & Family Guardian
- **Ảnh chụp thật sản phẩm (Warm Light UI):**
  - Nhập đa phương thức 1 chạm: Kéo thả ảnh bill/chat/QR, dán link, hoặc bấm 1 trong 4 kịch bản Việt Nam.
  - **Phanh Nhận thức 15 giây (Cognitive Cooling-Off):** Chặn thao tác chuyển tiền vội trong 15s kèm 2 câu hỏi đối chiếu thực tế phá vỡ trạng thái hoảng loạn.
  - **Family Guardian Co-Sign (`/guardian/[token]`):** Tạo mã QR & link dùng 1 lần (hết hạn 30 phút, gửi qua Zalo/SMS); người thân bấm **CHẶN NGAY** → màn hình người già/người gửi khóa tức thì qua Supabase Realtime Broadcast.

## Slide 5 — Future Workspace (`/ops`): 3-Agent Điều tra & Human-in-the-Loop
- **Ảnh chụp thật màn hình `/ops` (Precision Obsidian Dark UI):**
  - **Hàng đợi Realtime + Tải lô CSV/JSON (`<= 100` dòng, `0đ` LLM):** Tín hiệu rủi ro `>= 50` và báo cáo từ `/` nổi tức thì cùng huy hiệu `Ưu tiên`.
  - **3 AI Agents minh bạch từng bước (`JetBrains Mono` trace):** `Forensics Agent` → `Mule Graph Agent` (vẽ đồ thị liên kết 2-hop & tính Blast Radius VNĐ) → `Policy Drafter Agent`.
  - **Triết lý "Dẫn dắt AI, đừng để AI dẫn dắt mình":** AI chỉ được tạo bản nháp `DRAFT_BY_AI`; **chuyên viên con người** xem dự báo tác động, chỉnh ngưỡng nếu cần và ký duyệt (`approved_by_human` ghi vào `audit_logs`). 4 luật nền khóa vĩnh viễn (`is_protected = true`).

## Slide 6 — Kiến trúc AI 5 Tầng Không-Wrapper & Public Shield API v1
- **Vì sao FinShield AI KHÔNG phải GPT/LLM Wrapper:**
  1. **Layer 1 Deterministic Forensics (`< 200ms`, `$0`):** Giải mã VietQR EMVCo + CRC-16, phát hiện URL homograph/typosquatting/`.apk`, kiểm định ảnh EXIF & Error Level Analysis (ELA bằng `sharp`), bộ điểm thao túng tâm lý VN, che PII + HMAC-SHA256.
  2. **Layer 2 Threat KB (`$0` Embedding-Free):** Postgres Full-Text Search + `pg_trgm` truy hồi 20+ mẫu thủ đoạn VN.
  3. **Layer 3 Multimodal Vision AI:** **DeepSeek-V4.1-Flash (`deepseek-flash`)** đọc ảnh bill/chat, JSON schema nghiêm ngặt, có Prompt Caching & graceful fallback.
  4. **Layer 4 Policy AST Gatekeeper:** Kiểm định Zod cấm regex nguy hiểm (chống ReDoS) & cấm luật bao trùm (`*`).
  5. **Layer 5 Public REST API (`/api/v1/shield/check`) + Realtime Propagation.**

## Slide 7 — Kết quả Đánh giá Định lượng (Benchmark Eval Thật)
- *(Điền số liệu thật từ `npm run eval` / `docs/research/EVAL_RESULTS.md` sau khi hoàn tất Phase 4)*
- **Bộ dữ liệu kiểm thử:** `60–100` ca tổng hợp đa hình thái (Shipper 4tr, VNeID APK, Fake Bill, Quishing, Giao dịch sạch, Prompt Injection).
- **4 chỉ số cốt lõi (so sánh Layer 1 Fast-Path vs Full Pipeline):**
  - **Recall nhóm Nguy hiểm (Critical/High):** `[Điền % thật, mục tiêu >= 93%]`
  - **Tỷ lệ chặn nhầm giao dịch sạch (FPR):** `[Điền % thật, mục tiêu <= 4%]`
  - **Kháng Prompt Injection:** `[Điền % thật, mục tiêu 100%]`
  - **Độ trễ tầng nhanh p95:** `[Điền ms thật, mục tiêu < 200ms]`

## Slide 8 — Kinh tế Đơn vị & Khả năng Mở rộng Quy mô 30 Triệu User MoMo
- **Kiến trúc phân tầng tiết kiệm > 80% chi phí AI:**
  - Giao dịch sạch & khớp luật nền chặn ngay tại **Layer 1 (`0đ`, `< 150ms`)** — không gọi LLM!
  - Chỉ giao dịch nghi vấn/có ảnh mới đi qua **DeepSeek-V4.1-Flash** với Prompt Caching (`~18–28 VNĐ`/lượt).
  - Toàn bộ mùa thi vận hành mượt trong ngân sách `< $5` trên Vercel Hobby + Supabase Free (có Daily Cron `/api/health` giữ uptime 100% tới `11/12/2026`).
- **Tích hợp MoMo:** Nhúng trực tiếp `POST /api/v1/shield/check` trước bước xác thực OTP/FaceID của MoMo Chuyển tiền & Quét mã QR.

## Slide 9 — Bảo mật Zero-PII, Quyền riêng tư & Tuân thủ Pháp lý
- **Zero-PII Storage:** Số điện thoại, CCCD bị che trước khi lưu; số tài khoản & thiết bị băm 1 chiều bằng **salted HMAC-SHA256** (`***8821` để hiển thị).
- **Strict Row Level Security (Supabase RLS):** Khóa hoàn toàn quyền đọc ẩn danh trên `guardian_requests` & `api_keys_demo`; kênh Người thân dùng **Server-Emitted Realtime Broadcast** có token đơn dụng hết hạn sau 30 phút.
- **Minh bạch tuyệt đối:** 100% dữ liệu tổng hợp hợp pháp (không dùng API/dữ liệu thật của MoMo), khai báo đầy đủ thư viện OSS & AI tools trong `README.md`.

## Slide 10 — Lộ trình Phát triển & Lời kết
- **Lộ trình 3 giai đoạn:**
  - *GĐ 1 (Hiện tại — Live):* Consumer Shield `/` + Family Guardian + `/ops` 3-Agent + Public API v1 `/developers`.
  - *GĐ 2 (Q1/2027):* SDK nhúng trực tiếp cho Ví điện tử/Ngân hàng + liên kết cảnh báo liên ngân hàng dạng ẩn danh (Privacy-Preserving Hash Exchange).
  - *GĐ 3 (Q2/2027):* Học thích nghi theo vùng miền & bảo vệ đa kênh (cuộc gọi thời gian thực, Zalo/SMS plugin).
- **Thông điệp kết:** *"FinShield AI — Trao cho người dân Việt Nam một lá chắn 15 giây trước khi mất tiền, và trao cho đội ngũ Fintech một không gian làm việc Agentic nơi con người luôn giữ quyền quyết định cuối cùng."*
- **Link dùng thử trực tuyến + QR Code + Thông tin liên hệ đội thi.**
