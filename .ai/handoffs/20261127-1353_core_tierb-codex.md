# HANDOFF 20261127-1353 — Tier B cho Lane 1

- **Handoff ID:** `20261127-1353`
- **Timestamp (GMT+7):** `2026-11-27 13:53`
- **From:** Codex (GPT Sol 6.2) — Lead Engineer
- **To:** Claude — Orchestrator
- **Role Failover / Usage Exhaustion?:** No
- **Git Branch / Commit:** `feat/tierb-codex` từ `66dd927`. B2 backend tại `16b4ea8`, B3 tại `aa6e8d6`.

## 1. Current State & Context

- **Current Phase:** Phase 4c Tier B, phần Codex của `T-041`.
- **Active Role Override:** Codex giữ vai trò Lead Engineer theo dispatch.
- **Bối cảnh:** [Dispatch Tier B](20261127-1425_orchestrator_tier-b-dispatch.md) giao B2 backend và B3 cho Lane 1. [Báo cáo](../reports/20261127-1353_core_tierb-codex.md) ghi kết quả kiểm chứng.

## 2. Completed in This Session

- [x] B2 nhận diện năm nhóm tín hiệu mua bán online bằng Layer 1 và dùng typology `URGENCY_IMPERSONATION`. Consumer áp dụng cùng bộ quy tắc vào văn bản đọc từ ảnh khi Vision thực sự nhận ảnh.
- [x] Bổ sung 8 ca tổng hợp vào `dev` trong `data/eval-cases.json`. So sánh JSON xác nhận toàn bộ 108 ca gốc, gồm 43 ca holdout, giữ nguyên.
- [x] B3 thêm `minAmountVnd: 10000000` và ví dụ `REQUIRE_GUARDIAN` ở mốc từ 10 triệu đồng. Tín hiệu `psych-active-call` cho phép chọn `requireOnCall: true`. Điều kiện được lọc theo `choices` và bản nháp giữ `DRAFT_BY_AI`.
- [x] Test 354/354, typecheck và build đều PASS. Holdout deterministic giữ CRITICAL 6/6, FPR 0/17 và HIGH 7/20.

## 3. In-Progress / Unfinished Items

- Antigravity phụ trách preset ảnh B2 và xác minh UI ở 375 / 768 / 1366 px. Chất lượng đọc chữ của ảnh preset cần smoke với Vision khi tích hợp.

## 4. Exact Next Steps

1. Claude review hai commit backend cùng thay đổi UI từ nhánh Antigravity theo quy trình tích hợp.
2. Trong preset B2, gửi kèm đoạn chữ mô phỏng chứa tín hiệu rao bán và yêu cầu chuyển trước nếu cần demo Layer 1 cục bộ. Ảnh đứng riêng cần Vision để lấy chữ.
3. Trong Ops, kiểm tra một cảnh báo có số tiền từ 10 triệu đồng, tín hiệu cuộc gọi và điều kiện định danh. Xác nhận bản nháp hiển thị ngưỡng mô phỏng và chờ chuyên viên duyệt.

## 5. Blockers & Decisions Needed

- Phần backend đã sẵn sàng review. B3 cần ít nhất một điều kiện định danh theo schema hiện hành, ưu tiên tài khoản rồi đến miền hoặc typology.

## 6. Compliance Deltas

- **Pre-existing assets added:** None
- **OSS libraries added:** None
- **AI tools/models used:** Codex GPT Sol 6.2 hỗ trợ triển khai. Test Vision dùng phản hồi giả lập.
- **Datasets added/updated:** 8 đoạn hội thoại tiếng Việt tổng hợp dành cho `dev`, gồm 6 ca rủi ro và 2 ca hợp lệ.
- **Đã cập nhật `README.md` chưa?:** No, theo chỉ thị Tier B. Ghi nhận dữ liệu bổ sung tại đây để Orchestrator tổng hợp.

## 7. Files Next Agent Must Read First

1. `AGENTS.md`
2. `.ai/STATE.md`
3. `.ai/ROSTER.md`
4. [Handoff này](20261127-1353_core_tierb-codex.md)
5. [Báo cáo Tier B](../reports/20261127-1353_core_tierb-codex.md)
