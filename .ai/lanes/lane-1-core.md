# LANE 1 BOARD — AI & Security Core

- **Human Owner:** `Khanh (M1)`
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-1-khanh-ai-core-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-1-khanh-ai-core-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-1-lane-1-khanh-ai-core.md`](../../docs/superpowers/plans/2026-11-25-plan-1-lane-1-khanh-ai-core.md)
- **AI Pair:** `Codex (GPT Sol 6.2 — Lead Engineer)` + `Gemini 4 Hydrogen (Worker/Researcher)`
- **Exclusive Write Scope:** `src/lib/ai/`, `src/lib/detectors/`, `src/lib/policy/`, `src/lib/graph/`, `data/`, `tests/evals/`, `docs/research/R01*`, `docs/research/R02*`
- **Active Branch:** `feat/lane-1-ai-core` -> **MERGED ON `main` (`7362230`)**
- **Current Lock:** *(None — Merged & Integrated)*
- **Latest Lane Handoff:** [Lane 1 Merged & Full Integration](../handoffs/20261127-0129_orchestrator_lane1-merged-full-integration.md) *(trước merge: [Benchmark](../handoffs/20261126-2333_lane-1_benchmark.md))*
- **Latest Lane Report:** [Lane 1 Merged & Full Integration](../reports/20261127-0129_orchestrator_lane1-merged-full-integration.md) *(trước merge: [Benchmark](../reports/20261126-2333_lane-1_benchmark.md))*
- **Phản ứng sự cố:** [Quy trình break-glass](../../docs/research/R02_break_glass_recovery.md). Lane 1 đã soạn quy trình; diễn tập phối hợp ở Phase 4 sau deploy `T-014`.

---

## Checklist Nhiệm vụ của Lane 1

| ID | Task | Phase | Status | Ghi chú |
| :--- | :--- | :-: | :-: | :--- |
| `T-004A` | Rà soát & làm giàu 6 kịch bản lừa đảo VN + schema dữ liệu tổng hợp hợp pháp (`R01`) | P1 | **DONE** | Hoàn tất cùng `data/eval-cases.json` (82 ca) & `data/scam-patterns-seed.json` (6 mẫu) |
| `T-005` | Chốt kiến trúc AI 5 tầng + ngân sách DeepSeek-V4.1-Flash (`R02` + `ADR-002`) | P1 | **DONE** | Đã chốt `ADR-002` & bổ sung `R02_break_glass_recovery.md` |
| `T-007A` | Chốt `src/shared/types.ts`, `src/shared/schemas.ts`, `src/shared/mocks.ts` (cùng M2 & M3) | P2 | **DONE** | Khóa trên `main` ở Plan 0 |
| `T-008` | Sinh `82` test cases tổng hợp (`data/eval-cases.json`) + `data/napas-bins.json` + `data/scam-patterns-seed.json` | P2 | **DONE** | Đã khai báo minh bạch trong `README.md` mục 4 & 7 |
| `T-010A` | Layer 1 — VietQR EMVCo, URL/APK homograph, Image ELA/EXIF, Psychology cues, PII redactor | P3 | **DONE** | Merged `main` (`7362230`) + đồng bộ HMAC & mask `>=5` chữ số với Lane 3 |
| `T-010B` | Layer 2–4 — Policy AST, Mule Graph 2-hop, DeepSeek-V4.1-Flash client, Consumer Agent, 3-Agent Ops Pipeline, `POST /api/v1/shield/check` | P3 | **DONE** | Merged `main` (`7362230`) & nối thông vào `/api/shield/analyze`, `/api/ops/investigate`, `/api/v1/shield/check` |
| `T-013` | Fallback khi LLM timeout/rate-limit + bảo vệ hạn mức ngày qua `audit_logs` | P3 | **DONE** | Verified trong `consumer-agent.test.ts`, `ops-agents.test.ts`, `deepseek-client.test.ts` |
| `T-015` | Chạy Eval Benchmark (`tests/evals/`) xuất số liệu Precision/Recall/FPR/Latency | P4 | `IN_PROGRESS` | Đã đạt 5/5 tiêu chí ở `--mode=deterministic` (`100%` CRITICAL Recall, `5.0%` FPR, `0.23ms` p95); còn chạy `--mode=live` sau khi nạp `DEEPSEEK_API_KEY` + Supabase thật ở `T-014` |
