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

## ADR-002: Tech Stack, AI Model (`DeepSeek-V4.1-Flash`), Phương án B & Hosting (`$20` Budget, No AWS)
- **Status:** `ACCEPTED`
- **Date:** `2026-11-25`
- **Owners:** `Human Team (yudhna25, Khanh, Dương)` + `Antigravity (Acting Orchestrator)`
- **Reference:** `docs/superpowers/specs/2026-11-25-finshield-ai-master-design.md`
- **Decision:**
  1. **Product Name & Identity:** **FinShield AI** — **Định vị 1** (Sản phẩm B2C thật cho Người dùng thanh toán số & Gia đình Việt Nam tại `/` & `/guardian/[token]`, nối tuyến sau với Cổng Điều tra Agentic `/ops`) triển khai theo **Phương án B** (mở thêm Public REST API `POST /api/v1/shield/check` & cổng `/developers`).
  2. **App & Hosting:** Monorepo **Next.js (App Router, TypeScript, Tailwind CSS)** deploy trên **Vercel Hobby (Free)** (`Fluid Compute maxDuration=300s`, SSE streaming). Ảnh `<= 1.5 MB / 1600px` truyền nguyên byte bảo toàn ELA; lớn hơn mới nén Canvas tránh trần `4.5 MB`.
  3. **Database & Realtime:** **Supabase Free** (`Postgres 500 MB`, `pg_trgm` + Full-Text Search `$0`, `Realtime` cho `scam_alerts`/`policy_rules`, và Server-Emitted Realtime Broadcast cho kênh riêng `guardian:${token}`). **Vercel Cron (`0 1 * * *`)** ping `/api/health` hàng ngày giữ DB thức và dọn luật thử nghiệm quá hạn `6 giờ`.
  4. **AI Core Model:** **DeepSeek-V4.1-Flash (`deepseek-flash`)** gọi trực tiếp **DeepSeek API chính chủ (`https://api.deepseek.com/v1`)** — Native Vision (đọc ảnh bill/chat/QR), `1M` context, tool calling, JSON mode, Prompt Caching (`$0.15–$0.30`/1M input, `$0.003–$0.006`/1M cache hit, `$0.60–$1.20`/1M output; dự toán toàn mùa thi `$1–$3` trong quỹ `$20`).
  5. **Phân công 3 Swimlanes:** Lane 1 (`AI & Core + API v1`) = **Khanh**; Lane 2 (`Consumer & Guardian UI + Product Guide`) = **Dương**; Lane 3 (`Ops Workspace + Developers Portal + Infra + Slide/Video`) = **Team Lead (`yudhna25`)**.
  6. **Private Repository:** `https://github.com/yudhna25/finshield-ai-momo-techday-2026` (**Private**, tuân thủ Điều 28.6 & Điều 31.3).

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

---

## ADR-006: World-Class Unified UI Architecture (ZEN Kaiz Token Grammar × Adaptive Dual-Surface)
- **Status:** `ACCEPTED`
- **Date:** `2026-11-26`
- **Owners:** `Human Team (Product & Design Review via /grill-me)` + `Antigravity (Acting Orchestrator & Lead Developer)`
- **Reference:** `docs/superpowers/specs/2026-11-26-worldclass-ui-zenkaiz-design.md` & `design-system/finshield-ai/MASTER.md`
- **Context:** Các bề mặt Consumer (`/`, `/guardian/[token]`), Ops (`/ops`), và Developers (`/developers`) đã hoàn thiện logic nhưng cần bước nhảy vọt về thẩm mỹ visual, khả năng giải thích bằng chứng AI (X-Ray ảnh bill/QR) và trải nghiệm chấm thi 3 phút của BGK. `src/app/{globals.css,layout.tsx}` và `src/components/shared/*` trước đây khóa theo Plan 0, cần quyết định chính thức để nâng cấp đồng bộ toàn hệ thống.
- **Decision:**
  1. **Mở khóa có kiểm soát Shared Shell** (`globals.css`, `layout.tsx`, `Navbar.tsx`, `BrandLogo.tsx`, `surface-theme.ts`) trên nhánh tích hợp riêng `feat/ui-zenkaiz-worldclass` để chuẩn hóa hệ semantic design tokens Light/Dark dựa trên kiến trúc **ZEN Kaiz Design System** (tự code mới 100%, khai báo minh bạch trong `README.md` mục 4).
  2. **Architectural Neutral-First + Surgical Brand Voltage:** Dùng nền Light `#F7F7F7/#FFFFFF` mặc định cho `/` và Carbon Obsidian Dark `#111111/#191919` mặc định cho `/ops`, `/developers`; tiết chế Magenta (`#D82D8B` / `#F263CA`) làm điểm nhấn chiến lược tách biệt hoàn toàn khỏi Đỏ nguy hiểm (`#E5532E` / `#FB6743`) và Xanh an toàn (`#059669` / `#3FAB53`); hỗ trợ chuyển Light/Dark trên Top Bar (riêng `/guardian/[token]` luôn khóa Light tương phản cao AAA).
  3. **Adaptive Dual-Geometry & Inter 3-Weight Discipline:** Consumer dùng `rounded` pill + `comfortable` (`48px` tap targets); Ops & Developers dùng `standard` (`8–12px`) + `compact` density; thống nhất `Inter` (`400/500/600`, tracking âm, `tabular-nums`) + `JetBrains Mono` + vật lý `.pressable` spring có `prefers-reduced-motion`.
  4. **Signature Breakthroughs:** Bổ sung `ReceiptForensicsOverlay` (`zen-scan` + `bboxZone`), Monzo-style interactive Cooling-Off 15s, Custom ReactFlow Entity Nodes + ZEN `MetricCard` sparklines/rings trên `/ops`, Split-Pane API Workbench có Partner UI Preview trên `/developers`, và Popover `? Trải nghiệm 3 phút` trên Glass Top Bar.
- **Consequences:** Bảo toàn 100% API contracts trong `src/shared/*`, DB migrations và toàn bộ unit test hiện có; bổ sung kiểm thử hồi quy UI và xác minh trực quan cả Desktop & Mobile trước khi merge.

---

## ADR-007: Phase 4 Decisions — Eval Holdout, Vision Fallback & Cooling-Off Trigger
- **Status:** `ACCEPTED`
- **Date:** `2026-11-27`
- **Owners:** `Human Team Lead (yudhna25 — tạm giữ cả 3 Lane)` duyệt đề xuất của `Claude (Opus 5.5) — Orchestrator`
- **Reference:** [Report Full-Project Review](./reports/20261127-0931_orchestrator_full-project-review.md) §4–§5, [Handoff](./handoffs/20261127-0931_orchestrator_full-project-review.md) §5.
- **Context:** Full-Project Review phát hiện số liệu eval hiện có không phản ánh đúng năng lực live (28/48 ca HIGH không bao giờ gọi LLM, các ca là mô tả ngôi thứ ba), giả định Vision của `deepseek-flash` (`ADR-002`) chưa được kiểm chứng, và Cooling-Off 15s tự bật che bằng chứng trong demo 3 phút của BGK.
- **Decision:**
  1. **Eval dev/holdout:** `data/eval-cases.json` có thêm trường `split` (`dev` | `holdout`). Lexicon Layer 1, prompt và ngưỡng chỉ được tinh chỉnh dựa trên `dev`. **Mọi con số đưa vào Slide/Video/README lấy từ `holdout` chạy `--mode=live`**, kèm chú thích phương pháp.
  2. **Vision fallback:** Giữ **DeepSeek** (`ADR-002` không đổi). Nếu API từ chối ảnh hoặc `DEEPSEEK_VISION_ENABLED=false`, client tự gọi lại **chỉ với văn bản**; ảnh vẫn được soi tại server bằng EXIF/ELA/QR (Layer 1). Không đổi sang model khác trong mùa thi.
  3. **Cooling-Off trigger:** Phanh nhận thức 15 giây **không tự bật khi có verdict**; chỉ bật khi người dùng bấm hành động "Tiếp tục chuyển" trên verdict rủi ro (CAUTION trở lên). BGK thấy bằng chứng/overlay ngay; phanh vẫn chặn đúng thời điểm định chuyển tiền.
- **Consequences:** `T-024` (eval + needsModel) phải thêm `split` và chạy cả 2 tập; `T-015A` triển khai fallback text-only trong `src/lib/ai/deepseek-client.ts` (không đổi contract); `T-032` đổi điểm kích hoạt Cooling-Off trong `src/components/shield/*` + `src/app/(consumer)/page.tsx` và cập nhật test `tests/consumer/cooling-off.test.ts` nếu ảnh hưởng.
