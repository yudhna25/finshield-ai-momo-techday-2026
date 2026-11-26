# LANE 3 BOARD — Ops Workspace, Developers Portal, Infra & Deliverables (Hướng B)

- **Human Owner:** `Team Lead / yudhna25 (M3)`
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md`](../../docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md)
- **AI Pair:** `Antigravity (Acting Orchestrator + Lead Dev)` + `Codex (Lead Engineer Reviewer)`
- **Exclusive Write Scope:** `src/lib/db/`, `src/app/(ops)/`, `src/app/(developers)/`, `src/components/ops/`, `src/components/developers/`, `src/app/api/ops/`, `src/app/api/health/`, `scripts/`, `deliverables/{pitch-deck,demo-video}/`, `tests/workspace/` *(+ additive migration `supabase/migrations/002_ops_security_and_tx.sql`, mobile wrap fix `src/components/shared/Navbar.tsx`, và `README.md` compliance disclosures theo yêu cầu P1/P2 của Codex)*
- **Active Branch:** `feat/lane-3-ops-workspace` (đã đóng sạch toàn bộ 11 mục recheck `20261126-1541` trong phạm vi Lane 3; **85/85 test**, `tsc --noEmit`, `next build` & `-VerifyBuild` đạt).
- **Current Lock:** **UNLOCKED** — sẵn sàng cho Codex recheck cuối (nếu cần) và chờ ghép Lane 1/2 + cung cấp env Supabase/Vercel thật (`T-014`).
- **Latest Lane Handoff:** [Bàn giao xử lý triệt để báo cáo recheck Plan 3](../handoffs/20261126-1607_workspace_plan3-recheck-resolved.md)
- **Latest Lane Report:** [Báo cáo xử lý triệt để báo cáo recheck Plan 3](../reports/20261126-1607_workspace_plan3-recheck-resolved.md)

---

## Checklist Nhiệm vụ của Lane 3

| ID | Task | Phase | Status | Ghi chú |
| :--- | :--- | :-: | :-: | :--- |
| `T-004C` | Thiết kế UX **Agentic Fraud & SecOps Investigation Workspace** (`/ops`) + `/developers` + Attack Drills | P1 | **DONE** | Spec & Plan 3 đã duyệt & hoàn thiện |
| `T-007C` | Private GitHub Repo + Tầng DB Supabase 8 repos (`src/lib/db/*`) + Migration `002` + Cron `/api/health` | P2–P3 | **IN_PROGRESS** | 8 repos, `002` migration (RPC ACLs `service_role` only, `search_path = public, extensions`, nullable `eval_runs`, private broadcast policy), `mintGuardianRealtimeJwt`, `/api/health` **DONE**; còn chạy SQL & deploy trên Supabase/Vercel thật (`T-014`) |
| `T-011C` | Dashboard Cảnh báo Realtime + Batch CSV/JSON (`$0`) + Đồ thị Tài khoản Mule (`EntityMuleGraph`) | P3 | **DONE** *(Lane 3)* | Đã đóng toàn bộ: PII redaction cả legacy read/write + tài khoản ngắn, CSV strict + số dòng vật lý, `useDialogA11y` ref fix không mất focus, và luồng SSE xác thực `/api/ops/alerts/stream` `< 2s` |
| `T-011D` | **3-Agent Investigation Trace Viewer** (SSE stream) + **Human-in-the-Loop Policy Approval** (TTL 6h + bảo vệ 4 luật nền) | P3 | **DONE** *(Lane 3)* | Đã đóng toàn bộ: RPC ACLs `service_role`, cấm fallback secret production, server-authoritative identity, cô lập `DEMO`/`VERIFIED`, bảo toàn `CONTAINED` khi điều tra lại, sàn điểm AST `>= 85` |
| `T-011R` | Review độc lập Plan 3 tại `5471652` | P3 | **DONE** | Báo cáo review gốc có 14 phát hiện. |
| `T-011V` | Kiểm chứng bản sửa Plan 3 tại `6c0c797` | P3 | **DONE** | 73/73 test và build đạt; xác nhận 5 mục gốc đã đóng, chỉ ra 9 mục còn phần thiếu và 2 phát hiện phát sinh. |
| `T-011W` | Xử lý triệt để toàn bộ 11 mục P1/P2 trong báo cáo recheck `20261126-1541` | P3 | **DONE** | 85/85 test (14 suite), `tsc --noEmit`, `next build` và `-VerifyBuild` (147 file sạch, 0 vi phạm) đều đạt. |
| `T-012B` | **Incident Stress Drill** + **Public API `/developers` Live Playground** | P3 | `IN_PROGRESS` | Stats riêng, RPC bộ đếm và drill SSE push đã xác minh. Live Playground chờ `POST /api/v1/shield/check` của Lane 1. |
| `T-014` | Deploy Production lên Vercel HTTPS + chạy `001_init.sql` & `002_ops_security_and_tx.sql` trên Supabase thật + test ẩn danh & Cron | P4 | `TODO` | Chờ merge Lane 1 & Lane 2 + cấu hình `SUPABASE_*`, `SUPABASE_JWT_SECRET`, `FINSHIELD_OPS_SESSION_SECRET`, `OPS_DEMO_PASSCODE`, `DEEPSEEK_API_KEY` |
| `T-017` | Dàn ý Slide Chung kết 10 trang (`SLIDE_OUTLINE_10_PAGES.md`) -> xuất PDF sau Eval | P5 | **IN_PROGRESS** | Dàn ý 10 trang **DONE**; chờ điền số liệu thật từ `EVAL_RESULTS.md` & xuất PDF |
| `T-018` | Kịch bản Video Demo `02:45` (`VIDEO_SCRIPT_3MIN.md`) -> quay MP4 live trên Vercel HTTPS | P5 | **IN_PROGRESS** | Kịch bản chi tiết **DONE**; chờ quay live trên Vercel HTTPS sau Phase 4 |
| `T-020` | Script đóng gói `.zip` sạch kèm kiểm toán bí mật & `-VerifyBuild` + cập nhật khai báo `README.md` | P5 | **DONE** | `-VerifyBuild` đạt trên bản sửa cuối: 147 file (1025.1 KB), 0 vi phạm, sạch `npm ci` + `next build`. |
