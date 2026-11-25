# Project Live State — MoMo Tech Contest 2026

> **Cập nhật lần cuối:** `2026-11-25 21:00 +07:00` bởi `Antigravity (Gemini 4 Neon) — Acting Orchestrator`

---

## 1. Current Phase & Sprint Status

- **Current Phase:** `Phase 0: Workspace Bootstrap & Deep Topic Analysis` -> **COMPLETED**
- **Next Phase:** `Phase 1: Deep Research & Solution Direction Selection (ADR-001)`
- **Handoff mới nhất:** [.ai/handoffs/001_bootstrap_workspace_and_topic_analysis.md](./handoffs/001_bootstrap_workspace_and_topic_analysis.md)
- **Report mới nhất:** [.ai/reports/001_bootstrap_report.md](./reports/001_bootstrap_report.md)

---

## 2. Active Agent Roles

| Vai trò | Agent đang giữ | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Orchestrator** | **Antigravity** (`Gemini 4 Neon`, `xhigh`) — *Acting* | **ACTIVE** | Tạm thay thế **Claude (Opus 5.5)** đang hết usage |
| **Lead Engineer** | **Codex** (`GPT Sol 6.2`, `xhigh`) | STANDBY | Sẵn sàng nhận Phase 1 technical feasibility & architecture |
| **Lead Developer** | **Antigravity** (`Gemini 4 Neon`, `xhigh`) | **ACTIVE** | Đang kiêm nhiệm cùng Acting Orchestrator |
| **Code Worker & Researcher** | **Gemini 4 Hydrogen** (`xhigh`) | STANDBY | Sẵn sàng nhận task nghiên cứu Phase 1 (`T-003`, `T-004`) |

---

## 3. Countdown & Critical Milestones (GMT+7)

| Mốc sự kiện | Thời hạn | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| Đăng ký đội thi (nếu chưa xong) | `27/11/2026 23:59:59` | **PENDING CONFIRMATION** | Cần xác nhận từ Human Team (còn ~2 ngày) |
| Gửi email làm rõ đề thi (`techday@mservice.com.vn`) | `27/11/2026 23:59:59` | OPEN | Gửi ngay nếu có điểm mơ hồ sau khi chốt hướng |
| Chốt hướng giải pháp (`ADR-001`) & Tech Stack (`ADR-002`) | `26/11/2026 22:00` | NEXT UP | Mục tiêu khóa trong 24h tới |
| Đóng băng tính năng cốt lõi (Feature Freeze) | `01/12/2026 23:59` | UPCOMING | Dành 02/12 cho eval, video, slide, guide |
| **Mục tiêu hoàn thành & nộp thử nội bộ** | **`03/12/2026 18:00`** | TARGET | Dự phòng 6 tiếng trước hard deadline |
| **Hạn chót nộp bài chính thức (Hard Freeze)** | **`03/12/2026 23:59:59`** | HARD DEADLINE | Tuyệt đối không sửa code/slide/live link sau giờ này |
| Công bố Top 5 Chung kết | `08/12/2026` | UPCOMING | — |
| Chung kết trực tiếp & hết hạn giữ uptime demo | `11/12/2026` | UPCOMING | The Adora Premium, Q.7, TP.HCM |

---

## 4. Active Task Locks

*Hiện không có task nào đang khóa (workspace sạch, sẵn sàng phân công Phase 1).*

| Task ID | Agent | Đường dẫn đang khóa | Bắt đầu | Ghi chú |
| :--- | :--- | :--- | :--- | :--- |
| *(None)* | — | — | — | — |

---

## 5. Pending Inputs from Human Team (Cần người dùng xác nhận để mở khóa Phase 1)

1. **Đăng ký & Tài nguyên:** Đội đã hoàn tất đăng ký & nhận email xác nhận mã đội chưa? Có nằm trong **Top 200 đội được cấp tài khoản AWS + Kiro** không?
2. **Định hướng đề tài:** Trong 5 hướng ứng viên (`A`, `B`, `C`, `D`, `E` tại `docs/contest/TOPIC_DEEP_ANALYSIS.md`) hoặc ý tưởng riêng của đội, bạn muốn ưu tiên 1–2 hướng nào để đội ngũ AI nghiên cứu sâu và dựng prototype?
3. **Hạ tầng & API Keys hiện có:** Đội đang có sẵn tài nguyên nào để vận hành ổn định liên tục đến hết `11/12/2026` (AWS credits, Gemini API, OpenAI/Anthropic API, Vercel/Render/Railway/Fly.io/Supabase...)?
4. **Bảo mật Repo:** Nếu đồng bộ lên GitHub, xác nhận repo đã đặt **Private** (bắt buộc theo Điều 28.6 & Điều 31.3).

---

## 6. Immediate Next Actions

1. Nhận phản hồi của Human Team cho 4 câu hỏi trên.
2. Phân công **Gemini 4 Hydrogen** chạy các nghiên cứu Phase 1 (`docs/research/`) cho top 1–2 hướng được chọn (bài toán thực tế tại Việt Nam, đối thủ/khoảng trống, dữ liệu mô phỏng hợp pháp, chi phí API/latency).
3. Phân công **Codex (Lead Engineer)** phản biện kỹ thuật, đề xuất kiến trúc + AI eval benchmark cho top hướng.
4. **Antigravity (Acting Orchestrator)** tổng hợp quyết định, chốt `ADR-001` & `ADR-002`, chính thức mở Phase 2 (Architecture & Prototype).
