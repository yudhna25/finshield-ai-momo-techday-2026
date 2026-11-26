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
| `T-007C` | P0 | `L3-Workspace` | Tạo Private GitHub Repo (**DONE**), lập Supabase Project (chạy `001_init.sql` 8 bảng + Realtime + `pg_trgm`) & nối Vercel Hobby | M3 + Antigravity | `IN_PROGRESS` *(Private Repo DONE; còn Supabase & Vercel)* |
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
| `T-014` | P0 | `L3-Workspace` | Deploy Production lên Vercel HTTPS + test mở ẩn danh + verify Cron ping Supabase hàng ngày | M3 + Codex | `TODO` |
| `T-015` | P0 | `L1-Core` | Chạy bộ Eval Benchmark (`tests/evals/`) xuất số liệu Recall, FPR, Latency, Cost làm dẫn chứng cho Slide & Video | M1 + Hydrogen | `IN_PROGRESS` *(Deterministic 82-case baseline DONE; chờ live DeepSeek run)* |
| `T-016` | P0 | `Shared` | Feature Freeze cuối ngày `01/12` & Smoke Test toàn bộ vòng lặp khép kín Consumer <-> Ops trên bản deployed | Cả 3 thành viên | `TODO` |

---

## Phase 5: Deliverables Production (02/12)

| ID | Pri | Lane | Task | Owner | Status |
| :--- | :-: | :-: | :--- | :--- | :-: |
| `T-017` | P0 | `L3-Workspace` | Biên soạn Slide PDF (`<= 10 trang`) trong `deliverables/pitch-deck/` — **Cố định cho Chung kết 11/12!** | M3 + Orchestrator | `TODO` |
| `T-018` | P0 | `L3-Workspace` | Quay & dựng Video Demo MP4 (`<= 3 phút`) sản phẩm chạy thật tại `deliverables/demo-video/` | M3 + cả đội | `TODO` |
| `T-019` | P0 | `L2-Consumer` | Soạn Hướng dẫn sử dụng (`PDF <= 1 trang A4`) tại `deliverables/product-guide/` (đã xong bản thảo `.md` + `export-guide.mjs`; chờ điền link Vercel live & xuất PDF) | M2 + Antigravity | `IN_PROGRESS` |
| `T-020` | P0 | `Shared` | Hoàn thiện `README.md` (cách chạy + 4 bảng khai báo compliance) & script đóng gói `.zip` sạch | M1 + Hydrogen | `TODO` |

---

## Phase 6: Final Audit, Submit & Hard Freeze (03/12)

| ID | Pri | Lane | Task | Owner | Status |
| :--- | :-: | :-: | :--- | :--- | :-: |
| `T-021` | P0 | `Shared` | Kiểm toán tuân thủ toàn diện (`RULES_COMPLIANCE.md` & `deliverables/README.md`) + test giải nén `.zip` sạch | Orchestrator + Codex | `TODO` |
| `T-022` | P0 | `Shared` | Trưởng nhóm nộp đủ 4 thành phần lên Google Form trước `18:00 03/12` (hard limit `23:59:59 03/12`) | Human *(Team Leader)* | `TODO` |
| `T-023` | P0 | `Shared` | Kích hoạt **Freeze Mode** sau `23:59:59 03/12/2026` & theo dõi uptime tới hết `11/12/2026` | M3 + Orchestrator | `TODO` |
