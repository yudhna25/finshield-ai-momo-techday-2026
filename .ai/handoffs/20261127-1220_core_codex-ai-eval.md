# HANDOFF 20261127-1220 — Phase 4b AI, eval và API

- **Handoff ID:** `20261127-1220_core_codex-ai-eval`
- **Timestamp (GMT+7):** `2026-11-27 12:20`
- **From:** `Codex (GPT Sol 6.2)` — Role: `Lead Engineer`
- **To:** `Claude (Opus 5.5)` — Target Role: `Orchestrator`; `Antigravity (Gemini 4 Neon)` — Target Role: `Lead Developer` và reviewer
- **Role Failover / Usage Exhaustion?:** `No`. Codex tiếp tục vai trò gốc tại Role Override History #4. Antigravity giữ Lead Developer
- **Git Branch / Commit:** `feat/p4-codex-ai-eval @ ad97820` trước commit bàn giao, base `40942df`

## 1. Current State & Context

- **Current Phase:** Phase 4b P1 hardening
- **Active Role Override:** Claude điều phối. Team Lead / yudhna25 tạm giữ cả ba lane
- Nhánh Codex đã xác minh offline phần backend của `T-024`, `T-028` và `T-030`. Số liệu của từng split và các giới hạn khi diễn giải nằm trong [report](../reports/20261127-1220_core_codex-ai-eval.md).

## 2. Completed in This Session

- [x] `d64e157` mở cổng model cho CHAT/RECEIPT, mở rộng tín hiệu Layer 1, thêm `ai-reason` và đo thời lượng từng tầng trong `src/lib/ai/consumer-agent.ts`. Bộ eval 108 ca có 42 ca SAFE, 4 ca injection không APK và 10 ảnh biên lai tổng hợp.
- [x] `6b1a164` cải thiện 3-Agent Ops. Drafter giữ phần điều kiện hợp lệ, ghi lý do dự phòng an toàn, rút gọn tóm tắt, bảo toàn số tiền từ đồ thị và bổ sung cảnh báo lịch sử khớp luật.
- [x] `ad97820` thêm limiter theo IP cho hai endpoint AI, dùng chung thuật toán với API v1. 45 suite, 297 test, typecheck, build và cả ba lựa chọn split đều PASS.

## 3. In-Progress / Unfinished Items

- `T-015` cần chạy live holdout sau khi tích hợp `T-034`. HIGH-cohort deterministic holdout là `7/20` (35,0%); mục tiêu live là ≥70%.
- `T-030` UI thuộc Antigravity. Backend phát sự kiện stage sau khi tầng hoàn thành, với `ms` của tầng đó. Lời giải thích có thể vắng khi điểm AI dưới 25, model lỗi hoặc luật nền kết thúc sớm.
- Quota ngày `DEEPSEEK_DAILY_CALL_CAP` thuộc môi trường deploy. Cấu hình này chưa được thay đổi từ nhánh Codex.

## 4. Exact Next Steps

1. Antigravity review ba commit mã nguồn. Claude tích hợp nhánh theo dispatch §4 và chạy lại `npm test`, `npm run typecheck`, `npm run build`, `npm run eval -- --mode=deterministic --split=holdout`.
2. Sau `T-034`, Team Lead hoặc Claude chạy `npm exec -- tsx --env-file=.env.local tests/evals/run-eval.ts --mode=live --split=holdout` trong môi trường được cấp secrets. Kiểm tra HIGH-cohort, FPR, số phản hồi AI ở ca injection không APK và bản ghi `eval_runs`. ADR-007 chỉ cho dùng kết quả live holdout trong bài nộp.
3. Kiểm tra giao diện tích hợp nhận đúng label, thời lượng và signal `ai-reason`. Nếu cần cập nhật copy Ops, `estimatedImpact.caughtScams` gồm lượt khớp trên dev và các cảnh báo lịch sử HIGH/CRITICAL khớp luật.

## 5. Blockers & Decisions Needed

- Chưa có bằng chứng live cho chất lượng phân tích sau khi mở cổng hoặc hiệu quả của `T-034`. Limiter theo IP có cửa sổ riêng trên mỗi instance Vercel. Quota dùng chung theo ngày vẫn cần cho bảo vệ tổng mức gọi.
- Cảnh báo từ lịch sử chưa có nhãn xác nhận. Số tác động ước tính là số lượt có thể khớp dựa trên hai nguồn dữ liệu và chưa trừ các lượt vốn khớp luật đang hoạt động.

## 6. Compliance Deltas

- **Pre-existing assets added:** None
- **OSS libraries added:** None. Ảnh được tạo bằng Sharp đã có trong dự án
- **AI tools/models used:** Codex hỗ trợ code và soạn dữ liệu. Verification dùng deterministic và phản hồi mô hình giả lập trong unit test
- **Datasets added/updated:** `data/eval-cases.json` và 10 JPEG trong `data/eval-receipts/`, tất cả là dữ liệu tổng hợp
- **Đã cập nhật `README.md` chưa?:** No. Team Lead dành file này cho Orchestrator. Orchestrator cần cập nhật số lượng ca, ảnh và cách chạy split ở mục khai báo

## 7. Files Next Agent Must Read First

1. `AGENTS.md`
2. `.ai/STATE.md`
3. `.ai/ROSTER.md`
4. Handoff này và [report](../reports/20261127-1220_core_codex-ai-eval.md)
5. `.ai/DECISIONS.md` (ADR-003, ADR-004, ADR-007), `tests/evals/run-eval.ts` và `.ai/BACKLOG.md`
