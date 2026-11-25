# Project Live State — MoMo Tech Contest 2026

> **Cập nhật lần cuối:** `2026-11-25 23:32 +07:00` bởi `Antigravity (Gemini 4 Neon) — Acting Orchestrator`

---

## 1. Current Phase & Sprint Status

- **Current Phase:** `Phase 2 Planning Complete -> Ready for Plan Approval & Execution (Plan 0 -> Parallel Plans 1/2/3)`
- **Next Gate:** Team Lead duyệt trọn bộ **4 Implementation Plans (`docs/superpowers/plans/2026-11-25-plan-*.md`)** và chọn phương thức thực thi (**Subagent-driven** vs **Native**) để bắt đầu chạy **Plan 0 (Shared Foundation)** lên `main`, sau đó Khanh, Dương và Team Lead tách 3 nhánh chạy song song.
- **Locked Identity (`ADR-001` & `ADR-002`):** **FinShield AI** — **Định vị 1** (B2C thật cho Người dùng & Gia đình VN tại `/` + `/guardian/[token]`, nối Realtime với `/ops`), triển khai theo **Phương án B** (có thêm Public API `POST /api/v1/shield/check` & `/developers`), dùng **Next.js TS + Tailwind + Vercel Hobby + Supabase Free + DeepSeek-V4.1-Flash (`deepseek-flash` chính chủ)**.
- **Private GitHub Repo:** `https://github.com/yudhna25/finshield-ai-momo-techday-2026` (**Private**)
- **Handoff mới nhất:** [.ai/handoffs/20261125-2332_orchestrator_plans-complete-for-review.md](./handoffs/20261125-2332_orchestrator_plans-complete-for-review.md)
- **Report mới nhất:** [.ai/reports/20261125-2332_orchestrator_plans-complete-report.md](./reports/20261125-2332_orchestrator_plans-complete-report.md)

---

## 2. Active Agent Roles & 3-Human Swimlanes

### AI Agents
| Vai trò | Agent đang giữ | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Orchestrator** | **Antigravity** (`Gemini 4 Neon`, `xhigh`) — *Acting* | **ACTIVE** | Tạm thay thế **Claude (Opus 5.5)** đang hết usage |
| **Lead Engineer** | **Codex** (`GPT Sol 6.2`, `xhigh`) | STANDBY | Sẵn sàng hỗ trợ Lane 1 (Khanh) sau khi chốt Plan |
| **Lead Developer** | **Antigravity** (`Gemini 4 Neon`, `xhigh`) | **ACTIVE** | Kiêm nhiệm Acting Orchestrator + hỗ trợ Lane 2 & 3 |
| **Code Worker & Researcher** | **Gemini 4 Hydrogen** (`xhigh`) | STANDBY | Sẵn sàng sinh `eval-cases.json` & ảnh mẫu tổng hợp |

### 3-Human Swimlane Trackers (Zero-Collision)
| Swimlane | Human Owner | Spec riêng | Board riêng |
| :--- | :--- | :--- | :--- |
| **Lane 1: AI & Security Core + API v1** | **Khanh (M1)** | [lane-1-khanh-ai-core-spec.md](../docs/superpowers/specs/2026-11-25-lane-1-khanh-ai-core-spec.md) | [.ai/lanes/lane-1-core.md](./lanes/lane-1-core.md) |
| **Lane 2: Consumer & Guardian Shield** | **Dương (M2)** | [lane-2-duong-consumer-shield-spec.md](../docs/superpowers/specs/2026-11-25-lane-2-duong-consumer-shield-spec.md) | [.ai/lanes/lane-2-consumer.md](./lanes/lane-2-consumer.md) |
| **Lane 3: Ops Workspace, Dev Portal & Deliverables** | **Team Lead / yudhna25 (M3)** | [lane-3-ops-workspace-spec.md](../docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md) | [.ai/lanes/lane-3-workspace.md](./lanes/lane-3-workspace.md) |

---

## 3. Countdown & Critical Milestones (GMT+7)

| Mốc sự kiện | Thời hạn | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Kiểm tra email xác nhận đăng ký từ BTC** | **`26/11/2026 (24h sau ĐK)`** | **URGENT WATCH** | Đã ĐK `25/11`; quá 24h chưa thấy mail từ `techday@mservice.com.vn` phải hỏi ngay trước `27/11`! |
| Duyệt 4 bản Spec & Xuất 3 bản Plan cho Khanh, Dương, Team Lead | `25/11 – 26/11` | **WAITING APPROVAL** | Vừa hoàn tất Builder Check độc lập & chốt 3 quyết định sản phẩm |
| Scaffold Shared Foundation (`src/shared/` + `001_init.sql`) | `26/11` | NEXT UP | Ngay sau khi duyệt Plan |
| Đóng băng tính năng cốt lõi (Feature Freeze) | `01/12/2026 23:59` | UPCOMING | — |
| **Hạn nộp nội bộ / Hạn chót chính thức (Hard Freeze)** | **`03/12 18:00` / `23:59:59`** | HARD DEADLINE | Slide `<= 10` trang cố định cho Chung kết `11/12`; uptime tới `11/12` |

---

## 4. Active Task Locks
*(Chưa khóa file `src/` — đang chờ duyệt Spec để sang bước viết Plan).*
