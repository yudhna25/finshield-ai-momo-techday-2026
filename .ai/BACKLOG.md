# Sprint Backlog — MoMo Tech Contest 2026 (25/11 -> 03/12/2026)

Trạng thái: `TODO` | `IN_PROGRESS` | `BLOCKED` | `DONE` | `DROPPED`

---

## Phase 0: Workspace Bootstrap & Deep Topic Analysis (25/11)

| ID | Pri | Task | Owner | Status | Acceptance Criteria |
| :--- | :-: | :--- | :--- | :-: | :--- |
| `T-001` | P0 | Khởi tạo cấu trúc workspace đa-agent (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.ai/*`, `deliverables/*`, `git init`) | Antigravity *(Acting Orch)* | **DONE** | Toàn bộ file điều phối, templates, `.gitignore`, `README.md` hoàn chỉnh, git clean commit |
| `T-002` | P0 | Thu thập nguyên bản `exam.json`, `content.json`, `the-le-cuoc-thi.pdf`, tài liệu AWS/Kiro và phân tích sâu đề bài + đề xuất hướng giải pháp | Antigravity *(Acting Orch)* | **DONE** | Lưu nguyên bản trong `docs/contest/raw/`; hoàn thiện `OFFICIAL_BRIEF.md`, `RULES_COMPLIANCE.md`, `TOPIC_DEEP_ANALYSIS.md` |

---

## Phase 1: Deep Research, Direction Lock & Admin Compliance (25/11 – 26/11)

| ID | Pri | Task | Owner | Status | Acceptance Criteria |
| :--- | :-: | :--- | :--- | :-: | :--- |
| `T-003` | P0 | Xác nhận tình trạng đăng ký đội thi, mã đội, quyền AWS/Kiro Top 200 và nhu cầu gửi email làm rõ đề (hạn `27/11 23:59:59`) | Human + Orchestrator | `TODO` | Có xác nhận đăng ký hợp lệ + danh sách câu hỏi gửi `techday@mservice.com.vn` (nếu cần) trước `27/11` |
| `T-004` | P0 | Nghiên cứu sâu 1–2 hướng ứng viên (bối cảnh fintech/lừa đảo/an ninh mạng tại VN, user pain points, nguồn dữ liệu hợp pháp, giải pháp hiện có) | Hydrogen *(Researcher)* | `TODO` | Báo cáo có dẫn chứng rõ ràng tại `docs/research/R01_domain_and_gap_analysis.md` |
| `T-005` | P0 | Đánh giá khả thi kỹ thuật, kiến trúc AI cốt lõi (không wrapper), latency/cost budget, và kế hoạch deploy ổn định đến `11/12` | Codex *(Lead Engineer)* | `TODO` | Tài liệu đánh giá tại `docs/research/R02_tech_feasibility_and_ai_core.md` |
| `T-006` | P0 | Phản biện & chốt hướng sản phẩm chính thức (`ADR-001`) + tech stack (`ADR-002`) | Orchestrator + Human | `TODO` | `ADR-001` và `ADR-002` được khóa trong `.ai/DECISIONS.md`; cập nhật `README.md` |

---

## Phase 2: System Architecture, Data Design & Vertical Slice (26/11 – 27/11)

| ID | Pri | Task | Owner | Status | Acceptance Criteria |
| :--- | :-: | :--- | :--- | :-: | :--- |
| `T-007` | P0 | Thiết kế kiến trúc hệ thống, hợp đồng API, guardrail policy & sơ đồ luồng AI (`ADR-003`) | Codex *(Lead Engineer)* | `TODO` | Hoàn thiện `docs/architecture/SYSTEM_DESIGN.md` & `ADR-003` |
| `T-008` | P0 | Xây dựng bộ dữ liệu mô phỏng thực tế hợp pháp + metadata nguồn/căn cứ sử dụng (`ADR-004`) | Hydrogen *(Researcher)* | `TODO` | Dữ liệu trong `data/` + test cases kịch bản Việt Nam + cập nhật mục 7 `README.md` |
| `T-009` | P0 | Dựng khung mã nguồn `src/` và chạy thông **Vertical Slice** end-to-end đầu tiên (UI -> Backend -> AI Core -> Result) | Antigravity *(Lead Dev)* | `TODO` | Chạy local end-to-end thành công ít nhất 1 kịch bản chính |

---

## Phase 3: Core Product Build & 3-Minute Judge Experience (27/11 – 30/11)

| ID | Pri | Task | Owner | Status | Acceptance Criteria |
| :--- | :-: | :--- | :--- | :-: | :--- |
| `T-010` | P0 | Hiện thực hóa AI Core Engine + Deterministic Guardrails + Observability trace/explainability | Codex *(Lead Engineer)* | `TODO` | AI core xử lý chính xác, có explainability/trace rõ ràng cho BGK |
| `T-011` | P0 | Hiện thực hóa Frontend UI/UX *Human Centered* + chế độ **1-Click Judge Sandbox** (không rào cản đăng nhập phức tạp) | Antigravity *(Lead Dev)* | `TODO` | Giao diện mượt, trực quan, BGK dùng thử được trong < 3 phút |
| `T-012` | P0 | Phát triển các kịch bản demo tương tác đa dạng (edge cases, adversarial/scam cases, human-in-the-loop approval) | Hydrogen *(Worker)* | `TODO` | Đủ kịch bản thuyết phục theo spec của Lead Dev/Lead Eng |
| `T-013` | P1 | Tối ưu độ trễ, fallback khi LLM rate-limit/timeout, caching & error recovery để không bao giờ chết khi BGK chấm | Codex *(Lead Engineer)* | `TODO` | Có cơ chế graceful degradation & health check endpoint |

---

## Phase 4: Production Deploy, Evals & Hardening (01/12)

| ID | Pri | Task | Owner | Status | Acceptance Criteria |
| :--- | :-: | :--- | :--- | :-: | :--- |
| `T-014` | P0 | Deploy sản phẩm lên hạ tầng public HTTPS ổn định (bền vững tới `11/12/2026`) + kiểm tra mở ẩn danh | Codex *(Lead Engineer)* | `TODO` | URL public chạy ổn định, mở trên trình duyệt ẩn danh không lỗi |
| `T-015` | P0 | Chạy bộ Eval Benchmark & Automated Tests (`tests/`) để đo độ chính xác/latency làm số liệu cho Slide & Video | Hydrogen + Codex | `TODO` | Có bảng số liệu thực nghiệm trung thực lưu trong `docs/research/EVAL_RESULTS.md` |
| `T-016` | P0 | Đóng băng tính năng cốt lõi (Feature Freeze) & kiểm thử smoke test toàn diện | Antigravity *(Lead Dev)* | `TODO` | Pass toàn bộ test suite & E2E smoke test trên bản deployed |

---

## Phase 5: Deliverables Production (02/12)

| ID | Pri | Task | Owner | Status | Acceptance Criteria |
| :--- | :-: | :--- | :--- | :-: | :--- |
| `T-017` | P0 | Biên soạn Slide PDF (`<= 10 trang`) trong `deliverables/pitch-deck/` — **LƯU Ý: Cố định cho Chung kết 11/12!** | Orchestrator + Human | `TODO` | PDF `<= 10` trang, rõ Vấn đề, Giải pháp, Kiến trúc AI, Kết quả Eval, Impact |
| `T-018` | P0 | Quay & dựng Video Demo MP4 (`<= 3 phút`) sản phẩm chạy thật trong `deliverables/demo-video/` | Human + Antigravity | `TODO` | MP4 `<= 180s`, quay sản phẩm live thật, âm thanh/phụ đề rõ ràng |
| `T-019` | P0 | Soạn Tài liệu hướng dẫn sử dụng (`<= 1 trang A4 PDF`) trong `deliverables/product-guide/` | Antigravity *(Lead Dev)* | `TODO` | PDF đúng 1 trang A4, có link live + thông tin tài khoản/1-click sandbox |
| `T-020` | P0 | Hoàn thiện `README.md` (cách chạy + 4 bảng khai báo compliance) & script đóng gói `.zip` sạch | Hydrogen + Codex | `TODO` | Giải nén `.zip` ra thư mục sạch chạy lại thành công 100% |

---

## Phase 6: Final Audit, Submit & Hard Freeze (03/12)

| ID | Pri | Task | Owner | Status | Acceptance Criteria |
| :--- | :-: | :--- | :--- | :-: | :--- |
| `T-021` | P0 | Kiểm toán tuân thủ toàn diện theo `docs/contest/RULES_COMPLIANCE.md` & `deliverables/README.md` | Orchestrator + Codex | `TODO` | 100% checkbox đạt, không secret lọt vào zip/git |
| `T-022` | P0 | Trưởng nhóm nộp đủ 4 thành phần lên Google Form trước `18:00 03/12` (hard limit `23:59:59 03/12`) | Human *(Team Leader)* | `TODO` | Có ảnh chụp/xác nhận nộp bài thành công |
| `T-023` | P0 | Kích hoạt **Freeze Mode** sau `23:59:59 03/12/2026` & giám sát uptime live URL tới hết `11/12/2026` | Codex + Orchestrator | `TODO` | Zero edits sau deadline; uptime 100% đến `11/12/2026` |
