# FinShield AI — Lá chắn Giao dịch & Workspace Điều tra Gian lận Agentic (MoMo Tech Contest 2026)

> **Chủ đề:** *Imagine The Future Workspace (Human Centered. AI Powered)*  
> **Chủ đề dự thi (`ADR-001`):** **Chống lừa đảo** × **Trợ lý AI (Thanh toán & Tài chính)** × **An ninh mạng**  
> **Trạng thái hiện tại:** Phase 1 (Đã chốt hướng Hybrid A+B, hoàn tất nghiên cứu bối cảnh & đặc tả hợp đồng; chuẩn bị khóa tech stack `ADR-002` và dựng khung code).

---

## 1. Tổng quan sản phẩm & Link dùng thử trực tuyến

- **Tên sản phẩm:** **FinShield AI**
- **Ý tưởng cốt lõi (Closed-Loop 2 chiều):**
  1. **Consumer Pre-Transfer Shield (Hướng A):** Bảo vệ người dùng ngay *trước thời điểm chuyển tiền* bằng phân tích đa phương thức (ảnh chụp đoạn chat/cuộc gọi thao túng tâm lý, bill chuyển khoản giả, mã VietQR/link phishing), kích hoạt **Cognitive Cooling-Off 15s** và **1-Tap Family Guardian Co-Sign** (đồng kiểm duyệt từ người thân tin cậy).
  2. **Agentic Fintech Fraud & SecOps Investigation Workspace (Hướng B):** Nhận tín hiệu cảnh báo ẩn danh theo thời gian thực; đội ngũ **3 AI Agents** tự động truy vết đồ thị tài khoản mule (Entity Graph) và đề xuất chính sách phòng vệ; **Chuyên viên Fintech duyệt 1-click (Human-in-the-Loop)** để đẩy luật bảo vệ mới trực tiếp ngược về Consumer Shield qua Realtime channel.
- **Đối tượng người dùng mục tiêu:** Người dùng ví điện tử / thanh toán số tại Việt Nam (đặc biệt nhóm dễ tổn thương) **và** Đội ngũ Vận hành An ninh mạng / Chống gian lận (Fraud & SecOps) tại các tổ chức fintech.
- **Link sản phẩm trực tuyến (Live URL):** `[Sẽ deploy lên Vercel HTTPS trước 02/12/2026]`
- **Chế độ dùng thử cho BGK:** Hỗ trợ **1-Click Demo Sandbox** (không cần đăng ký tài khoản phức tạp) + cho phép nhập/tải lên dữ liệu thực tế bất kỳ.

---

## 2. Kiến trúc & Công nghệ sử dụng (Đề xuất `ADR-002`)

- **Kiến trúc AI 5 tầng (không phải GPT Wrapper):**
  1. *Deterministic Fast-Filter & Forensics (`< 200ms`):* VietQR EMVCo parser, URL homograph/typosquatting analyzer, Image metadata/ELA check, Vietnamese psychological cue scorer, PII masker.
  2. *Hybrid Threat Pattern Retrieval (`$0` Embedding-Free):* Supabase Postgres Full-Text Search + `pg_trgm` truy hồi mẫu thủ đoạn lừa đảo Việt Nam.
  3. *Multi-Agent Streaming Orchestrator:* **DeepSeek-V4.1-Flash (`deepseek-flash`)** qua **DeepSeek API chính chủ** (native multimodal Vision + reasoning + tool calling + JSON mode + Prompt Caching) kết hợp Layer 1 Deterministic Fast-Filter (`< 200ms`, `$0`).
  4. *Deterministic Policy AST Engine & Human-in-the-Loop Gatekeeper:* Kiểm soát chặt chẽ, AI không tự khóa tài khoản hay phát hành rule khi chưa có con người phê duyệt.
  5. *Closed-Loop Realtime Propagation:* Supabase Realtime phát luật mới về Consumer Shield tức thì.
- **Hạ tầng dự kiến:** Next.js (App Router, TypeScript, Tailwind CSS) trên **Vercel Hobby** + **Supabase Free** (Postgres + `pgvector` + Realtime + Daily Cron keep-alive).
- **Tài liệu phối hợp & nghiên cứu:**
  - [TEAM_WORKFLOW.md](./docs/architecture/TEAM_WORKFLOW.md) — Chia việc 3 thành viên × 4 AI Agents không đè file
  - [R01_domain_vietnam_scam_and_ops.md](./docs/research/R01_domain_vietnam_scam_and_ops.md) — Nghiên cứu bối cảnh lừa đảo tại Việt Nam
  - [R02_tech_stack_cost_and_architecture_spike.md](./docs/research/R02_tech_stack_cost_and_architecture_spike.md) — Kiến trúc AI 5 tầng & dự toán `$20`
  - [SHARED_CONTRACTS_DRAFT.md](./docs/architecture/SHARED_CONTRACTS_DRAFT.md) — Bản nháp hợp đồng API & DB schema

---

## 3. Hướng dẫn cài đặt & chạy cục bộ (How to Run)

```bash
# 1. Cài đặt thư viện
npm install

# 2. Tạo biến môi trường cục bộ (tuyệt đối không commit .env.local)
cp .env.example .env.local

# 3. Chạy kiểm thử tự động & kiểm tra kiểu TypeScript
npm test
npm run typecheck

# 4. Khởi chạy môi trường phát triển
npm run dev
```

---

## 4. Khai báo Tài sản có sẵn (Pre-existing Assets — Điều 12.5, 28.1 & 31.7 Thể lệ)

| Tên tài sản | Nguồn / Tác giả | Giấy phép | Phạm vi sử dụng trong dự án |
| :--- | :--- | :--- | :--- |
| Bảng tra mã BIN ngân hàng (`data/napas-bins.json`) | [VietQR Kit by Casso, danh sách BIN công khai](https://api.vietqr.io/v2/banks) | Nguồn công khai, điều khoản theo nhà cung cấp | 15 mã BIN và tên hiển thị để giải mã VietQR cục bộ |

---

## 5. Thư viện mã nguồn mở & Công cụ nền tảng (Điều 28.3 Thể lệ)

| Thư viện / Framework | Phiên bản | Giấy phép | Mục đích sử dụng |
| :--- | :--- | :--- | :--- |
| `next` | `15.5.29` | MIT | Web framework full-stack (App Router, API Routes, SSR/SSE) |
| `react` / `react-dom` | `19.3.1` | MIT | Xây dựng giao diện tương tác người dùng |
| `typescript` | `5.9.3` | Apache-2.0 | Kiểm tra kiểu tĩnh toàn bộ mã nguồn |
| `tailwindcss` / `@tailwindcss/postcss` | `4.3.5` | MIT | Hệ thống thiết kế Dual-Surface (Light B2C / Dark Ops) |
| `@supabase/supabase-js` | `2.119.2` | MIT | Kết nối Postgres, Full-Text Search & Realtime Broadcast |
| `openai` | `4.104.0` | Apache-2.0 | SDK tương thích OpenAI gọi DeepSeek-V4.1-Flash chính chủ |
| `zod` | `3.25.76` | MIT | Xác thực dữ liệu đầu vào API & PolicyRuleAST |
| `sharp` | `0.34.5` | Apache-2.0 | Xử lý ảnh server-side cho kiểm định ELA & giải mã QR |
| `jsqr` | `1.4.0` | Apache-2.0 | Giải mã chuỗi QR từ pixel ảnh ở client & server |
| `qrcode` | `1.5.4` | MIT | Sinh mã QR quét thật cho link Người thân & ảnh mẫu tổng hợp |
| `lucide-react` | `0.511.0` | ISC | Bộ icon giao diện |
| `@xyflow/react` | `12.12.1` | MIT | Trực quan hóa Đồ thị Thực thể & Tài khoản Mule trên `/ops` |
| `recharts` | `2.15.4` | MIT | Biểu đồ thống kê vận hành & kết quả Eval trên `/ops` |
| `vitest` | `3.2.7` | MIT | Khung kiểm thử đơn vị (TDD) |
| `tsx` | `4.23.15` | MIT | Chạy script TypeScript cho Eval benchmark & sinh dữ liệu mẫu |

---

## 6. Khai báo Công cụ & Mô hình AI đã sử dụng (Điều 28.4 Thể lệ)

### 6.1. Công cụ AI hỗ trợ phát triển (Development AI Agents)
| Công cụ / Mô hình AI | Vai trò trong quy trình phát triển | Ghi chú |
| :--- | :--- | :--- |
| Claude (`Opus 5.5`, `medium–xhigh`) | Orchestrator | Tạm nghỉ do hết usage từ `25/11/2026` |
| Codex (`GPT Sol 6.2`, `xhigh`) | Lead Engineer | Thiết kế kiến trúc, AI core, security, evals |
| Antigravity (`Gemini 4 Neon`, `xhigh`) | Lead Developer & Acting Orchestrator | Điều phối tạm thời, nghiên cứu, UI/UX & full-stack |
| Gemini 4 Hydrogen (`xhigh`) | Code Worker & Researcher | Nghiên cứu dữ liệu, sinh synthetic test cases & viết module |

### 6.2. Mô hình / Dịch vụ AI lõi trong sản phẩm (Runtime Product AI)
| Mô hình / Dịch vụ AI | Nhà cung cấp | Vai trò trong sản phẩm | Ghi chú tuân thủ |
| :--- | :--- | :--- | :--- |
| DeepSeek-V4.1-Flash (`deepseek-flash`) | DeepSeek (Official API) | Phân tích đa phương thức (ảnh bill/chat/QR) & 3-Agent Ops | Chốt chính thức trong `ADR-002` |

---

## 7. Nguồn dữ liệu, Phạm vi sử dụng & Căn cứ pháp lý (Điều 12.4 Thể lệ & FAQ)

| Tên bộ dữ liệu | Nguồn gốc | Phạm vi sử dụng | Căn cứ được phép sử dụng |
| :--- | :--- | :--- | :--- |
| Dữ liệu tổng hợp kịch bản lừa đảo & giao dịch tài chính (`data/`, `src/shared/mocks.ts` — *sẽ tạo ở Phase 2*) | Đội thi tự tổng hợp dựa trên các hình thái lừa đảo do Bộ Công an (A05) & Hiệp hội An ninh mạng Quốc gia (NCA) công bố | Mô phỏng giao dịch, ảnh bill giả, QR/URL phishing & đánh giá benchmark trong cuộc thi | 100% dữ liệu hư cấu tự sinh, không chứa thông tin cá nhân (PII) hay dữ liệu giao dịch thật |

### Dữ liệu mô phỏng của Lane 1

Team tự biên soạn 82 tình huống hư cấu trong `data/eval-cases.json` và 6 mẫu tham khảo trong `data/scam-patterns-seed.json` để đánh giá tác động của luật. Các tình huống dùng tên miền .example, không lấy dữ liệu khách hàng hoặc giao dịch thật. Nhãn là đáp án kỳ vọng để đối chiếu kết quả.
