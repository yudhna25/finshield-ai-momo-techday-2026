# LANE 1 BOARD — AI & Security Core

- **Human Owner:** `Khanh (M1)`
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-1-khanh-ai-core-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-1-khanh-ai-core-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-1-lane-1-khanh-ai-core.md`](../../docs/superpowers/plans/2026-11-25-plan-1-lane-1-khanh-ai-core.md)
- **AI Pair:** `Codex (GPT Sol 6.2 — Lead Engineer)` + `Gemini 4 Hydrogen (Worker/Researcher)`
- **Exclusive Write Scope:** `src/lib/ai/`, `src/lib/detectors/`, `src/lib/policy/`, `src/lib/graph/`, `data/`, `tests/evals/`, `docs/research/R01*`, `docs/research/R02*`
- **Active Branch:** `feat/lane-1-ai-core`
- **Current Lock:** *(None)*
- **Latest Lane Handoff:** [Benchmark](../handoffs/20261126-2333_lane-1_benchmark.md)
- **Latest Lane Report:** [Benchmark](../reports/20261126-2333_lane-1_benchmark.md)
- **Phản ứng sự cố:** [Quy trình break-glass](../../docs/research/R02_break_glass_recovery.md). Lane 1 đã soạn quy trình; diễn tập chờ phối hợp Lane 3.

---

## Checklist Nhiệm vụ của Lane 1

| ID | Task | Phase | Status | Ghi chú |
| :--- | :--- | :-: | :-: | :--- |
| `T-004A` | Rà soát & làm giàu 6 kịch bản lừa đảo VN + schema dữ liệu tổng hợp hợp pháp (`R01`) | P1 | `IN_PROGRESS` | Đã có bản nền `R01`; M1/Hydrogen bổ sung test case chi tiết |
| `T-005` | Chốt kiến trúc AI 5 tầng + ngân sách Gemini Flash/Flash-Lite (`R02`) | P1 | `IN_PROGRESS` | Đã có bản đề xuất `R02`; chờ xác nhận `ADR-002` |
| `T-007A` | Chốt `src/shared/types.ts`, `src/shared/schemas.ts`, `src/shared/mocks.ts` (cùng M2 & M3) | P2 | `TODO` | Khóa hợp đồng API trước khi tách nhánh code |
| `T-008` | Sinh `60–100` test cases tổng hợp (`data/eval-cases.json`) + 4 kịch bản demo chuẩn | P2 | `IN_PROGRESS` | Tuyệt đối không chứa PII thật; khai báo vào `README.md` |
| `T-010A` | Layer 1 — VietQR, URL/APK, phân tích ảnh, tín hiệu tâm lý, che PII | P3 | `DONE` | Task 1 và 2 đã push (`8f92642`, `61dc3bb`). Bản sửa sau review nằm cùng thay đổi Task 3 tại máy. |
| `T-010B` | Policy AST, đồ thị tài khoản và các luồng AI theo Plan 1 | P3 | `IN_PROGRESS` | Task 3 áp dụng BLOCK/REQUIRE_GUARDIAN trước LLM. Task 4 đã kiểm thử đồ thị liên kết tối đa hai bước và quy tắc phát hiện tài khoản trung chuyển. Task 5 đã hoàn thành và kiểm thử cục bộ. Task 6 đã kiểm thử pipeline Ops và mô phỏng tác động. Task 7 đã kiểm tra qua HTTP cục bộ. Task 8 đã chạy benchmark deterministic. Smoke test live đang chờ cấu hình. |
| `T-013` | Fallback khi LLM timeout/rate-limit + graceful degradation | P3 | `TODO` | Bảo đảm demo không bao giờ chết khi BGK chấm |
| `T-015` | Chạy Eval Benchmark (`tests/evals/`) xuất số liệu Precision/Recall/FPR/Latency | P4 | `IN_PROGRESS` | Số liệu thực tế đưa vào Slide & Video |
