# Project Live State — MoMo Tech Contest 2026

> **Cập nhật lần cuối:** `2026-11-25 21:45 +07:00` bởi `Antigravity (Gemini 4 Neon) — Acting Orchestrator`

---

## 1. Current Phase & Sprint Status

- **Current Phase:** `Phase 1: Deep Research, Architecture Spec & Swimlane Kickoff` -> **IN PROGRESS**
- **Locked Direction (`ADR-001`):** **Hybrid A + B (*FinShield AI*)** — Vòng lặp khép kín *Consumer Pre-Transfer Shield ↔ Agentic Fintech Fraud & SecOps Investigation Workspace*.
- **Handoff mới nhất:** [.ai/handoffs/20261125-2145_orchestrator_adr001-team-workflow-and-phase1-research.md](./handoffs/20261125-2145_orchestrator_adr001-team-workflow-and-phase1-research.md)
- **Report mới nhất:** [.ai/reports/20261125-2145_orchestrator_phase1-kickoff-report.md](./reports/20261125-2145_orchestrator_phase1-kickoff-report.md)

---

## 2. Active Agent Roles & 3-Human Swimlanes

### AI Agents
| Vai trò | Agent đang giữ | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Orchestrator** | **Antigravity** (`Gemini 4 Neon`, `xhigh`) — *Acting* | **ACTIVE** | Tạm thay thế **Claude (Opus 5.5)** đang hết usage |
| **Lead Engineer** | **Codex** (`GPT Sol 6.2`, `xhigh`) | STANDBY | Sẵn sàng nhận Lane 1 (`Shared Contracts` + `AI Core`) |
| **Lead Developer** | **Antigravity** (`Gemini 4 Neon`, `xhigh`) | **ACTIVE** | Đang dẫn dắt Phase 1 + chuẩn bị Lane 2/3 scaffold |
| **Code Worker & Researcher** | **Gemini 4 Hydrogen** (`xhigh`) | STANDBY | Sẵn sàng sinh synthetic data (`T-008`) & evals (`T-015`) |

### 3-Human Swimlane Trackers (Zero-Collision)
| Swimlane | Human Owner | Phạm vi chính | Board riêng |
| :--- | :--- | :--- | :--- |
| **Lane 1: AI & Security Core** | **Khanh (M1)** | Detectors, Policy AST, Graph, `gpt-5.6-sol` AI Core, Evals | [.ai/lanes/lane-1-core.md](./lanes/lane-1-core.md) |
| **Lane 2: Consumer Shield (Hướng A)** | **Dương (M2)** | Pre-Transfer UI, Cooling-Off, Guardian Co-Sign, Guide PDF | [.ai/lanes/lane-2-consumer.md](./lanes/lane-2-consumer.md) |
| **Lane 3: Ops Workspace & Infra (Hướng B)** | **Team Lead / yudhna25 (M3)** | SecOps Workspace, Simulator, Vercel/Supabase, Slide & Video | [.ai/lanes/lane-3-workspace.md](./lanes/lane-3-workspace.md) |

---

## 3. Countdown & Critical Milestones (GMT+7)

| Mốc sự kiện | Thời hạn | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Kiểm tra email xác nhận đăng ký từ BTC** | **`26/11/2026 (24h sau ĐK)`** | **URGENT WATCH** | Đã ĐK `25/11`, chưa nhận mail -> check Spam; quá 24h phải mail `techday@mservice.com.vn` trước `27/11`! |
| Đóng đăng ký & Hạn gửi câu hỏi làm rõ đề | `27/11/2026 23:59:59` | OPEN | Không có AWS/Kiro -> không ảnh hưởng điểm chấm |
| Chốt Tech Stack (`ADR-002`) & Shared Contracts (`src/shared/`) | `26/11/2026 22:00` | NEXT UP | Ngay sau khi Human Team xác nhận phân công M1/M2/M3 |
| Đóng băng tính năng cốt lõi (Feature Freeze) | `01/12/2026 23:59` | UPCOMING | — |
| **Mục tiêu hoàn thành & nộp thử nội bộ** | **`03/12/2026 18:00`** | TARGET | — |
| **Hạn chót nộp bài chính thức (Hard Freeze)** | **`03/12/2026 23:59:59`** | HARD DEADLINE | Slide PDF không được sửa cho Chung kết; uptime tới `11/12` |

---

## 4. Active Task Locks

*Hiện không có khóa file code nào trên `src/` (đang ở cuối Phase 1 chuẩn bị tách nhánh theo 3 lane).*

---

## 5. Pending Inputs from Human Team (Để khóa ADR-002 & mở Phase 2)

1. **Phân công 3 thành viên (M1 / M2 / M3):** Bạn và 2 bạn còn lại muốn nhận **Lane 1 (AI & Core)**, **Lane 2 (Consumer Shield)**, **Lane 3 (Ops Workspace & Infra/Deliverables)** như thế nào?
2. **Xác nhận `ADR-002`:** Đồng ý stack **Next.js (TypeScript) + Tailwind + Vercel Hobby + Supabase Free + Google Gemini API (`2.5-flash` / `2.5-flash-lite`)** (dự kiến `$2–$5` trong quỹ `$20`)?
3. **Tên sản phẩm chính thức:** Dùng **FinShield AI** (hoặc tên khác như **Khiên Số / MoShield / AegisPay**)?
4. **Hạ tầng chung:** Khi tạo xong **Private GitHub Repo**, hãy bảo đảm cả 3 thành viên đã có quyền push nhánh riêng và chưa ai commit `.env`.

---

## 6. Immediate Next Actions

1. Chốt 3 câu hỏi trên từ Human Team -> cập nhật `ADR-002` thành `ACCEPTED` và điền tên M1/M2/M3 vào `.ai/lanes/`.
2. Scaffold Next.js + `src/shared/types.ts` + `src/shared/mocks.ts` + `supabase/migrations/001_init.sql` lên `main` trước khi cả 3 lane tách nhánh `feat/core-*`, `feat/consumer-*`, `feat/workspace-*`.
3. Nhắc Trưởng nhóm kiểm tra email `techday@mservice.com.vn` trong ngày `26/11` để chắc chắn đội hợp lệ trước hạn `27/11`.
