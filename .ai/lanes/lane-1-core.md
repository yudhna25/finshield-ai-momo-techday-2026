# LANE 1 BOARD — AI & Security Core

- **Human Owner:** `Team Lead / yudhna25` (tạm giữ Lane 1)
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-1-khanh-ai-core-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-1-khanh-ai-core-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-1-lane-1-khanh-ai-core.md`](../../docs/superpowers/plans/2026-11-25-plan-1-lane-1-khanh-ai-core.md)
- **AI Pair:** `Codex (GPT Sol 6.2 — Lead Engineer)` + `Gemini 4 Hydrogen (Worker/Researcher)`
- **Exclusive Write Scope:** `src/lib/ai/`, `src/lib/detectors/`, `src/lib/policy/`, `src/lib/graph/`, `data/`, `tests/evals/`, `docs/research/R01*`, `docs/research/R02*`
- **Active Branch:** `feat/tierb-codex` (từ `66dd927`, backend tại `16b4ea8` và `aa6e8d6`)
- **Current Lock:** Đã mở khóa B2 backend và B3 sau kiểm chứng. Chờ Orchestrator review tích hợp.
- **Latest Lane Handoff:** [Tier B cho Lane 1](../handoffs/20261127-1353_core_tierb-codex.md)
- **Latest Lane Report:** [Kết quả kiểm chứng Tier B](../reports/20261127-1353_core_tierb-codex.md)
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
| `T-015` | Chạy Eval Benchmark (`tests/evals/`) | P4 | `IN_PROGRESS` | Còn live holdout sau tích hợp `T-034` và nhánh Codex. Theo ADR-007, lấy số cho bài nộp từ lượt đó |
| `T-024` | Mở cổng AI, bổ sung lexicon và cập nhật tập eval | P4b | **DONE** trên nhánh | Holdout deterministic đạt recall CRITICAL `6/6`, FPR `0/17`, HIGH `7/20`, injection `4/4` |
| `T-028` | Giới hạn theo IP cho Shield Analyze và Ops Investigate | P4b | **DONE** phần code | `10/phút` và `6/phút`. Quota ngày thuộc cấu hình deploy |
| `T-030` | Giải thích AI, thời lượng từng tầng, dự phòng và tác động luật Ops | P4b | **DONE** backend | Phối hợp với nhánh UI của Antigravity để kiểm chứng tích hợp |
| `T-035` | A1 trí tuệ cộng đồng theo HMAC | P4c | **DONE** backend | Test tại `d8a79f1` kiểm tra tín hiệu, mức độ và ẩn danh. Antigravity phụ trách UI |
| `T-037` | A3 thu nhận quyết định và Stop Rate | P4c | **DONE** backend | Test tại `2f8d064` kiểm tra ghi audit, phiên Ops và phân trang. Antigravity phụ trách UI |
| `T-041` | B2 tín hiệu lừa đảo mua bán online và B3 bản nháp luật người thân đồng duyệt | P4c Tier B | **DONE** backend | 8 ca tổng hợp mới thuộc dev. Holdout deterministic giữ CRITICAL 6/6, FPR 0/17, HIGH 7/20. Chờ review tích hợp preset và giao diện của Antigravity. |
