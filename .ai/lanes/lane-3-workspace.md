# LANE 3 BOARD — Ops Workspace, Developers Portal, Infra & Deliverables (Hướng B)

- **Human Owner:** `Team Lead / yudhna25 (M3)`
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md`](../../docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md)
- **AI Pair:** `Antigravity (Acting Orchestrator + Lead Dev)` + `Codex (Lead Engineer Reviewer)`
- **Exclusive Write Scope:** `src/lib/db/`, `src/app/(ops)/`, `src/app/(developers)/`, `src/components/ops/`, `src/components/developers/`, `src/app/api/ops/`, `src/app/api/health/`, `scripts/`, `deliverables/{pitch-deck,demo-video}/`, `tests/workspace/` *(+ additive migration `supabase/migrations/002_ops_security_and_tx.sql` per Codex P1 #2/#3/#5)*
- **Active Branch:** `feat/lane-3-ops-workspace` *(5/5 P1 findings from Codex review resolved & verified; 65/65 tests PASS, `tsc` 0 errors, `next build` PASS)*
- **Current Lock:** *(Released — P1 gate cleared; awaiting integration/merge decision or optional P2 polish)*
- **Latest Lane Handoff:** [Handoff P1 Fixes Plan 3](../handoffs/20261126-1521_workspace_plan3-p1-fixes.md)
- **Latest Lane Report:** [Report P1 Fixes Plan 3](../reports/20261126-1521_workspace_plan3-p1-fixes.md)

---

## Checklist Nhiệm vụ của Lane 3

| ID | Task | Phase | Status | Ghi chú |
| :--- | :--- | :-: | :-: | :--- |
| `T-004C` | Thiết kế UX **Agentic Fraud & SecOps Investigation Workspace** (`/ops`) + `/developers` + Attack Drills | P1 | **DONE** | Spec & Plan 3 đã duyệt & hoàn thiện |
| `T-007C` | Private GitHub Repo + Tầng DB Supabase 8 repos (`src/lib/db/*`) + Migration `002` + Cron `/api/health` | P2–P3 | **IN_PROGRESS** | 8 Supabase repos, RPC giao dịch `ops_decide_policy_tx`, RLS cứng hóa & `/api/health` **DONE**; còn deploy Supabase Project & Vercel khi có env keys |
| `T-011C` | Dashboard Cảnh báo Realtime + Batch CSV/JSON (`$0`) + Đồ thị Tài khoản Mule (`EntityMuleGraph`) | P3 | **DONE** | Đã xử lý P1 #1 (signed HttpOnly Ops session), P1 #2 (PII redaction cứng hóa + `/api/ops/sandbox-stats`), P1 #4 (Policy AST `AND/OR` đủ 8 trường) |
| `T-011D` | **3-Agent Investigation Trace Viewer** (SSE stream) + **Human-in-the-Loop Policy Approval** (TTL 6h + bảo vệ 4 luật nền) | P3 | **DONE** | Đã xử lý P1 #1 (danh tính server-verified) & P1 #3 (atomic TX RPC + rollback khi lỗi audit + mutex đồng thời + 409 retry) |
| `T-011R` | Review độc lập Plan 3 (Codex) + Vá trọn 5 mục P1 | P3 | **DONE** | 5/5 mục P1 đã có test hồi quy RED→GREEN (`65/65` tests PASS, `tsc` 0 lỗi, `next build` PASS, ZIP audit PASS) |
| `T-012B` | **Incident Stress Drill** + **Public API `/developers` Live Playground** | P3 | **DONE** | `/developers` gọi `/api/ops/sandbox-stats` riêng biệt; chờ nối live `POST /api/v1/shield/check` sau khi Lane 1 merge |
| `T-014` | Deploy Production lên Vercel HTTPS + chạy `001_init.sql` & `002_ops_security_and_tx.sql` trên Supabase thật + test ẩn danh & Cron | P4 | `TODO` | Chờ merge Lane 1 & Lane 2 + cung cấp `SUPABASE_*` & `DEEPSEEK_API_KEY` |
| `T-017` | Dàn ý Slide Chung kết 10 trang (`SLIDE_OUTLINE_10_PAGES.md`) -> xuất PDF sau Eval | P5 | **IN_PROGRESS** | Dàn ý 10 trang **DONE**; chờ điền số liệu thật từ `EVAL_RESULTS.md` & xuất PDF |
| `T-018` | Kịch bản Video Demo `02:45` (`VIDEO_SCRIPT_3MIN.md`) -> quay MP4 live trên Vercel HTTPS | P5 | **IN_PROGRESS** | Kịch bản chi tiết **DONE**; chờ quay live trên Vercel HTTPS sau Phase 4 |
| `T-020` | Script đóng gói `.zip` sạch kèm kiểm toán chống lộ secret (`scripts/package-submission.ps1`) | P5 | **DONE** | Đã chạy thực tế `-VerifyExtract` (`135` file sạch, 0 vi phạm) |
