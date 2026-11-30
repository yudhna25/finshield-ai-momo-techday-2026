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

## ADR-003: Core AI Architecture, Guardrails & Human-in-the-Loop Design
- **Status:** `ACCEPTED` *(chốt theo hiện trạng đã triển khai trên `main`, `2026-11-27`, Claude — Orchestrator; trước đó `PROPOSED`)*
- **Reference:** `docs/research/R02_tech_stack_cost_and_architecture_spike.md`, `docs/architecture/SHARED_CONTRACTS_DRAFT.md`, [Report Full-Project Review](./reports/20261127-0931_orchestrator_full-project-review.md) §4.4.
- **Decision (as-built):**
  1. **5 tầng Consumer Shield** (`src/lib/ai/consumer-agent.ts`):
     - **L1 Deterministic** (`src/lib/detectors/*`, `$0`, p95 < 1 ms): VietQR EMVCo + CRC, URL homograph/APK/thương hiệu, EXIF Software (metadata do client đọc từ ảnh) + ELA 8×8 phía server (`sharp`), dấu hiệu tâm lý 4 pha, che PII + HMAC-SHA256.
     - **L2 Threat KB**: 20 mẫu tổng hợp, xếp hạng token-overlap giống hệt giữa Supabase và in-memory (`T-025`).
     - **L3 DeepSeek JSON**: chỉ gọi khi cổng `needsModel` mở; output kiểm bằng Zod; text-only fallback (`ADR-007`).
     - **L4 Policy AST** (`src/lib/policy/*`): luật `BLOCK`/`REQUIRE_GUARDIAN` khớp sẽ quyết định ngay, không gọi LLM.
     - **L5 Realtime**: `postgres_changes` trên `policy_rules` cho Consumer; SSE server cho Ops; Broadcast riêng `guardian:<token>`, có polling dự phòng.
  2. **Guardrails:**
     - Mọi nội dung người dùng/ảnh/mẫu KB là *dữ liệu, không phải chỉ dẫn*.
     - `riskScore = max(L1, LLM, URL signals)`, nên **LLM chỉ được nâng rủi ro, không được hạ**.
     - PII trong văn bản được che trước khi gửi LLM; ảnh gửi nguyên bản và được công khai trong tài liệu.
     - Timeout 12 giây, `maxRetries = 0`; trần lượt gọi/ngày giữ bằng khoá chính `audit_logs`.
     - Lỗi provider hoặc JSON sai → verdict deterministic với sàn CAUTION.
  3. **Human-in-the-Loop Ops:**
     - 3 agent `FORENSICS_AGENT` → `MULE_GRAPH_AGENT` → `POLICY_DRAFTER_AGENT`, mỗi bước có fallback riêng.
     - Policy Drafter chỉ được chọn trong `choices` cho sẵn và qua `validatePolicyRule`; luôn tạo `DRAFT_BY_AI`.
     - Chỉ chuyên viên đã xác thực (cookie HMAC, passcode ở chế độ Supabase) mới duyệt/thu hồi, qua giao dịch nguyên tử `ops_decide_policy_tx` (khoá `FOR UPDATE` + audit + CONTAINED + TTL 6 giờ).
     - Luật `is_protected` không thể sửa hay thu hồi.

---

## ADR-004: Synthetic Dataset Schema, Provenance & Evaluation Benchmark
- **Status:** `ACCEPTED` *(chốt theo hiện trạng `2026-11-27`; phương pháp công bố số liệu được bổ sung bởi `ADR-007` §1)*
- **Reference:** `docs/research/R01_domain_vietnam_scam_and_ops.md`, `data/eval-cases.json`, `tests/evals/run-eval.ts`, `docs/research/EVAL_RESULTS.md`.
- **Decision (as-built):**
  1. **100% dữ liệu tổng hợp, không PII thật:**
     - Domain `.example` (RFC 2606), STK/BIN giả hoặc công khai (`data/napas-bins.json`), ngân hàng "DEMO Bank".
     - Ảnh mẫu sinh bằng mã (`tests/consumer/generate-samples.ts`).
     - Nguồn, phạm vi và căn cứ khai báo ở `README.md` §7.
  2. **Schema ca eval:** `{ id, request: AnalyzeRequest, expectedTypology, expectedRiskLevel, promptInjection?, split? }`. Trường `split` (`dev`/`holdout`) được thêm theo `ADR-007`.
  3. **Chỉ số & ngưỡng:**
     - Recall CRITICAL ≥ 90%.
     - FPR trên ca SAFE ≤ 5%.
     - p95 L1 < 250 ms.
     - Chống prompt injection 100%.
     - Bản nháp Ops hợp lệ 100%.
     - Báo cáo kèm tỷ lệ HIGH-cohort và chi phí trung bình.
  4. **Chế độ chạy:** `--mode=deterministic` (`$0`, CI) và `--mode=live` (DeepSeek thật, ghi `eval_runs`). **Số liệu công bố chỉ lấy từ `holdout` + `live`** (`ADR-007` §1).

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

---

## ADR-008: Phase 4c Upgrade Scope — Benchmark-driven Features & "Evidence Noir" Visual Layer
- **Status:** `ACCEPTED` *(Tier A — Team Lead duyệt `27/11/2026`; Tier B tuỳ thời gian; Tier C chỉ lộ trình)*
- **Date:** `2026-11-27`
- **Owner:** `Claude (Opus 5.5) — Orchestrator`
- **Reference:** [`docs/research/R03_benchmark_antiscam_and_ui_upgrade.md`](../docs/research/R03_benchmark_antiscam_and_ui_upgrade.md)
- **Context:** MoMo đã có Receiver Label, AI cảnh báo hành vi (khoảng 29.000 giao dịch/ngày, 99,5% dừng lại) và "Kiểm trước tin sau". BGK là lãnh đạo kỹ thuật/AI của MoMo. Benchmark Revolut, BioCatch, Starling, Google, CBA, Singapore và Awwwards (Orchid, Deceptive Security…) cho thấy khoảng trống FinShield có thể lấp: bằng chứng nội dung, trí tuệ cộng đồng riêng tư, chỉ số tác động, minh bạch AI.
- **Proposed decision:**
  1. Làm **Tier A** (A1 trí tuệ cộng đồng HMAC · A2 Scam Kill-Chain + câu hỏi cuộc gọi lên đầu · A3 Stop Rate KPI · A4 Trust Center/Model Card/`/status`/`security.txt` · A5 heatmap ELA phía client · A6 chế độ "Dễ đọc") trước Feature Freeze `01/12`. Tier B làm nếu còn thời gian; Tier C chỉ đưa vào lộ trình trên Slide.
  2. Giữ nguyên `src/shared/*` và migrations. Cho phép sửa có kiểm soát `src/components/shared/{ThemeProvider,Navbar}.tsx` và **thêm (additive-only)** lớp CSS `.fs-easy-read` vào `src/app/globals.css` cho A6.
  3. Không dùng thương hiệu MoMo; mọi số liệu tác động phải có nguồn hoặc ghi rõ "mô phỏng".

---

## ADR-009: UI Redesign trước Feature Freeze — phạm vi và rào chắn
- **Status:** `ACCEPTED` *(Team Lead chốt `27/11/2026` tối, phiên UI — xem "Quyết định đã chốt" bên dưới)*
- **Date:** `2026-11-27`
- **Owner:** `Claude (Opus 5.5) — Orchestrator` (chuẩn bị); phiên UI riêng thực hiện.
- **Reference:** [`docs/design/UI_REDESIGN_BRIEF.md`](../docs/design/UI_REDESIGN_BRIEF.md), ảnh hiện trạng [`docs/design/baseline-20261127/`](../docs/design/baseline-20261127/), R03 §5.
- **Context:** Tính năng đã đủ (Tier A + B live, live holdout HIGH 15/20), nhưng Team Lead đánh giá UI "còn xấu, chưa ấn tượng": bố cục form chung chung, phân cấp yếu, khoảnh khắc bằng chứng chưa được dàn dựng, navbar mobile chiếm 3 dòng.
- **Proposed decision:**
  1. Cho phép **viết lại lớp trình bày**: các file `.tsx` trong `src/app/**/page.tsx` (trừ `src/app/api/**`), `src/components/**/*.tsx`, CSS module, và **thay đổi (không chỉ thêm)** token/biến trong `src/app/globals.css`, `src/app/layout.tsx` (font).
  2. Giữ nguyên `src/shared/*`, migrations, `src/lib/**`, `src/app/api/**` và các module logic `.ts` trong `src/components/**` (danh sách ở Brief §3). Mọi hành vi sản phẩm ở Brief §3 là bất biến.
  3. Được sửa có chủ đích các test đọc mã nguồn UI (`zen-design-system`, `navbar-theme`, `easy-read`, `p2-quality-hardening` #11) để phản ánh thiết kế mới, giữ ý định kiểm tra (Dễ đọc, guardian sáng, reduced-motion, navbar không tràn ở 390 px).
  4. Thêm thư viện chuyển động chỉ khi ghi rõ tên/phiên bản ở đây và README; không làm `/` vượt ~200 kB First Load JS.
  5. Làm trên nhánh `feat/ui-redesign`; merge `--no-ff` và deploy **trước `01/12 18:00`**. Điểm khôi phục: tag `pre-ui-redesign-20261127`, deploy `dpl_2gdLqJvYJfxdfPeamiGMMrTEUnL9`.
- **Quyết định đã chốt (Team Lead, `27/11` tối, theo Brief §5):**
  1. **Đổi hẳn ngôn ngữ thiết kế** (thay ADR-006 ZEN Kaiz / "Evidence Noir"): thế giới **"Bằng chứng nổi khối" — phòng soi pháp y số dưới đèn UV, nền tối, bối cảnh công nghệ**. Vùng có dấu hiệu lừa đảo phát quang và dựng thành khối 3D; càng cao càng nguy hiểm; phanh 15 giây = khối "nguội" dần. Hướng do Claude đề xuất sau 3 lần bốc qua Impeccable; hợp đồng hướng ở `.impeccable/surfaces/src-app-consumer-page-tsx.md`; sự thật sản phẩm ở `PRODUCT.md`.
  2. **Phạm vi và thứ tự** theo Brief §5.2: `/` + màn kết quả → Navbar/mobile → `/story` → `/guardian` → `/ops` → `/developers` `/trust` `/status`.
  3. **Màu** (cặp "C · Đèn UV pháp y", chọn sau khi tham khảo Awwwards/Behance/Dribbble — tránh navy/cobalt và đen + xanh neon của ngành): nền carbon `#0A0A0B`, thương hiệu **chanh axit `#C6FF3D`** (hành động chính, vết bị lộ), **tím UV `#7B5CFF`** (tia quét, tiêu điểm). Màu rủi ro tách riêng: an toàn `#9BE7FF`, cảnh giác `#FFB23F`, nguy hiểm `#FF4040`. Bỏ magenta `#D82D8B`. `/guardian` vẫn nền sáng. **Chữ:** tiêu đề **Tektur** (góc vát kiểu thiết bị đo; Team Lead chọn sau khi so 6 font có đủ dấu tiếng Việt), thân bài **Be Vietnam Pro**, số đo **JetBrains Mono** — bỏ Inter/Bricolage.
  4. **Chuyển động: `gsap@3.15.1` là lõi + `animejs@4.5.0` cho minh hoạ** (Team Lead chốt khi duyệt mockup, `27/11` tối): GSAP lo timeline trang, chuyển cảnh, nhịp phán quyết, cuộn; anime.js lo minh hoạ hình ảnh (bàn soi nổi khối trên canvas, đồ thị SVG, đếm số). Bàn soi lượt đầu vẽ bằng canvas 2D (đã chứng minh trong mockup, nhẹ); **three.js hoãn**, chỉ thêm nếu còn thời gian và phải tải trễ để `/` không vượt ~200 kB First Load JS. Reduced-motion → khung tĩnh đã nổi sẵn. Cài với phiên bản cố định (`--save-exact`).
  5. **Mockup tất cả trang trước** (HTML trong `docs/design/mockups/`), duyệt xong mới code từng trang.
- **Consequences:** ADR-006 (ZEN Kaiz) bị thay bởi thế giới mới; `docs/design/DESIGN.md` viết sau khi build xong (theo quy trình Impeccable). Slide/Video (`T-017`, `T-018`) chụp UI mới nên làm sau khi merge.

---

## ADR-010: Khung FinShield ưu tiên điện thoại, bảng tin cộng đồng và trợ lý AI

- **Trạng thái:** ACCEPTED (28/11/2026)
- **Người duyệt:** Team Lead (yudhna25)
- **Nguồn quyết định:** [Spec nâng cấp, §2–§3 và §7.1](../docs/superpowers/specs/2026-11-28-mobile-community-assistant-upgrade-design.md)

### Bối cảnh

Team Lead chọn nâng cấp app Next.js hiện tại để người dùng mở một link là vào bảng tin cảnh báo. Chế độ Người dùng mặc định sáng, có tab Kiểm tra và nút quét QR giữa thanh điều hướng. Chế độ Chuyên viên mặc định tối, dùng lại passcode và cookie phiên hiện có. Trang Người thân duyệt luôn sáng và mở riêng. Giao diện tiếp tục theo DESIGN.md và lời thường.

Bảng tin dùng mã máy ngẫu nhiên lưu trên trình duyệt, băm bằng khoá HMAC hiện có ở máy chủ. Bài qua bước che thông tin trước khi công khai với nhãn Chưa xác minh. Bài đáng ngờ hoặc gặp lỗi kiểm duyệt chờ chuyên viên duyệt. Mỗi máy đồng tình một lần mỗi bài. Các bài đã xác minh được ưu tiên khi xếp hạng. Trợ lý AI dùng các luồng cố định, ưu tiên việc cần làm sau khi bị lừa và lấy thông tin liên hệ từ dữ liệu có nguồn chính thức.

### Quyết định

Mở giới hạn các tệp sau trong vùng đóng băng:

- `src/app/layout.tsx`
- `src/components/shared/*` cho khung app thay `Navbar.tsx`
- `src/shared/{types,schemas,db-interfaces,in-memory-repos,constants}.ts`
- Migration mới `supabase/migrations/004_community.sql`

`src/shared/constants.ts` đã được Orchestrator phê duyệt bổ sung vào phạm vi ADR-010 (28/11/2026) để thêm nhãn của `CHARITY_SCAM` trong bản đồ đầy đủ và bảy hằng số cộng đồng.

Bổ sung giao diện `CommunityRepo` trong `src/shared/db-interfaces.ts` (29/11/2026, vòng sửa Task 4): thêm lỗi miền `PostNotPublicError`, `CommentRateLimitError` cùng bốn phương thức đồng bộ hai kho in-memory/Supabase (`publishPost`, `listStagedPosts`, `countRecentDeviceComments`, `submitComment`) để bảo đảm đăng bài hai giai đoạn sau khi ghi cảnh báo Ops, hạn mức 10 bình luận/giờ/máy dùng chung giữa các tiến trình, tính nguyên tử của trả lời nhanh và chặn ghi lên bài không còn công khai ngay tại lớp lưu trữ (`supabase/migrations/004_community.sql`).

### Hệ quả

- Test Navbar và lựa chọn nền theo bề mặt cần theo khung mới. Luồng kiểm tra, phanh 15 giây, khoá mô phỏng 30 phút, Người thân duyệt, cổng Chuyên viên và API v1 tiếp tục tuân theo các hành vi đã chốt.
- Migration 004 tạo bốn bảng cộng đồng, dùng RLS và truy cập qua API máy chủ. `supabase/migrations/001_init.sql` giữ nguyên.
- Dữ liệu mẫu có nhãn Bài mẫu. Thông tin liên hệ chính thức được lấy từ dữ liệu có nguồn và ngày tra.

### Bổ sung (`2026-11-29`, T-048 Task 13)

- Thêm (không đổi giá trị cũ) `CHARITY_CHECK` vào `ScanChannel` (`src/shared/types.ts`) và `ScanChannelEnum` (`src/shared/schemas.ts`) cho chế độ "Quyên góp" ở `/kiem-tra`. `CommunityRepo` có thêm các phương thức của Task 4 (giới hạn bình luận theo máy, đăng bài hai bước, ghi bình luận kèm báo cáo trong một giao dịch) — xem `src/shared/db-interfaces.ts`.

### Bổ sung (`2026-11-29`, T-048 Task 14A và Task 9)

- `listVerifiedSince(sinceIso, limit)` chọn bài VERIFIED trong cửa sổ thời gian trước khi giới hạn, xếp theo số báo cáo giảm dần, thời điểm và ID ổn định; có cả repo in-memory và Supabase cùng test parity. Đã merge với Task 14A.
- Phê duyệt bổ sung `listCommentsForReview(limit)` cho API chuyên viên đã xác thực: PENDING_REVIEW trước VISIBLE, mới trước cũ và ổn định theo ID, loại HIDDEN. Task 9 đã merge; khi tích hợp giữ đủ cả hai phương thức trên trong hợp đồng và hai repo. Không mở phương thức này cho API người dùng.

### Bổ sung (29/11, Task9 vòng sửa1 đã merge)

- CommunityModerationInput/Result và CommunityReportBurst được bổ sung vào hợp đồng. `moderateWithAudit(input)` kiểm tra trạng thái nguồn và ghi quyết định cùng audit trong một giao dịch; stale decision trả conflict. `listReportBursts(sinceIso,limit)` tổng hợp tất cả report gần đây của bài công khai, kể cả VERIFIED, trước khi giới hạn100. Hai repo đồng bộ; RPC community_moderate_with_audit/community_list_report_bursts chỉ service_role gọi, nằm trong migration004 chưa áp dụng production.
- Task14Bfix1 được phép thêm phương thức/RPC đọc snapshot tóm tắt công khai nhất quán. Đầu ra AI là mã chủ đề trong tập đóng, ứng dụng dựng câu tiếng Việt; đổi cách diễn đạt tự do để thực thi yêu cầu không lộ tên/số liên hệ/URL. Endpoint tóm tắt tách khỏi đọc bình luận, có hạn mức và kiểm tra lại snapshot trước trả kết quả. Chi tiết chữ ký được chốt khi merge.

### Bổ sung (30/11, hợp nhất Task12 + Task14B)

- `PublicSummarySnapshot = { visibleCount: number; comments: PostComment[] }`; `readPublicSummarySnapshot(postId)` trả snapshot hoặc null khi bài không công khai. Một câu SQL STABLE đọc trạng thái bài, tổng số bình luận VISIBLE và tối đa50 nguồn mới nhất trong cùng MVCC snapshot; nguồn trả theo createdAt/id tăng dần. Không đưa bình luận chờ duyệt vào nguồn AI.
- Hợp nhất giữ đủ cả năm phương thức `listVerifiedSince`, `listCommentsForReview`, `moderateWithAudit`, `listReportBursts`, `readPublicSummarySnapshot` trong hợp đồng và cả hai repo. Xung đột chỉ ở các khối bổ sung; giữ cả type moderation lẫn snapshot, cả fake-RPC/test của hai nhánh.
- Migration004 chưa áp dụng production giữ một BEGIN/COMMIT, gồm RPC moderation+audit, burst và public-summary-snapshot; tất cả chỉ service_role execute. Không thay quyền trực tiếp anon/authenticated và không sửa migration001.
- Task12 dùng tuỳ chọn bổ sung `providerTextProjection` của consumer-agent: chỉ luồng trợ lý gửi nội dung/mẫu tham khảo đã lọc và giới hạn tới provider; raw evidence vẫn phục vụ kiểm tra deterministic. Các caller cũ không truyền option giữ đường xử lý cũ. Nhận diện credential trên raw trước các bước có thể xoá nhãn; chỉ output thuộc tập ứng dụng kiểm soát được đưa ra giao diện.
