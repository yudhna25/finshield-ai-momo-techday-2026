# LANE 1 BOARD — AI & Security Core

- **Human Owner:** `Khanh (M1)`
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-1-khanh-ai-core-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-1-khanh-ai-core-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-1-lane-1-khanh-ai-core.md`](../../docs/superpowers/plans/2026-11-25-plan-1-lane-1-khanh-ai-core.md)
- **AI Pair:** `Codex (GPT Sol 6.2 — Lead Engineer)` + `Gemini 4 Hydrogen (Worker/Researcher)`
- **Exclusive Write Scope:** `src/lib/ai/`, `src/lib/detectors/`, `src/lib/policy/`, `src/lib/graph/`, `data/`, `tests/evals/`, `docs/research/R01*`, `docs/research/R02*`
- **Active Branch:** `feat/lane-1-ai-core`
- **Current Lock:** *(None)*
- **Latest Lane Handoff:** [Khôi phục quản trị](../handoffs/20261126-1504_lane-1_break-glass.md)
- **Latest Lane Report:** [Khôi phục quản trị](../reports/20261126-1504_lane-1_break-glass-report.md)
- **Phản ứng sự cố:** [Quy trình break-glass](../../docs/research/R02_break_glass_recovery.md). Lane 1 đã soạn quy trình; diễn tập chờ phối hợp Lane 3.

---

## Checklist Nhiệm vụ của Lane 1

| ID | Task | Phase | Status | Ghi chú |
| :--- | :--- | :-: | :-: | :--- |
| `T-004A` | Rà soát & làm giàu 6 kịch bản lừa đảo VN + schema dữ liệu tổng hợp hợp pháp (`R01`) | P1 | `IN_PROGRESS` | Đã có bản nền `R01`; M1/Hydrogen bổ sung test case chi tiết |
| `T-005` | Chốt kiến trúc AI 5 tầng + ngân sách Gemini Flash/Flash-Lite (`R02`) | P1 | `IN_PROGRESS` | Đã có bản đề xuất `R02`; chờ xác nhận `ADR-002` |
| `T-007A` | Chốt `src/shared/types.ts`, `src/shared/schemas.ts`, `src/shared/mocks.ts` (cùng M2 & M3) | P2 | `TODO` | Khóa hợp đồng API trước khi tách nhánh code |
| `T-008` | Sinh `60–100` test cases tổng hợp (`data/eval_cases.json`) + 4 kịch bản demo chuẩn | P2 | `TODO` | Tuyệt đối không chứa PII thật; khai báo vào `README.md` |
| `T-010A` | Hiện thực hóa Layer 1 Deterministic Forensics (VietQR EMVCo, URL homograph, Image ELA/EXIF, Cue scorer, PII Masker) | P3 | `IN_PROGRESS` | Task 1 đã viết mã và smoke parser/URL; chờ Vitest, typecheck và commit. Tiếp theo Task 2. |
| `T-010B` | Hiện thực hóa Layer 2–4 (Gemini 2.5 Flash/Flash-Lite streaming, `pgvector` RAG, Cedar-style Policy AST Engine, 3-Agent Ops Pipeline) | P3 | `TODO` | Streaming trace từng bước về UI |
| `T-013` | Fallback khi LLM timeout/rate-limit + graceful degradation | P3 | `TODO` | Bảo đảm demo không bao giờ chết khi BGK chấm |
| `T-015` | Chạy Eval Benchmark (`tests/evals/`) xuất số liệu Precision/Recall/FPR/Latency | P4 | `TODO` | Số liệu thực tế đưa vào Slide & Video |
