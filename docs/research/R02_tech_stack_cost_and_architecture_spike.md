# R02 — Đánh giá Kỹ thuật, Kiến trúc AI 5 Tầng & Ngân sách `$20` (Vercel + Supabase + Gemini)

> **Phase:** Phase 1 Tech Spike | **Đề xuất khóa vào `ADR-002`**  
> **Ràng buộc thực tế:** Không có tài khoản AWS/Kiro; hiện có **Vercel Hobby (Free)** + **Supabase Free**; ngân sách dự phòng **~$20 USD**; phải chạy ổn định liên tục đến hết **`11/12/2026`**.

---

## 1. Đánh giá Giới hạn Hạ tầng & Cách Hóa giải Triệt để

| Nền tảng | Giới hạn gói Free đã kiểm chứng | Rủi ro khi BGK chấm (`04/12 – 11/12`) | Giải pháp kỹ thuật bắt buộc |
| :--- | :--- | :--- | :--- |
| **Vercel Hobby (Free)** | - Fluid Compute `maxDuration` tới `300s` (5 phút)<br>- `1M` invocations/tháng<br>- **Giới hạn request body `4.5 MB`** | Upload ảnh chụp màn hình iPhone/Android gốc (`5–8 MB`) gây lỗi `413 Payload Too Large`. | Nén & resize ảnh ở browser bằng Canvas xuống `<= 1600px`, JPEG `< 1.5 MB` trước khi gửi `/api/shield/analyze` *(vẫn giữ trích xuất EXIF/metadata cơ bản trước khi nén)*. |
| **Supabase Free** | - `500 MB` Postgres + `pgvector` + Realtime + `1 GB` Storage<br>- **Tự động pause sau 7 ngày không có request** | Từ `03/12` (nộp) đến `11/12` (Chung kết) là **8 ngày**! Nếu giữa tuần không có traffic, DB có thể bị pause đúng lúc BGK mở. | Thiết lập **Vercel Cron Job** chạy hàng ngày (`0 1 * * *`) gọi `GET /api/health` thực hiện query nhẹ `SELECT count(*) FROM policy_rules` -> giữ Supabase **thức 100%** suốt kỳ thi với `$0`. |
| **Cloudflare (`$5` dự phòng)** | Không bắt buộc dùng ngay ở MVP nếu Vercel + Supabase đã chạy mượt. | Tốn thời gian cấu hình DNS/Workers nếu chưa có domain riêng. | Giữ `$5` làm phương án dự phòng nếu cần edge rate-limit/R2; ưu tiên dồn `$10–$15` cho AI APIs để đảm bảo chất lượng & failover. |

---

## 2. Kiến trúc AI 5 Tầng (Không phải GPT Wrapper — Triết lý *"Dẫn dắt AI"*)

```text
[1] Deterministic Fast-Filter & Forensics (<200ms, $0)
    ├── VietQR / EMVCo Payload Parser (CRC16 + Merchant/Account Extractor)
    ├── URL & Domain Risk Analyzer (Homograph/Punycode, Typosquatting, TLD risk)
    ├── Image Forensics (Metadata check + Pixel Noise/ELA variance map)
    ├── Vietnamese Social-Engineering Cue Scorer (Urgency, Coercion, Secrecy)
    └── PII Masker (che số CCCD/STK nhạy cảm trước khi gửi LLM)
          │
          ▼
[2] Hybrid Threat Memory RAG (Supabase pgvector + Active Policy Rules)
    └── Truy hồi mẫu chiến dịch scam tương đồng + Kiểm tra Cedar-style Active Rules
          │
          ▼
[3] Multi-Agent Streaming Orchestrator (SSE -> Realtime UI)
    ├── Consumer Pre-Transfer Agent: tổng hợp tín hiệu -> điểm rủi ro + Cooling-Off + Guardian Co-Sign
    └── Ops 3-Agent Investigation Pipeline (Hướng B):
         (a) Forensics Agent -> (b) Mule Graph & Campaign Agent -> (c) Policy Drafting Agent
          │
          ▼
[4] Deterministic Policy Engine & Human-in-the-Loop Gatekeeper
    ├── Luật xác định (JSON Policy AST): AI KHÔNG ĐƯỢC tự khóa TK hay phát hành rule toàn hệ thống
    └── Chuyên viên Risk-Ops bấm "Approve & Broadcast" -> Ghi DB & Kiểm chứng xung đột
          │
          ▼
[5] Closed-Loop Realtime Broadcast (Supabase Realtime)
    └── Consumer Shield nhận rule mới tức thì (< 1s) + Ghi Audit Trace phục vụ truy vết & Eval
```

### Tại sao kiến trúc này thuyết phục được Giám khảo AI/Security MoMo?
1. **Giảm 70–80% chi phí & độ trễ:** Giao dịch sạch bình thường qua Tầng 1 + `Flash-Lite` trong `< 1s`; chỉ ca nghi ngờ/đa phương thức mới kích hoạt `Gemini 2.5 Flash` + đồ thị + 3-Agent Ops.
2. **Có tính xác định (Deterministic) ở chỗ liên quan đến tiền:** VietQR CRC16, đánh giá Policy AST, và PII Masking chạy bằng code chuẩn, không phụ thuộc "tâm trạng" của LLM.
3. **Human-in-the-Loop ở cả 2 đầu:** Người dùng cuối giữ quyền tự chủ qua *Cooling-Off & Family Guardian*; chuyên viên Fintech giữ quyền duyệt cuối cùng đối với *Policy Rule* (đúng câu nói của CTO Thái Trí Hùng: *"Dẫn dắt AI, đừng để AI dẫn dắt mình"*).

---

## 3. Phân tích Chi phí AI API với Ngân sách `$20` (Giá tham khảo 2025–2026)

| Tác vụ | Model đề xuất | Giá Input / Output (per 1M tokens) | Ước lượng token / lượt | Chi phí / lượt |
| :--- | :--- | :--- | :--- | :--- |
| **Triage nhanh / Bóc tách text / Fast RAG** | `gemini-2.5-flash-lite` | `$0.10` / `$0.40` | `1.5K` in / `400` out | **`~$0.00031`** (~8 VNĐ) |
| **Phân tích đa phương thức sâu (Ảnh bill + chat + QR)** | `gemini-2.5-flash` | `$0.30` / `$2.50` | `2.5K` in / `700` out | **`~$0.0025`** (~65 VNĐ) |
| **Điều tra 3-Agent Ops Workspace + Sinh Policy Rule** | `gemini-2.5-flash` | `$0.30` / `$2.50` | `5.0K` in / `1.2K` out | **`~$0.0045`** (~115 VNĐ) |

- **Ước tính tổng chi phí cả mùa thi (Dev + Eval 100 cases + Video + BGK chấm tới 11/12):**
  - Khoảng `500–800` lượt chạy test & chấm thực tế -> **`$2.00 – $4.50 USD`**.
  - **Kế hoạch phân bổ `$20` tối ưu:**
    - **`$10 – $12`:** Google Gemini API (Pay-as-you-go tier — tránh rate limit của Gemini Free tier!).
    - **`$5` (Khuyến nghị):** OpenAI API (`gpt-4o-mini` / `gpt-4.1-mini`) làm **Failover Provider tự động** khi Gemini API nghẽn + bổ sung lớp deterministic fallback nếu mất mạng API.
    - **`$3 – $5` dự phòng:** Nâng cấp Cloudflare/Domain hoặc bổ sung token phát sinh trước Chung kết.

---

## 4. Bộ Chỉ số Đánh giá Định lượng (`tests/evals/`)

Để Slide Chung kết (`<= 10` trang) có số liệu thuyết phục BGK, Lane 1 sẽ chạy benchmark tự động trên `60–100` ca tổng hợp (gồm ca lừa đảo tinh vi, ca giao dịch hợp lệ dễ gây hiểu nhầm, và ca tấn công prompt injection):

| Chỉ số (Metric) | Mục tiêu tối thiểu (Target) | Ý nghĩa với MoMo |
| :--- | :---: | :--- |
| **Critical Scam Recall** | `>= 90%` | Không bỏ sót các ca lừa đảo nguy hiểm (giả danh công an, bill giả, QR độc). |
| **Legitimate False-Positive Rate (FPR)** | `<= 5%` | Không làm phiền/chặn nhầm giao dịch bình thường của người dùng. |
| **Layer 1 Fast-Filter Latency (p95)** | `< 250 ms` | Phản hồi tức thì cho giao dịch thường trước khi gọi LLM nặng. |
| **Streaming TTFB (Time-to-First-Byte)** | `< 1.5 s` | BGK thấy AI bắt đầu phản hồi & trace ngay lập tức. |
| **Policy AST Validity Rate** | `100%` | Mọi luật do Policy Agent sinh ra đều hợp lệ về cú pháp & không vi phạm quy tắc an toàn. |
