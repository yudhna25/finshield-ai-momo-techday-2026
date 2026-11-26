# LANE 3 BOARD — Ops Workspace, Developers Portal, Infra & Deliverables (Hướng B)

- **Human Owner:** `Team Lead / yudhna25 (M3)`
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md`](../../docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md)
- **AI Pair:** `Antigravity (Acting Orchestrator + Lead Dev)` + `Codex (Lead Engineer Reviewer)`
- **Exclusive Write Scope:** `src/lib/db/`, `src/app/(ops)/`, `src/app/(developers)/`, `src/components/ops/`, `src/components/developers/`, `src/app/api/ops/`, `src/app/api/health/`, `scripts/`, `deliverables/{pitch-deck,demo-video}/`, `tests/workspace/` *(+ additive migration `supabase/migrations/002_ops_security_and_tx.sql`, mobile wrap fix `src/components/shared/Navbar.tsx`, và `README.md` compliance disclosures theo yêu cầu P1/P2 của Codex)*
- **Active Branch:** `feat/lane-3-ops-workspace` *(pushed to private `origin`; 14/14 Codex findings — 5/5 P1 + 9/9 P2 — resolved & verified: 73/73 tests PASS, `tsc` 0 errors, `next build` PASS, `package-submission.ps1 -VerifyBuild` PASS)*
- **Current Lock:** *(Released — all P1 & P2 findings cleared; ready for merge/PR or Phase 4 integration)*
- **Latest Lane Handoff:** [Handoff P2 Complete Plan 3](../handoffs/20261126-1533_workspace_plan3-p2-complete.md)
- **Latest Lane Report:** [Report P2 Complete Plan 3](../reports/20261126-1533_workspace_plan3-p2-complete.md)

---

## Checklist Nhiệm vụ của Lane 3

| ID | Task | Phase | Status | Ghi chú |
| :--- | :--- | :-: | :-: | :--- |
| `T-004C` | Thiết kế UX **Agentic Fraud & SecOps Investigation Workspace** (`/ops`) + `/developers` + Attack Drills | P1 | **DONE** | Spec & Plan 3 đã duyệt & hoàn thiện |
| `T-007C` | Private GitHub Repo + Tầng DB Supabase 8 repos (`src/lib/db/*`) + Migration `002` + Cron `/api/health` | P2–P3 | **IN_PROGRESS** | 8 Supabase repos, RPC `ops_decide_policy_tx` / `increment_api_key_usage` / `search_scam_patterns_kb`, RLS cứng hóa & `/api/health` **DONE**; còn deploy Supabase Project & Vercel khi có env keys |
| `T-011C` | Dashboard Cảnh báo Realtime + Batch CSV/JSON (`$0`) + Đồ thị Tài khoản Mule (`EntityMuleGraph`) | P3 | **DONE** | Hoàn tất P1 #1/#2/#4 + P2 #6 (CONTAINED từ server), #7 (provenance minh bạch), #8 (CSV quote/số tiền theo dòng), #11 (Navbar mobile 390px), #12 (focus trap & Escape) |
| `T-011D` | **3-Agent Investigation Trace Viewer** (SSE stream) + **Human-in-the-Loop Policy Approval** (TTL 6h + bảo vệ 4 luật nền) | P3 | **DONE** | Hoàn tất P1 #1/#3 + P2 #6/#7 (atomic TX + rollback alert/policy + nhãn mô phỏng cục bộ minh bạch) |
| `T-011R` | Review độc lập Plan 3 (Codex) + Vá trọn 5 P1 & 9 P2 | P3 | **DONE** | **14/14 mục (5 P1 + 9 P2)** đã xử lý có test RED→GREEN (`73/73` PASS, `tsc` 0 lỗi, `next build` PASS, `-VerifyBuild` ZIP PASS) |
| `T-012B` | **Incident Stress Drill** + **Public API `/developers` Live Playground** | P3 | **DONE** | `/developers` gọi `/api/ops/sandbox-stats` riêng biệt; atomic `increment_api_key_usage` RPC; chờ nối `POST /api/v1/shield/check` khi Lane 1 merge |
| `T-014` | Deploy Production lên Vercel HTTPS + chạy `001_init.sql` & `002_ops_security_and_tx.sql` trên Supabase thật + test ẩn danh & Cron | P4 | `TODO` | Chờ merge Lane 1 & Lane 2 + cung cấp `SUPABASE_*` & `DEEPSEEK_API_KEY` |
| `T-017` | Dàn ý Slide Chung kết 10 trang (`SLIDE_OUTLINE_10_PAGES.md`) -> xuất PDF sau Eval | P5 | **IN_PROGRESS** | Dàn ý 10 trang **DONE**; chờ điền số liệu thật từ `EVAL_RESULTS.md` & xuất PDF |
| `T-018` | Kịch bản Video Demo `02:45` (`VIDEO_SCRIPT_3MIN.md`) -> quay MP4 live trên Vercel HTTPS | P5 | **IN_PROGRESS** | Kịch bản chi tiết **DONE**; chờ quay live trên Vercel HTTPS sau Phase 4 |
| `T-020` | Script đóng gói `.zip` sạch kèm kiểm toán bí mật & `-VerifyBuild` + cập nhật khai báo `README.md` | P5 | **DONE** | Đã xác minh thực tế `scripts/package-submission.ps1 -VerifyBuild` (`npm ci` + `next build` PASS từ ZIP giải nén, `139` file sạch, 0 vi phạm) |
