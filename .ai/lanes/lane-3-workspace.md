# LANE 3 BOARD — Ops Workspace, Developers Portal, Infra & Deliverables (Hướng B)

- **Human Owner:** `Team Lead / yudhna25 (M3)`
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md`](../../docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md)
- **AI Pair:** `Antigravity (Acting Orchestrator + Acting Lead Engineer + Lead Dev)` *(tiếp quản tạm thời sau khi Codex hết usage lúc 17:50 GMT+7)*
- **Exclusive Write Scope:** `src/lib/db/`, `src/app/(ops)/`, `src/app/(developers)/`, `src/components/ops/`, `src/components/developers/`, `src/app/api/ops/`, `src/app/api/health/`, `scripts/`, `deliverables/{pitch-deck,demo-video}/`, `tests/workspace/` *(+ additive migration `supabase/migrations/002_ops_security_and_tx.sql`, mobile wrap fix `src/components/shared/Navbar.tsx`, và `README.md` compliance disclosures theo yêu cầu P1/P2 của Codex)*
- **Active Branch:** `feat/lane-3-ops-workspace` (đóng sạch 7/7 phát hiện báo cáo `20261126-1615` tại `6cc9a9a`; **130/130 test**, `tsc --noEmit`, `next build` & `-VerifyBuild` đạt; tích hợp Lane 2+3 đạt **195/195 test** & full `next build` trong sandbox `codex/finshield-lane-2-3`).
- **Current Lock:** **UNLOCKED** — sẵn sàng merge Phase 4 cùng Lane 1 & Lane 2 và triển khai Supabase/Vercel thật (`T-014`).
- **Latest Lane Handoff:** [Bàn giao hoàn tất failover Codex & tích hợp Lane 2+3](../handoffs/20261126-1758_workspace_codex-failover-complete.md)
- **Latest Lane Report:** [Báo cáo hoàn tất failover Codex & tích hợp Lane 2+3](../reports/20261126-1758_workspace_codex-failover-complete.md)

---

## Checklist Nhiệm vụ của Lane 3

| ID | Task | Phase | Status | Ghi chú |
| :--- | :--- | :-: | :-: | :--- |
| `T-004C` | Thiết kế UX **Agentic Fraud & SecOps Investigation Workspace** (`/ops`) + `/developers` + Attack Drills | P1 | **DONE** | Spec & Plan 3 đã duyệt & hoàn thiện |
| `T-007C` | Private GitHub Repo + Tầng DB Supabase 8 repos (`src/lib/db/*`) + Migration `002` + Cron `/api/health` | P2–P3 | **IN_PROGRESS** | 8 repos, `002` migration (RPC ACLs `service_role` only, `search_path = public, extensions`, nullable & NULLed `eval-seed-01`, private broadcast policy), `mintGuardianRealtimeJwt`, `getByVerdictId`, `/api/health` **DONE**; còn chạy SQL & deploy trên Supabase/Vercel thật (`T-014`) |
| `T-011C` | Dashboard Cảnh báo Realtime + Batch CSV/JSON (`$0`) + Đồ thị Tài khoản Mule (`EntityMuleGraph`) | P3 | **DONE** *(Lane 3)* | Đã đóng sạch PII (tài khoản 1 chữ số, legacy signals, omit hash khi live DB thiếu khóa), CSV strict cột & phân nhóm nghìn, và SSE upstream readiness + multi-tab UUID + `watchOpsWorkspace`. |
| `T-011D` | **3-Agent Investigation Trace Viewer** (SSE stream) + **Human-in-the-Loop Policy Approval** (TTL 6h + bảo vệ 4 luật nền) | P3 | **DONE** *(Lane 3)* | Đã đóng sạch cô lập tuyệt đối `DEMO` khỏi live DB, conditional `UPDATE ... WHERE status = 'NEW'`, ẩn seed eval `eval-seed-01` & ẩn cột injection pre-run, Guardian `gt('expires_at', 'now')`. |
| `T-011R` | Review độc lập Plan 3 tại `5471652` | P3 | **DONE** | Báo cáo review gốc có 14 phát hiện. |
| `T-011V` | Kiểm chứng bản sửa Plan 3 tại `6c0c797` | P3 | **DONE** | 73/73 test và build đạt; xác nhận 5 mục gốc đã đóng, chỉ ra 9 mục còn phần thiếu và 2 phát hiện phát sinh. |
| `T-011W` | Triển khai bản sửa cho 11 mục trong báo cáo `20261126-1541` | P3 | **DONE** | Bản sửa của Neon tại `b03dca7`. |
| `T-011X` | Kiểm chứng bản sửa tại `b03dca7` | P3 | **DONE** | 85/85 test, PostgreSQL local, Chrome và ZIP build. Chỉ ra 7 phát hiện cuối cùng. |
| `T-011Y` | Tiếp quản failover Codex, hoàn thiện 7/7 mục báo cáo `20261126-1615` & chứng minh tích hợp Lane 2+3 | P3 | **DONE** | **130/130 test** (18 suite) trên `feat/lane-3-ops-workspace` + **195/195 test** (31 suite) & full `next build` trên sandbox `codex/finshield-lane-2-3`. |
| `T-012B` | **Incident Stress Drill** + **Public API `/developers` Live Playground** | P3 | `IN_PROGRESS` | Stats riêng, RPC bộ đếm và drill SSE push đã xác minh. Live Playground chờ `POST /api/v1/shield/check` của Lane 1. |
| `T-014` | Deploy Production lên Vercel HTTPS + chạy `001_init.sql` & `002_ops_security_and_tx.sql` trên Supabase thật + test ẩn danh & Cron | P4 | `TODO` | Chờ merge Lane 1 & Lane 2 + cấu hình `SUPABASE_*`, `SUPABASE_JWT_SECRET`, `FINSHIELD_OPS_SESSION_SECRET`, `OPS_DEMO_PASSCODE`, `DEEPSEEK_API_KEY` |
| `T-017` | Slide Chung kết 10 trang và bản HTML trình chiếu | P5 | **DONE** | Team Lead đã chọn v3.3. [PR #6](https://github.com/yudhna25/finshield-ai-momo-techday-2026/pull/6) · [Bàn giao](../handoffs/20261202-2114_workspace_publish-finshield.md) |
| `T-018` | Kịch bản Video Demo `02:45` (`VIDEO_SCRIPT_3MIN.md`) -> quay MP4 live trên Vercel HTTPS | P5 | **IN_PROGRESS** | Kịch bản chi tiết **DONE**; chờ quay live trên Vercel HTTPS sau Phase 4 |
| `T-020` | Script đóng gói `.zip` sạch kèm kiểm toán bí mật & `-VerifyBuild` + cập nhật khai báo `README.md` | P5 | **DONE** | `-VerifyBuild` đạt trên snapshot `b03dca7`. 148 file, 0 vi phạm theo bộ kiểm tra. |
