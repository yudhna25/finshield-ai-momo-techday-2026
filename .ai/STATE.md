# Project Live State — MoMo Tech Contest 2026

> **Cập nhật lần cuối:** `2026-11-26 17:58 +07:00` bởi `Antigravity (Gemini 4 Neon)` — *Acting Orchestrator + Acting Lead Engineer + Lead Developer* (tiếp quản failover từ Codex & đóng toàn bộ 7 phát hiện báo cáo `20261126-1615`)

---

## 1. Current Phase & Sprint Status

- **Current Phase:** `Phase 3 Ready — Plan 0 Merged on main -> Parallel Execution Across 3 Swimlanes (Plans 1 / 2 / 3)`
- **Next Gate:** 3 thành viên kéo `origin/main` mới nhất và tách 3 nhánh chạy song song không đè file:
  - **Lane 1 (Khanh / M1):** `feat/lane-1-ai-core` -> `docs/superpowers/plans/2026-11-25-plan-1-lane-1-khanh-ai-core.md`
  - **Lane 2 (Dương / M2):** `feat/lane-2-consumer` -> `docs/superpowers/plans/2026-11-25-plan-2-lane-2-duong-consumer-shield.md`
  - **Lane 3 (Team Lead / M3):** `feat/lane-3-ops-workspace` -> `docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md`
- **Locked Identity (`ADR-001` & `ADR-002`):** **FinShield AI** — **Định vị 1** (B2C thật cho Người dùng & Gia đình VN tại `/` + `/guardian/[token]`, nối Realtime với `/ops`), triển khai theo **Phương án B** (có thêm Public API `POST /api/v1/shield/check` & `/developers`), dùng **Next.js 15 TS + Tailwind v4 + Vercel Hobby + Supabase Free + DeepSeek-V4.1-Flash (`deepseek-flash` chính chủ)**.
- **Private GitHub Repo:** `https://github.com/yudhna25/finshield-ai-momo-techday-2026` (**Private**)
- **Handoff toàn dự án gần nhất:** [Plan 0](./handoffs/20261126-0002_orchestrator_plan0-complete.md) và [báo cáo](./reports/20261126-0002_orchestrator_plan0-report.md).
- **Lane 3, hoàn tất 100% 7/7 phát hiện báo cáo `20261126-1615` (tiếp quản failover từ Codex) & xác minh tích hợp Lane 2+3:** Toàn bộ 7 mục (cô lập hoàn toàn phiên `DEMO` khỏi live DB + kiểm lại mode trên mọi request, loại bỏ PII & lọc tín hiệu legacy hỏng + không băm PII khi live DB thiếu khóa, SSE chờ Supabase `SUBSCRIBED` + tách channel theo UUID + `watchOpsWorkspace` recovery, CSV kiểm đủ số cột & nhóm nghìn chặt + safe integer, conditional `UPDATE ... WHERE status = 'NEW'` chống race ghi đè `CONTAINED`, ẩn seed eval `eval-seed-01` & `UPDATE eval_runs SET prompt_injection_resistance = NULL`, và kiểm soát hạn Guardian `gt('expires_at', 'now')` + `mintGuardianRealtimeJwt` theo TTL còn lại) đã hoàn tất trên `feat/lane-3-ops-workspace` (**18/18 suite, 130/130 test PASS**, `tsc --noEmit`, `next build`, `-VerifyBuild`). Ngoài ra đã kiểm thử ghép Consumer (`origin/feat/consumer-shield-ui`) + Ops trong worktree cách ly `codex/finshield-lane-2-3`: **31/31 suite (195/195 test) PASS** & `next build` đủ cả `/`, `/guardian/[token]`, `/ops`, `/developers`. [Handoff mới nhất](./handoffs/20261126-1758_workspace_codex-failover-complete.md) · [Báo cáo mới nhất](./reports/20261126-1758_workspace_codex-failover-complete.md)

---

## 2. Active Agent Roles & 3-Human Swimlanes

### AI Agents
| Vai trò | Agent đang giữ | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Orchestrator** | **Antigravity** (`Gemini 4 Neon`, `xhigh`) — *Acting* | **ACTIVE** | Tạm thay thế **Claude (Opus 5.5)** đang hết usage |
| **Lead Engineer** | **Antigravity** (`Gemini 4 Neon`, `xhigh`) — *Acting* | **ACTIVE** | Tạm tiếp quản thay **Codex (GPT Sol 6.2)** hết usage đến `19:41` (`2026-11-26`) |
| **Lead Developer** | **Antigravity** (`Gemini 4 Neon`, `xhigh`) | **ACTIVE** | Kiêm nhiệm Acting Orchestrator + Acting Lead Engineer + Lead Developer |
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
| Duyệt 4 bản Spec & 4 bản Plan cho Khanh, Dương, Team Lead | `25/11` | **DONE** | Đã phê duyệt Spec + Plan; chọn Native cho Plan 0 |
| Plan 0: Shared Foundation (`src/shared/`, `001_init.sql`, Dual-Surface Shell) | `26/11` | **DONE (Merged `main`)** | Merged & pushed to Private `origin/main` — 26/26 tests PASS, `tsc --noEmit` 0 errors |
| Chạy song song 3 Lane (Plan 1 / Plan 2 / Plan 3) | `26/11 – 30/11` | **IN_PROGRESS / READY** | Khanh (`feat/lane-1-ai-core`), Dương (`feat/lane-2-consumer`), Team Lead (`feat/lane-3-ops-workspace`) |
| Đóng băng tính năng cốt lõi (Feature Freeze) | `01/12/2026 23:59` | UPCOMING | — |
| **Hạn nộp nội bộ / Hạn chót chính thức (Hard Freeze)** | **`03/12 18:00` / `23:59:59`** | HARD DEADLINE | Slide `<= 10` trang cố định cho Chung kết `11/12`; uptime tới `11/12` |

---

## 4. Active Task Locks
- `src/shared/*`, `supabase/migrations/001_init.sql`, `src/components/shared/*`, `src/app/{layout.tsx,globals.css}`: **FROZEN on `main`** (chỉ sửa qua ADR mới).
- 3 Swimlanes đã mở khóa chạy song song trên 3 nhánh riêng theo `docs/architecture/TEAM_WORKFLOW.md`.
- Lane 3 đã đóng sạch 7/7 phát hiện cuối cùng từ báo cáo `20261126-1615` (`130/130` test PASS) và đã chứng minh ghép sạch Consumer–Guardian–Ops (`195/195` test PASS trong sandbox `codex/finshield-lane-2-3`). Chờ Lane 1 (`feat/lane-1-ai-core`) hoàn thiện AI Core + API v1 + Eval runner và cung cấp credentials Supabase/Vercel thật (`T-014`).
