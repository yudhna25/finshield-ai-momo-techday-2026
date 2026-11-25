# Architecture & Product Decision Records (ADR)

Mọi quyết định quan trọng về đề tài, kiến trúc, công nghệ và dữ liệu đều phải được ghi nhận tại đây. Agent không tự ý đảo ngược một ADR đã `ACCEPTED` nếu chưa thảo luận và ghi ADR thay thế (`SUPERSEDED`).

---

## ADR-000: Multi-Agent Workspace Governance & Usage-Failover Protocol
- **Status:** `ACCEPTED`
- **Date:** `2026-11-25`
- **Owner:** `Antigravity (Gemini 4 Neon) — Acting Orchestrator`
- **Decision:** Thiết lập `AGENTS.md` + `CLAUDE.md` + `GEMINI.md` + `.ai/` state/handoff/report protocol; cho phép Claude, Codex, Antigravity xoay vòng khi hết usage; giữ Gemini 4 Hydrogen cố định ở `Code Worker & Researcher`; Antigravity tạm giữ `Acting Orchestrator` từ `2026-11-25`.

---

## ADR-001: Contest Track, Target User & Solution Direction — Hybrid A + B (*FinShield AI*)
- **Status:** `ACCEPTED`
- **Date:** `2026-11-25`
- **Owners:** `Human Team (3 thành viên)` + `Antigravity (Acting Orchestrator)`
- **Context:** Đề thi có 2 vế nhân–quả (*AI thay đổi cách đội ngũ fintech làm việc* -> *qua đó thay đổi cách con người thanh toán, quản lý tài chính và tự bảo vệ mình*), cho phép một sản phẩm thuộc nhiều chủ đề. Đội có 3 thành viên + 4 AI Agents, thời gian build `~6 ngày` trước feature freeze.
- **Decision:** Chọn mô hình **Vòng lặp Khép kín 2 chiều (Closed-Loop Hybrid A + B)** với tên sản phẩm tạm gọi **FinShield AI**:
  1. **Phía Người dùng cuối (Hướng A — Chống lừa đảo × Trợ lý Thanh toán/Tài chính):** *Pre-Transfer AI Shield* (kiểm tra ảnh chụp chat/cuộc gọi, bill chuyển khoản giả, VietQR/URL trước khi chuyển tiền) + *Cognitive Cooling-Off 15s* + *1-Tap Family Guardian Co-Sign*.
  2. **Phía Đội ngũ Fintech (Hướng B — An ninh mạng × Chống lừa đảo × Future Workspace):** *Agentic Fintech Fraud & SecOps Investigation Workspace* (3-Agent Investigation Pipeline + Entity/Mule Graph + Deterministic Policy AST Gatekeeper với Human-in-the-Loop 1-Click Approval phát luật Realtime về Consumer Shield).
  3. **Bao phủ cả 3 chủ đề chính thức:** Chống lừa đảo, Trợ lý AI (Thanh toán & Tài chính), và An ninh mạng.
- **Consequences:** Không ôm đồm mua sắm/AppSec; dồn 100% lực vào 1 luồng khép kín sắc bén có thể demo trọn vẹn trong 3 phút.

---

## ADR-002: Tech Stack, AI Providers & Cloud Hosting Strategy (`$20` Budget, No AWS)
- **Status:** `PROPOSED` *(Chờ Human Team xác nhận để khóa chính thức)*
- **Date:** `2026-11-25`
- **Reference:** `docs/research/R02_tech_stack_cost_and_architecture_spike.md`
- **Proposed Decision:**
  1. **App & Hosting:** Monorepo **Next.js (App Router, TypeScript, Tailwind CSS)** deploy trên **Vercel Hobby (Free)** (`Fluid Compute maxDuration=300s`, SSE streaming). Nén ảnh client-side `< 1.5 MB` để tránh trần `4.5 MB` của Vercel.
  2. **Database & Realtime:** **Supabase Free** (`Postgres 500 MB` + `pgvector` + `Supabase Realtime` broadcast Policy -> Consumer). Thiết lập **Vercel Cron (`0 1 * * *`)** ping `/api/health` hàng ngày để ngăn Supabase pause sau 7 ngày không hoạt động (bảo vệ uptime tới `11/12/2026`).
  3. **AI Core & Budget (`~$20`):** Chính = **Google Gemini API** (`gemini-2.5-flash-lite` cho fast triage + `gemini-2.5-flash` cho multimodal & 3-agent ops; chi phí dự kiến cả mùa thi `$2–$5`). Dự phòng = `$5` **OpenAI `gpt-4o-mini` / `gpt-4.1-mini`** failover + Layer 1 deterministic fallback. Giữ `$5` Cloudflare ở trạng thái dự phòng (chưa cần mua ngay nếu chưa có custom domain).

---

## ADR-003: Core AI Architecture, Guardrails & Human-in-the-Loop Design *(DRAFTED -> Phase 2)*
- **Status:** `PROPOSED`
- **Target Lock:** `2026-11-26`
- **Reference:** `docs/research/R02_tech_stack_cost_and_architecture_spike.md` (Kiến trúc 5 tầng) & `docs/architecture/SHARED_CONTRACTS_DRAFT.md`.

---

## ADR-004: Synthetic Dataset Schema, Provenance & Evaluation Benchmark *(DRAFTED -> Phase 2)*
- **Status:** `PROPOSED`
- **Target Lock:** `2026-11-26`
- **Reference:** `docs/research/R01_domain_vietnam_scam_and_ops.md` (100% dữ liệu tổng hợp không PII thật, `60–100` eval cases).

---

## ADR-005: 3-Human × 4-AI Zero-Collision Swimlane Workflow
- **Status:** `ACCEPTED`
- **Date:** `2026-11-25`
- **Owner:** `Antigravity (Acting Orchestrator)` + `Human Team`
- **Decision:**
  1. Áp dụng mô hình **Contract-First + 3 Swimlanes độc lập** (`Lane 1: Core AI & Security`, `Lane 2: Consumer Shield`, `Lane 3: Ops Workspace, Infra & Deliverables`), quy định chi tiết tại `docs/architecture/TEAM_WORKFLOW.md`.
  2. Mỗi lane cập nhật trạng thái riêng tại `.ai/lanes/lane-{1,2,3}-*.md` để tránh merge conflict trên `.ai/STATE.md`.
  3. Toàn bộ Handoff & Report từ phiên thứ 2 trở đi đặt tên theo chuẩn `YYYYMMDD-HHMM_<lane>_<slug>.md` (không đánh số tuần tự `002`, `003` khi làm song song).
