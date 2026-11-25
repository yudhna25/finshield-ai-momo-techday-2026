# LANE 3 BOARD — Ops Workspace, Infra & Deliverables (Hướng B)

- **Human Owner:** `Team Lead / yudhna25 (M3)`
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md`](../../docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md)
- **AI Pair:** `Antigravity / Codex` + `Gemini 4 Hydrogen (Worker)`
- **Exclusive Write Scope:** `src/app/(workspace)/`, `src/components/workspace/`, `src/components/simulator/`, `src/app/api/workspace/`, `src/lib/db/`, `deliverables/pitch-deck/`, `deliverables/demo-video/`
- **Active Branch:** `main` *(chuẩn bị tách `feat/workspace-*` khi bắt đầu code)*
- **Current Lock:** *(None)*
- **Latest Lane Handoff:** *(Chưa có — bắt đầu từ Phase 1/2)*

---

## Checklist Nhiệm vụ của Lane 3

| ID | Task | Phase | Status | Ghi chú |
| :--- | :--- | :-: | :-: | :--- |
| `T-004C` | Thiết kế UX **Agentic Fraud & SecOps Investigation Workspace** (`/workspace`) + 4 kịch bản Attack/Scam Simulator | P1 | `TODO` | Bám sát vế "Future Workspace cho đội ngũ fintech" |
| `T-007C` | Khởi tạo Private GitHub Repo, Supabase Project (7 bảng + Realtime + `pgvector`), kết nối Vercel + Cron `/api/health` | P2 | `TODO` | Cron chạy mỗi ngày để Supabase Free không ngủ sau 7 ngày |
| `T-011C` | Dựng Dashboard Cảnh báo Realtime + Sơ đồ Đồ thị Dòng tiền / Tài khoản Mule (Entity Graph) | P3 | `TODO` | Hiển thị chùm tài khoản nhận tiền, domain phishing, tỷ lệ rủi ro |
| `T-011D` | Hiện thực hóa **3-Agent Investigation Trace Viewer** + **Human-in-the-Loop Policy Approval** (1-click duyệt luật -> đẩy Realtime về Consumer Shield) | P3 | `TODO` | Thể hiện rõ triết lý *"Dẫn dắt AI, đừng để AI dẫn dắt mình"* |
| `T-012B` | Hiện thực hóa **Fintech Attack & Fraud Simulator** (ATO, Mule Ring, Brand Phishing Surge, Fake Bill Wave) cho BGK bấm chạy thử | P3 | `TODO` | Chứng minh AI xử lý live chứ không phải ảnh tĩnh |
| `T-014` | Deploy Production lên Vercel HTTPS + kiểm tra ẩn danh + verify Cron giữ DB thức đến `11/12/2026` | P4 | `TODO` | — |
| `T-017` | Hoàn thiện Slide PDF (`<= 10 trang`) tại `deliverables/pitch-deck/` **(Cố định cho Chung kết 11/12!)** | P5 | `TODO` | Nhúng số liệu Eval thực tế từ Lane 1 |
| `T-018` | Quay & dựng Video Demo MP4 (`<= 3 phút`) quay sản phẩm chạy thật tại `deliverables/demo-video/` | P5 | `TODO` | Đúng cấu trúc: Hook VN -> Consumer Check -> Ops 3-Agent -> Policy Broadcast |
| `T-020` | Hoàn thiện đóng gói `.zip` sạch (`scripts/`) + test giải nén chạy lại từ đầu | P5 | `TODO` | — |
