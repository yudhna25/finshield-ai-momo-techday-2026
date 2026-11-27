# FinShield AI — Lá chắn Giao dịch & Workspace Điều tra Gian lận Agentic (MoMo Tech Contest 2026)

> **Chủ đề:** *Imagine The Future Workspace (Human Centered. AI Powered)*  
> **Chủ đề dự thi (`ADR-001`):** **Chống lừa đảo** × **Trợ lý AI (Thanh toán & Tài chính)** × **An ninh mạng**  
> **Trạng thái hiện tại:** Hoàn tất Phase 3 trên `main` — đã hợp nhất đủ cả **3 Swimlanes** (Lane 1 AI Core + Public API v1 + Evals, Lane 2 Consumer Shield + Family Guardian, Lane 3 Ops Workspace + Supabase DB/Realtime) và nâng cấp giao diện ZEN Kaiz (`ADR-006`). Sẵn sàng bước sang Phase 4 (Full-project review, Production Deploy Supabase/Vercel & Live DeepSeek Eval).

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
| Nguyên lý hệ thống thiết kế & cấu trúc token tham chiếu từ **ZEN Kaiz Design System** (`Designathon 2026`) | Dizai Studio / ZEN Kaiz (`https://zen-kaiz-ds.vercel.app`) | Free Reference / Tham khảo thiết kế | Tham khảo triết lý hệ màu Light/Carbon Dark, cấu trúc 5 mode token, typography 3-weight & chuyển động spring; **100% mã nguồn CSS, React components và SVG Brand Mark trong `src/` do đội thi tự viết mới hoàn toàn** (`ADR-006`). |
| Bảng tra mã BIN ngân hàng (`data/napas-bins.json`) | [VietQR Kit by Casso, danh sách BIN công khai](https://api.vietqr.io/v2/banks) | Nguồn công khai, điều khoản theo nhà cung cấp | 15 mã BIN và tên hiển thị để giải mã VietQR cục bộ (Layer 1 Deterministic Forensics). |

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
| `@vitejs/plugin-react` | `4.7.0` | MIT | Hỗ trợ biên dịch JSX/TSX cho kiểm thử React trong Vitest |
| `tsx` | `4.23.15` | MIT | Chạy script TypeScript cho Eval benchmark & sinh dữ liệu mẫu |

---

## 6. Khai báo Công cụ & Mô hình AI đã sử dụng (Điều 28.4 Thể lệ)

### 6.1. Công cụ AI hỗ trợ phát triển (Development AI Agents)
| Công cụ / Mô hình AI | Vai trò trong quy trình phát triển | Ghi chú |
| :--- | :--- | :--- |
| Claude (`Opus 5.5`, `medium–xhigh`) qua Claude Code | Orchestrator & Independent Full-Project Reviewer | Hết usage `25/11`–`27/11/2026` (Antigravity tạm thay); nhận lại vai trò từ `27/11/2026` |
| Codex (`GPT Sol 6.2`, `xhigh`) | Lead Engineer & Independent Reviewer | Thiết kế kiến trúc, review độc lập Plan 3, security, evals |
| Antigravity (`Gemini 4 Neon`, `xhigh`) | Lead Developer & Acting Orchestrator | Điều phối tạm thời, nghiên cứu, UI/UX & full-stack |
| Gemini Pro (`Subagent Reviewer`) | Fresh-Context Branch Code Reviewer | Rà soát độc lập diff toàn nhánh cho Plan 0 và Plan 3 |
| Gemini 4 Hydrogen (`xhigh`) | Code Worker & Researcher | Nghiên cứu dữ liệu, sinh synthetic test cases & viết module |

### 6.2. Mô hình / Dịch vụ AI lõi trong sản phẩm (Runtime Product AI)
| Mô hình / Dịch vụ AI | Nhà cung cấp | Vai trò trong sản phẩm | Ghi chú tuân thủ |
| :--- | :--- | :--- | :--- |
| DeepSeek-V4.1-Flash (`deepseek-flash`) | DeepSeek (Official API) | Phân tích đa phương thức (ảnh bill/chat/QR) & 3-Agent Ops | Chốt chính thức trong `ADR-002` |

---

## 7. Nguồn dữ liệu, Phạm vi sử dụng & Căn cứ pháp lý (Điều 12.4 Thể lệ & FAQ)

| Tên bộ dữ liệu | Nguồn gốc | Phạm vi sử dụng | Căn cứ được phép sử dụng |
| :--- | :--- | :--- | :--- |
| Dữ liệu tổng hợp kịch bản lừa đảo, 20 mẫu Threat KB & 6 cảnh báo lịch sử (`supabase/migrations/001_init.sql`, `src/shared/mocks.ts`, `src/shared/in-memory-repos.ts`) | Đội thi tự tổng hợp dựa trên các hình thái lừa đảo do Bộ Công an (A05) & Hiệp hội An ninh mạng Quốc gia (NCA) công bố | Mô phỏng giao dịch, ảnh bill giả, QR/URL phishing, tra cứu Threat KB & đồ thị Mule trong cuộc thi | 100% dữ liệu hư cấu tự sinh, không chứa thông tin cá nhân (PII) hay dữ liệu giao dịch thật |
| File CSV mẫu tiếng Việt 5 dòng & 3 kịch bản diễn tập `SIMULATED_DRILL` (`src/components/ops/BatchUploadModal.tsx`, `src/app/api/ops/stress-test/route.ts`) | Đội thi tự biên soạn trong phiên Plan 3 | Kiểm thử tính năng tải lô CSV/JSON (`$0`) và diễn tập tải Đồ thị Mule (`MULE_RING`, `QUISHING_WAVE`, `ATO_BURST`) trên `/ops` | 100% dữ liệu hư cấu sử dụng tên miền `.example` chuẩn RFC 2606 và số tài khoản giả lập, không có PII thật |
| Bộ dữ liệu kiểm chuẩn AI 82 tình huống & 6 mẫu tham khảo (`data/eval-cases.json`, `data/scam-patterns-seed.json`) | Đội thi tự biên soạn trong phiên Plan 1 (Lane 1) | Đánh giá Recall, FPR, độ trễ Layer 1, khả năng chống prompt injection và mô phỏng tác động luật Policy AST | 100% tình huống hư cấu sử dụng tên miền `.example`, không lấy dữ liệu khách hàng hoặc giao dịch thật |
