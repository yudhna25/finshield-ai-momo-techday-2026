# Sprint Backlog — MoMo Tech Contest 2026 (25/11 -> 03/12/2026)

Trạng thái: `TODO` | `IN_PROGRESS` | `BLOCKED` | `DONE` | `DROPPED`  
Swimlanes: `Shared` | `L1-Core` (M1) | `L2-Consumer` (M2) | `L3-Workspace` (M3)

---

## Phase 0: Workspace Bootstrap & Deep Topic Analysis (25/11)

| ID | Pri | Lane | Task | Owner | Status |
| :--- | :-: | :-: | :--- | :--- | :-: |
| `T-001` | P0 | `Shared` | Khởi tạo cấu trúc workspace đa-agent (`AGENTS.md`, `.ai/*`, `deliverables/*`, `git init`) | Antigravity *(Acting Orch)* | **DONE** |
| `T-002` | P0 | `Shared` | Thu thập nguyên bản `exam.json`, `content.json`, `the-le-cuoc-thi.pdf` & phân tích đề bài | Antigravity *(Acting Orch)* | **DONE** |

---

## Phase 1: Deep Research, Direction Lock & 3-Lane Setup (25/11 – 26/11)

| ID | Pri | Lane | Task | Owner | Status |
| :--- | :-: | :-: | :--- | :--- | :-: |
| `T-003` | P0 | `Shared` | Theo dõi email xác nhận đăng ký từ `techday@mservice.com.vn` (đội **HooCsGang** đã nhận mail xác nhận `26/11/2026`) | Human *(Team Leader)* | **DONE** |
| `T-004` | P0 | `L1-Core` | Nghiên cứu bối cảnh lừa đảo VN (`R01`): số liệu A05/NCA 2024–2026, 6 kịch bản scam, khoảng trống giải pháp, quy chuẩn synthetic data | Antigravity + M1/Hydrogen | **DONE** *(Baseline)* |
| `T-005` | P0 | `L1-Core` | Đánh giá hạ tầng Vercel/Supabase Free + thiết kế AI Core 5 tầng + ngân sách Gemini 2.5 Flash/Flash-Lite (`R02`) | Antigravity + Codex/M1 | **DONE** *(Proposal)* |
| `T-006` | P0 | `Shared` | Thiết lập quy trình 3 thành viên × 4 AI không đè file (`TEAM_WORKFLOW.md`), khóa **`ADR-001`..`ADR-005`**, viết 4 Specs & 4 Implementation Plans | Antigravity + Human Team | **DONE** |

---

## Phase 2: Shared Contracts Freeze, Infra & Vertical Slice (26/11 – 27/11)

| ID | Pri | Lane | Task | Owner | Status |
| :--- | :-: | :-: | :--- | :--- | :-: |
| `T-007` | P0 | `Shared` | **Plan 0:** Chốt & code `src/shared/{types,constants,schemas,db-interfaces,in-memory-repos,mocks}.ts`, `supabase/migrations/001_init.sql`, Dual-Surface Shell (`Navbar`, `layout.tsx`), scaffold Next.js 15 + `vercel.json` Cron `/api/health` | Antigravity *(Acting Orch)* | **DONE** *(Merged & pushed to `origin/main`, 26/26 tests PASS)* |
| `T-007C` | P0 | `L3-Workspace` | Tạo Private GitHub Repo (**DONE**), lập Supabase Project (chạy `001_init.sql` 8 bảng + Realtime + `pg_trgm`) & nối Vercel Hobby | M3 + Antigravity | **DONE** *(Supabase: 3 migration + 22/22 kiểm tra RLS/seed/RPC `27/11`; Vercel thuộc `T-014`)* |
| `T-008` | P0 | `L1-Core` | Sinh `82` test cases tổng hợp (`data/eval-cases.json`) + `data/scam-patterns-seed.json` + `data/napas-bins.json` (100% synthetic, không PII thật) | M1 + Hydrogen | **DONE** *(Merged `main`)* |
| `T-009` | P0 | `L2-Consumer` | Dựng khung UI Consumer Shield (`/`) + nén ảnh client `< 1.5 MB` + nối mock contract chạy Vertical Slice | M2 + Antigravity | **DONE** *(Merged `main`)* |

---

## Phase 3: Parallel Build Across 3 Swimlanes (27/11 – 30/11)

| ID | Pri | Lane | Task | Owner | Status |
| :--- | :-: | :-: | :--- | :--- | :-: |
| `T-010A` | P0 | `L1-Core` | Code Layer 1 Deterministic Forensics (VietQR EMVCo, URL homograph, Image ELA/EXIF, Cue scorer, PII Masker) | M1 + Codex | **DONE** *(Merged `main`)* |
| `T-010B` | P0 | `L1-Core` | Code Layer 2–4 (DeepSeek-V4.1-Flash streaming, FTS/`pg_trgm` RAG, Policy AST Engine, 3-Agent Ops Pipeline, `POST /api/v1/shield/check`) | M1 + Codex | **DONE** *(Merged `main`)* |
| `T-011A` | P0 | `L2-Consumer` | Code **1-Click Judge Demo Scenarios** + nhập tự do (ảnh bill, QR/URL, đoạn chat) + `ReceiptForensicsOverlay` | M2 + Antigravity | **DONE** *(Merged `main`)* |
| `T-011B` | P0 | `L2-Consumer` | Code Streaming Explainability UI + **Cognitive Cooling-Off 15s** + **Family Guardian Co-Sign & Quick Nudges** + Realtime Policy Banner + Private Broadcast JWT | M2 + Antigravity | **DONE** *(Merged `main`)* |
| `T-011C` | P0 | `L3-Workspace` | Ops Dashboard, Batch CSV strict, PII redaction (lọc sạch legacy signals + không băm PII khi thiếu khóa live DB) & SSE upstream readiness + `watchOpsWorkspace`. **DONE (100% phạm vi Lane 3)**. | M3 + Antigravity | **DONE** *(Lane 3 scope)* |
| `T-011D` | P0 | `L3-Workspace` | Duyệt luật, RPC ACLs (`service_role`), cô lập tuyệt đối `DEMO` khỏi live DB, conditional `UPDATE` chống race `CONTAINED`, ẩn seed eval `eval-seed-01`, Guardian TTL & JWT. **DONE (100% phạm vi Lane 3)**. | M3 + Antigravity | **DONE** *(Lane 3 scope)* |
| `T-011R` | P0 | `L3-Workspace` | Review độc lập Plan 3 và kiểm thử snapshot `5471652`. [Kết quả và phát hiện](./reports/20261126-1453_workspace_plan3-independent-review.md) | Codex | **DONE** |
| `T-011V` | P0 | `L3-Workspace` | Kiểm chứng bản sửa Gemini 4 Neon tại `6c0c797` bằng Vitest, PostgreSQL local, Chrome và ZIP build. [Kết quả kiểm chứng](./reports/20261126-1541_workspace_plan3-fixes-recheck.md) | Codex | **DONE** |
| `T-011W` | P0 | `L3-Workspace` | Triển khai bản sửa cho 11 mục từ báo cáo `20261126-1541`. [Báo cáo triển khai](./reports/20261126-1607_workspace_plan3-recheck-resolved.md) | Antigravity | **DONE** |
| `T-011X` | P0 | `L3-Workspace` | Kiểm chứng bản sửa tại `b03dca7` với Vitest, PostgreSQL, Chrome và ZIP. [Kết quả và phát hiện](./reports/20261126-1615_workspace_plan3-final-recheck.md) | Codex | **DONE** |
| `T-011Y` | P0 | `L3-Workspace` | Tiếp quản failover Codex, đóng sạch 7/7 mục báo cáo `20261126-1615` (`130/130` test PASS, `-VerifyBuild` PASS) & chứng minh tích hợp Lane 2+3. [Báo cáo hoàn tất](./reports/20261126-1758_workspace_codex-failover-complete.md) | Antigravity *(Acting Lead Eng)* | **DONE** |
| `T-011U` | P0 | `Shared` | **ADR-006 World-Class UI/UX Redesign (ZEN Kaiz Architecture):** Nâng cấp đồng bộ cả 4 bề mặt (`/`, `/guardian/[token]`, `/ops`, `/developers`) + `ReceiptForensicsOverlay` + Custom Graph Nodes + Split API Workbench + `design-system/finshield-ai/MASTER.md` | Antigravity *(Acting Orch + Lead Dev)* | **DONE** *(Merged `main`)* |
| `T-012` | P0 | `L2+L3` | Tạo bộ ảnh demo tổng hợp sạch (`public/samples/*`: bill JPEG đa thế hệ + EXIF, chat mẫu, QR thật) & kịch bản simulator | M2 + M3 | **DONE** *(Merged `main`)* |
| `T-013` | P1 | `L1-Core` | Fallback tự động khi LLM timeout/rate-limit + bảo vệ hạn mức ngày qua `audit_logs` để 0% downtime khi BGK chấm | M1 + Codex | **DONE** *(Merged `main`)* |

---

## Phase 4: Production Deploy, Evals & Feature Freeze (01/12)

| ID | Pri | Lane | Task | Owner | Status |
| :--- | :-: | :-: | :--- | :--- | :-: |
| `T-014` | P0 | `L3-Workspace` | Deploy Production lên Vercel HTTPS (region `sin1`) + test mở ẩn danh + verify Cron ping Supabase hàng ngày — checklist env tại [handoff 0931 §4.1](./handoffs/20261127-0931_orchestrator_full-project-review.md) | Claude *(Orch, qua Vercel MCP)* + Team Lead *(dán secrets)* | **DONE** *(Production **https://finshield-ai-phi.vercel.app** — `dpl_B54NnVCBagWtSrNws6isaEWCbpAY` @ `50cc3ed`, READY 65 s; health `ok`/`supabase`/`warnings: []`; truy cập ẩn danh 200; e2e production 17/17. Còn kiểm tra Cron trên dashboard)* |
| `T-014A` | P0 | `L3-Workspace` | **Deploy gate (P0-1, P0-3):** `/api/health` trả 503 khi `VERCEL_ENV=production` mà `dbMode=in-memory` + smoke assert `dbMode: supabase`; xác minh legacy `anon`/`service_role`/JWT secret Supabase; kế hoạch Freeze-mode (Ignored Build Step `exit 0` + branch protection) sẵn sàng cho `T-023` | Claude *(Orch)* — code gate; Team Lead — Supabase legacy keys | **DONE** *(health gate + region `sin1` xác minh trên production `27/11`; Freeze-mode để `T-023`)* |
| `T-015A` | P0 | `L1-Core` | **Kiểm chứng DeepSeek (P0-2):** chạy `tests/evals/smoke-deepseek.ts` ngay khi có Supabase (cần cho quota) → xác nhận model id `deepseek-flash` + Vision; nếu Vision bị từ chối: cờ `DEEPSEEK_VISION_ENABLED` + retry text-only (đã chốt `ADR-007` §2) | Claude *(code fallback + smoke 2 bước)*; Team Lead chạy smoke khi có key | **DONE** *(smoke thật `27/11`: `deepseek-flash` văn bản OK + **Vision OK** → giữ `DEEPSEEK_VISION_ENABLED=true`)* |
| `T-015` | P0 | `L1-Core` | Chạy bộ Eval Benchmark (`tests/evals/`) xuất số liệu Recall, FPR, Latency, Cost làm dẫn chứng cho Slide & Video — **chỉ chốt số trên tập holdout sau `T-024`/`T-025`** (dự báo code hiện tại: HIGH-cohort ≤ 20/48) | M1 + Hydrogen | **DONE** *(live holdout `27/11 12:27`: CRITICAL 6/6, FPR 0/17, HIGH 14/20 = 70%, injection 4/4 (không APK 2/2), Ops drafts 6/6, ~11 VND/ca; ghi `eval_runs` Supabase + `docs/research/EVAL_RESULTS.md`)* |
| `T-016` | P0 | `Shared` | Feature Freeze cuối ngày `01/12` & Smoke Test toàn bộ vòng lặp khép kín Consumer <-> Ops trên bản deployed (kịch bản 8 bước tại handoff 0931 §4.1) | Cả 3 thành viên | `TODO` *(30/11 15:30: production `dpl_9tWZx9…` @ `f2d55eb`, smoke chỉ đọc 375/1366 PASS; còn phần đăng nhập ops, ghi dữ liệu, điện thoại thật — Team Lead)* |

### Phase 4b: P1/P2 Hardening từ Full-Project Review `20261127-0931` (28/11 – 01/12)

> Nguồn: [Report Full-Project Review](./reports/20261127-0931_orchestrator_full-project-review.md). Quyết định nền: `ADR-007`. **Từ `27/11 09:48` Team Lead (yudhna25) tạm giữ cả 3 Lane**; phân công AI & phạm vi file theo [handoff dispatch 0948](./handoffs/20261127-0948_orchestrator_parallel-p1-dispatch.md) (mỗi agent một worktree/nhánh, Orchestrator review chéo & merge).

| ID | Pri | Lane | Task | Owner | Status |
| :--- | :-: | :-: | :--- | :--- | :-: |
| `T-024` | P1 | `L1-Core` | **P1-1 HIGH-cohort:** mở cổng `needsModel`, bổ sung lexicon L1 và đánh giá trên 108 ca tổng hợp ngôi thứ nhất, gồm 10 ảnh biên lai, 42 ca SAFE, 4 ca injection không APK và hai tập phân tầng | Codex *(Lead Eng)* + Hydrogen — `feat/p4-codex-ai-eval` | **DONE** *(merged `b610de1`: 108 ca dev/holdout, 42 SAFE, 10 ảnh biên lai, cổng LLM + lexicon)* |
| `T-025` | P1 | `L3-Workspace` | **P1-2 Threat KB parity:** `patterns-repo.ts` xếp hạng 20 mẫu trong TS giống in-memory (bỏ phụ thuộc `websearch_to_tsquery` AND) + test parity | Claude *(Orch)* — `feat/p4-orchestrator-infra-hardening` | **DONE** *(merged `main @ cc4b1b2`, pushed)* |
| `T-026` | P1 | `L2-Consumer` | **P1-3 Ảnh bill mẫu:** sinh lại `sample-bill-tampered.jpg` để ELA ≥ 65 tại vùng số tiền (hiện 2/100) + test bắt buộc `img-ela-anomaly` + `bboxZone` | Antigravity *(Lead Dev)* — `feat/p4-antigravity-consumer-ux` | **DONE** *(merged `e4d4afb`; ELA 75/100 + `img-ela-anomaly` + bbox — Claude kiểm chứng độc lập)* |
| `T-027` | P1 | `L3-Workspace` | **P1-4 Dev in-memory:** cache repos + `ops-events` trên `globalThis` (hiện `npm run dev` → Guardian/Report 404) | Claude *(Orch)* — `feat/p4-orchestrator-infra-hardening` | **DONE** *(merged `main @ cc4b1b2`, pushed)* |
| `T-028` | P1 | `L1+L2` | **P1-6 Chống rút cạn quota AI:** rate-limit theo IP cho `/api/shield/analyze` và `/api/ops/investigate`, dùng chung module với API v1. Orchestrator xem xét nâng `DEEPSEEK_DAILY_CALL_CAP` ở môi trường deploy | Codex *(Lead Eng)* — `feat/p4-codex-ai-eval` | **DONE** *(merged `b610de1`: analyze 10/phút, investigate 6/phút theo IP; giữ cap 400/ngày)* |
| `T-029` | P1 | `L3-Workspace` | **P1-7 Uptime Hobby:** đóng `EventSource` `/ops` khi tab ẩn, mở lại khi hiện + theo dõi Vercel Usage hằng ngày | Claude *(Orch)* — `feat/p4-orchestrator-infra-hardening` | **DONE** *(merged `main @ cc4b1b2`, pushed)* |
| `T-030` | P1 | `L1+L2` | **P1-8 Hiển thị chiều sâu AI:** `reasonVi` → signal `VISION_AI` (không đụng `src/shared`), thời lượng thực từng tầng, log lý do fallback & lọc điều kiện Policy Drafter, bảo toàn số tiền, ước lượng tác động từ cảnh báo lịch sử, khối "AI giải thích" + nhãn chặn luật 0đ | Codex *(backend)* + Antigravity *(UI)* | **DONE** *(UI merged `e4d4afb`; backend merged cùng nhánh Codex — chờ xác minh live trên production)* |
| `T-031` | P1 | `Shared` | **P1-9 Quản trị & khai báo:** chốt `ADR-003`/`ADR-004` theo hiện trạng; README bỏ `pgvector`, khai báo font Inter/JetBrains Mono (OFL-1.1) & ảnh `public/samples/*` | Orchestrator *(Claude)* | **DONE** *(ADR-003/004 ACCEPTED, README §2/§5/§7; merged & pushed)* |
| `T-034` | P1 | `L1-Core` | **🔴 DeepSeek reasoning tokens làm cắt JSON:** `deepseek-flash` dùng 394–724 `reasoning_tokens` tính vào `max_tokens ≤ 900` → JSON cụt (2/3 lần) → Ops agents & Consumer rơi fallback. Nâng trần token, bắt `finish_reason=length`, xét tham số tắt thinking, kiểm timeout | Claude *(Orch, `deepseek-client.ts`)* | **DONE** *(`completionTokenBudget` = phần hiển thị + 2.000 token suy luận, trần 4.096; `finish_reason=length` → `ModelOutputTruncatedError` + log; API thật 6/6 OK, tối đa 4,5 s, 12–21 VND/lần — trước đó 2/3 lần cắt JSON)* |
| `T-032` | P2 | `L2-Consumer` | **Navbar tràn ngang 640–901 px (cho phép sửa `Navbar.tsx` theo ADR-006 §1)** + nhãn passcode `/ops` + định dạng chi phí AI + UX polish: hành động riêng cho `RECEIPT_CHECK`, Cooling-Off chỉ bật khi bấm "Tiếp tục chuyển", điền sẵn tên Guardian cho preset, sửa cuộn ngang ~800px | Antigravity *(Lead Dev)* — gồm `ADR-007` §3 Cooling-Off | **DONE** *(merged `e4d4afb`: Cooling-Off khi bấm "Tiếp tục chuyển", CTA RECEIPT_CHECK, tên Guardian điền sẵn, Navbar không tràn 375–1366 px, chi phí làm tròn, copy `/ops`)* |
| `T-033` | P2 | `L1+L3` | Hardening polish: đọc EXIF phía server, persist khi client ngắt giữa `investigate`, `CRON_SECRET`, thứ tự rate-limit API v1, nút Reset demo, ghi chú quyền riêng tư (Nghị định 13) cho Q&A | M1 + M3 | `TODO` |

---

### Phase 4c: Benchmark-driven Upgrades (`ADR-008` ACCEPTED — Tier A, dispatch [20261127-1310](./handoffs/20261127-1310_orchestrator_phase4c-dispatch.md))

> Nguồn: [R03 Benchmark & UI Upgrade](../docs/research/R03_benchmark_antiscam_and_ui_upgrade.md). Trạng thái `PROPOSED` cho tới khi Team Lead chọn Tier.

| ID | Pri | Lane | Task | Owner đề xuất | Status |
| :--- | :-: | :-: | :--- | :--- | :-: |
| `T-035` | P1 | `L1+L2` | **A1** Trí tuệ cộng đồng giữ riêng tư (cụm N cảnh báo theo `recipientAccountHash`) trên verdict | Codex + Antigravity | **DONE** *(A1 merged `8f26272`+`5d5ad17` (evidence-only, không cộng điểm))* |
| `T-036` | P1 | `L2` | **A2** Thanh Scam Kill-Chain 4 pha + câu hỏi "đang nghe điện thoại?" lên đầu form | Antigravity | **DONE** *(A2 merged `5d5ad17`)* |
| `T-037` | P1 | `L1+L3` | **A3** Stop Rate KPI (audit khi người dùng chọn dừng/tiếp tục) trên `/ops` | Codex + Antigravity | **DONE** *(A3 merged `8f26272`+`5d5ad17`)* |
| `T-038` | P1 | `Shared` | **A4** Trust Center + AI Model Card + `/status` + `security.txt` | Claude + Antigravity | **DONE** *(Claude: `/trust` Trust Center + AI Model Card, `/status`, `/.well-known/security.txt`, link từ `/developers`)* |
| `T-039` | P1 | `L2` | **A5** Heatmap ELA X-Ray phía client (canvas) | Antigravity | **DONE** *(A5 merged `5d5ad17` (heatmap 192 ô))* |
| `T-040` | P1 | `Shared` | **A6** Chế độ "Dễ đọc" cho người lớn tuổi (ThemeProvider) | Antigravity | **DONE** *(A6 merged `5d5ad17`)* |
| `T-041` | P2 | `Shared` | **Tier B:** B1 `/story` scrollytelling · B2 preset lừa đảo mua bán online · B3 luật mẫu theo NHNN 2345 + "SIMO-ready" · B4 Shield Pulse · B5 Khoá an toàn 30 phút (mô phỏng) | Antigravity + Codex | `DONE` (`27/11 14:10`, live holdout HIGH 15/20 — [closeout](./handoffs/20261127-1410_orchestrator_tier-b-closeout.md)) |
| `T-042` | P0 | `Shared` | **Làm lại UI** theo [Brief](../docs/design/UI_REDESIGN_BRIEF.md) + `ADR-009` (PROPOSED): chốt hướng thị giác → `DESIGN.md` → `/` + màn kết quả → Navbar/mobile → `/story` → `/guardian` → `/ops` → `/developers` `/trust` `/status`; merge + deploy trước `01/12 18:00` | Phiên UI riêng (Claude) | `DONE` *(28/11 13:45: finish review `ship`, DESIGN.md, production `dpl_4nd2uqHQwTxXyqa5A9ZSY69KTK7i` @ `341a014`; còn: Team Lead chạy bước tour `/ops` — xem [handoff](./handoffs/20261128-1345_orchestrator_ui-finish-review-designmd.md))* |
| `T-043` | P0 | `Shared` | **Lời thường + hiệu năng** (Team Lead 28/11: "nhiều thuật ngữ, khá lag"): viết lại chữ màn người dùng cho sinh viên/người lớn tuổi qua `plain-copy.ts`; tối ưu bàn soi & tách tải màn kết quả | Claude | `DONE` *(28/11 15:15: `666add8`, production `dpl_3D1Mxjd9SVMopqK9iXZagVpZ7mCa` — xem [handoff](./handoffs/20261128-1515_orchestrator_plain-language-perf.md))* |
| `T-044` | P1 | `Shared` | **Lời thường cho `/story` & `/trust`**: 5 chương qua lớp `story-plain.ts` (không sửa `story-chapters.ts`); `/trust` → "Trang minh bạch" + bảng thuật ngữ thu gọn cho BGK; đổi link "Trust Center" toàn site | Claude | `DONE` *(28/11 20:15: `d03af16`, production `dpl_ByagQuCzxx5tqmx2W7ec7W5EhrLk` — xem [handoff](./handoffs/20261128-2015_orchestrator_plain-story-trust.md))* |
| `T-045` | P2 | `Shared` | **Thử rust-anything** (Team Lead 28/11): profile `npm run eval`, port `decodeQrFromImageBase64` sang Rust tới khi `gate` pass; đọc lại đề + cách chấm; tư vấn 2 hướng đi | Claude | `DONE` *(28/11 21:05: nhánh `exp/rust-anything @ d111427`, gate PASS 229/229, 1,8×; chưa `enable`, không merge — xem [handoff](./handoffs/20261128-2105_orchestrator_rust-anything-and-direction.md))* |
| `T-046` | P1 | `L2-Consumer` | **Quét QR bằng camera** trên web (`getUserMedia` + `BarcodeDetector`, dự phòng `jsQR`) đưa vào luồng kiểm tra sẵn có — = Task 6 của `T-048` | Antigravity | **DONE** *(Merged `main @ 780d37c`)* |
| `T-047` | P1 | `L1+L2` | **Trợ lý "Tôi vừa bị lừa"**: AI cá nhân hoá việc cần làm ngay (ngân hàng, công an, lưu bằng chứng, cảnh giác lừa lần 2) + tạo sẵn báo cáo gửi `/ops`; số điện thoại/cổng trình báo kiểm tra từ nguồn chính thức — = Task 10–12 của `T-048` | Codex trực tiếp | `DONE` *(30/11 15:30 trên production; QA-U1 đã sửa, phục hồi chạy không cần AI)* |
| `T-048` | P0 | `Shared` | **Nâng cấp mobile: khung app 2 chế độ + cộng đồng chống lừa đảo + trợ lý AI + quyên góp** theo [spec](../docs/superpowers/specs/2026-11-28-mobile-community-assistant-upgrade-design.md) (APPROVED 28/11) và [plan 15 task](../docs/superpowers/plans/2026-11-28-mobile-community-assistant-upgrade.md); lịch `29/11`–`01/12`, thứ tự cắt ở spec §2.18 | Codex trực tiếp *(không gọi agent theo Team Lead)* | `DONE` *(30/11 15:30: migration 004 + 12 bài mẫu trên Supabase, production `dpl_9tWZx9cM5ZdiA57S4aChVzs8snse` @ `f2d55eb`; 88 file/1088 test; xem report 1530)* |
| `T-049` | P1 | `Shared` | **Logo + nâng cấp thiết kế + sửa UI mobile (Team Lead 30/11):** 3 concept logo, 3 hướng redesign, sửa tràn ngang/tràn thẻ/nút quá to. [Report](./reports/20261130-1610_orchestrator_logo-redesign-ui-fixes.md) | Claude *(PM + UX/UI)* | `DONE` *(01/12: logo Nếp lật, redesign đen trắng, review bước 3, sửa lỗi video iPhone; production `dpl_AHMupQnTruyd74iGzQT7uQQEcGBB` @ `79a3676`; còn thử iPhone thật)* |

---

## Phase 5: Deliverables Production (02/12)

| ID | Pri | Lane | Task | Owner | Status |
| :--- | :-: | :-: | :--- | :--- | :-: |
| `T-017` | P0 | `L3-Workspace` | Biên soạn Slide PDF (`<= 10 trang`) trong `deliverables/pitch-deck/` — **Cố định cho Chung kết 11/12!** | M3 + Orchestrator | **DONE** *(Team Lead đã chọn v3.3 để đưa lên GitHub. PDF 10 trang và HTML có hiệu ứng. [PR #6](https://github.com/yudhna25/finshield-ai-momo-techday-2026/pull/6) · [Báo cáo](./reports/20261202-2114_workspace_publish-finshield.md))* |
| `T-018` | P0 | `L3-Workspace` | Quay & dựng Video Demo MP4 (`<= 3 phút`) sản phẩm chạy thật tại `deliverables/demo-video/` | M3 + cả đội | `IN_PROGRESS` *(02/12 22:40: kịch bản 10 cảnh 2:55 viết lại theo bản live, chờ quay. Xem [báo cáo](./reports/20261202-2240_orchestrator_submission-audit-guide-video.md))* |
| `T-019` | P0 | `L2-Consumer` | Soạn Hướng dẫn sử dụng (`PDF <= 1 trang A4`) tại `deliverables/product-guide/` (02/12 22:40: làm lại từ mẫu HTML có QR, ảnh, 9 bước; PDF 1 trang đã xuất với link production. Xem [báo cáo](./reports/20261202-2240_orchestrator_submission-audit-guide-video.md)) | M2 + Antigravity + Orchestrator | **REVIEW** |
| `T-020` | P0 | `Shared` | Hoàn thiện `README.md` (cách chạy **2 chế độ in-memory/Supabase**, bảng env, thứ tự migration, eval, passcode Ops — P1-5) + 4 bảng khai báo compliance & script đóng gói `.zip` sạch | Orchestrator + M3 | `IN_PROGRESS` *(01/12: README viết lại gọn 28 KB → 11,6 KB, giữ đủ 4 bảng khai báo + cách chạy 2 chế độ. 01/12 18:30: `package-submission.ps1` AUDIT PASSED 514 file / 0 vi phạm sau khi loại `.ai/`, `.impeccable/`, moodboard; PDF Hướng dẫn 1 trang A4, đã thay passcode, link bấm được. 02/12: ZIP mới 561 tệp, qua kiểm toán và giải nén. Còn build sạch từ ZIP.)* |
| `T-050` | P1 | `L2-Consumer` | Việt hóa lỗi PR #5, kiểm tra 10 ảnh/lượt và trợ lý đáp theo ngữ cảnh | Codex | **DONE** *(`c7b1815` trên `main`, production READY qua [`6975658`](https://vercel.com/duys-projects-52841bf0/finshield-ai/FWoV3hymsDev5X8Kn3LpKPbN9yKV))* |

---

## Phase 6: Final Audit, Submit & Hard Freeze (03/12)

| ID | Pri | Lane | Task | Owner | Status |
| :--- | :-: | :-: | :--- | :--- | :-: |
| `T-021` | P0 | `Shared` | **Dọn dữ liệu thử trên Supabase production (cảnh báo/luật REVOKED/hồ sơ điều tra từ các lượt e2e)** + Kiểm toán tuân thủ toàn diện (`RULES_COMPLIANCE.md` & `deliverables/README.md`) + test giải nén `.zip` sạch | Orchestrator + Codex | `IN_PROGRESS` *(01/12 18:30: 5 bài thử không nhãn Bài mẫu đã xóa — DB còn 0 bài ngoài seed; không còn luật nháp thử (4 luật ACTIVE đều seed 27/11). 18:30: 78 cảnh báo `NEW` test sao lưu `backup.scam_alerts_test_20261201` rồi xóa, hàng đợi còn 4 cảnh báo mẫu. Còn: kiểm toán compliance)* |
| `T-022` | P0 | `Shared` | Trưởng nhóm nộp đủ 4 thành phần lên Google Form trước `18:00 03/12` (hard limit `23:59:59 03/12`) | Human *(Team Leader)* | `TODO` |
| `T-023` | P0 | `Shared` | Kích hoạt **Freeze Mode** ngay sau khi nộp (Vercel Ignored Build Step `exit 0`/ngắt Git + branch protection `main`, ghi deployment id) & theo dõi uptime/usage tới hết `11/12/2026` | M3 + Orchestrator | `TODO` |
