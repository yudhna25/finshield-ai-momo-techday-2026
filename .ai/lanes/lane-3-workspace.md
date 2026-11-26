# LANE 3 BOARD — Ops Workspace, Developers Portal, Infra & Deliverables (Hướng B)

- **Human Owner:** `Team Lead / yudhna25 (M3)`
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md`](../../docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md)
- **AI Pair:** `Antigravity (Acting Orchestrator + Lead Dev)` + `Pro Branch Reviewer`
- **Exclusive Write Scope:** `src/lib/db/`, `src/app/(ops)/`, `src/app/(developers)/`, `src/components/ops/`, `src/components/developers/`, `src/app/api/ops/`, `src/app/api/health/`, `scripts/`, `deliverables/{pitch-deck,demo-video}/`, `tests/workspace/`
- **Active Branch:** `feat/lane-3-ops-workspace` (reviewed at `5471652`, base `0a1bf04`)
- **Current Lock:** Review đã kết thúc. Gate tích hợp còn 5 phát hiện P1 trong báo cáo.
- **Latest Lane Handoff:** [Bàn giao review Plan 3](../handoffs/20261126-1453_workspace_plan3-independent-review.md)
- **Latest Lane Report:** [Báo cáo review Plan 3](../reports/20261126-1453_workspace_plan3-independent-review.md)

---

## Checklist Nhiệm vụ của Lane 3

| ID | Task | Phase | Status | Ghi chú |
| :--- | :--- | :-: | :-: | :--- |
| `T-004C` | Thiết kế UX **Agentic Fraud & SecOps Investigation Workspace** (`/ops`) + `/developers` + Attack Drills | P1 | **DONE** | Spec & Plan 3 đã duyệt & hoàn thiện |
| `T-007C` | Private GitHub Repo + Tầng DB Supabase 8 repos (`src/lib/db/*`) + Cron `/api/health` | P2–P3 | **IN_PROGRESS** | Private Repo, 8 Supabase repos (fallback in-memory), & `/api/health` **DONE**; còn tạo Supabase Project & link Vercel khi có env keys |
| `T-011C` | Dashboard Cảnh báo Realtime + Batch CSV/JSON (`$0`) + Đồ thị Tài khoản Mule (`EntityMuleGraph`) | P3 | `IN_PROGRESS` | Mock local đạt. Còn giới hạn truy cập, che PII và kiểm thử Realtime. |
| `T-011D` | **3-Agent Investigation Trace Viewer** (SSE stream) + **Human-in-the-Loop Policy Approval** (TTL 6h + bảo vệ 4 luật nền) | P3 | `IN_PROGRESS` | Bảo vệ 4 luật nền đã có. Còn xác minh quyền và ghi audit cùng giao dịch. |
| `T-011R` | Review độc lập Plan 3, chạy lại test và build từ bản giải nén | P3 | **DONE** | 51/51 test, typecheck, build và smoke mock đạt. Chi tiết trong báo cáo review. |
| `T-012B` | **Incident Stress Drill** (Mule Ring / Quishing Wave / ATO) + **Public API `/developers` Live Playground** | P3 | `IN_PROGRESS` | Có 3 kịch bản và contract preview. Live Playground chờ API v1 Lane 1. |
| `T-014` | Deploy Production lên Vercel HTTPS + chạy `001_init.sql` trên Supabase thật + test ẩn danh & Cron | P4 | `TODO` | Chờ merge Lane 1 & Lane 2 + cung cấp `SUPABASE_*` & `DEEPSEEK_API_KEY` |
| `T-017` | Dàn ý Slide Chung kết 10 trang (`SLIDE_OUTLINE_10_PAGES.md`) -> xuất PDF sau Eval | P5 | **IN_PROGRESS** | Dàn ý 10 trang **DONE**; chờ điền số liệu thật từ `EVAL_RESULTS.md` & xuất PDF |
| `T-018` | Kịch bản Video Demo `02:45` (`VIDEO_SCRIPT_3MIN.md`) -> quay MP4 live trên Vercel HTTPS | P5 | **IN_PROGRESS** | Kịch bản chi tiết **DONE**; chờ quay live trên Vercel HTTPS sau Phase 4 |
| `T-020` | Script đóng gói `.zip` sạch kèm kiểm toán chống lộ secret (`scripts/package-submission.ps1`) | P5 | `IN_PROGRESS` | ZIP snapshot đã qua bộ kiểm tra và build lại thủ công. Còn tự động hóa clean install/build và bổ sung khai báo README. |
