# HANDOFF 20261129-0119 — Kiểm duyệt cộng đồng, vòng sửa 2

- **Handoff ID:** `20261129-0119`
- **Timestamp (GMT+7):** `2026-11-29 01:19`
- **From:** Codex (GPT Sol 6.2) — Lead Engineer
- **To:** Claude (Opus 5.5) — Orchestrator
- **Role Failover / Usage Exhaustion?:** No
- **Git Branch / Commit:** `feat/m-codex`, commit đi kèm handoff này, base `19954f6`

## 1. Current State & Context

Phase 5. Task 3 vòng 2 đã sửa hai mục Important trong re-review. Task 4 đang được review trên commit `19954f6`.

## 2. Completed in This Session

- [x] Che địa chỉ có dấu hiệu nơi ở và tên viết thường có cụm chỉ tên trước khi phân loại. Bài và bình luận có `flags: []` vẫn đăng với trạng thái công khai tương ứng.
- [x] Giữ tên miền đã qua `publicDomain` làm bằng chứng và khóa cụm dự phòng khi văn bản bị thay do cờ `REAL_NAME` hoặc `FULL_PHONE`.
- [x] Chạy typecheck và 452/452 test. [Báo cáo phiên](../reports/20261129-0119_community_task3-fix2.md).

## 3. In-Progress / Unfinished Items

Task 3 vòng 2 sẵn sàng cho Orchestrator điều phối re-review.

## 4. Exact Next Steps

1. Đối chiếu `task-3-rr1.md` với mục `Fix report — vòng 2` cuối `task-3-report.md` trong workspace SDD.
2. Review diff từ `19954f6` tới commit này. Dùng bộ test cộng đồng ghi trong báo cáo để kiểm lại hai mục Important.

## 5. Blockers & Decisions Needed

Tên viết thường thiếu cụm dấu hiệu có thể lên bảng tin nếu AI bỏ sót. Hàng đợi chuyên viên và nút báo nội dung là biện pháp giảm thiểu đã chốt.

## 6. Compliance Deltas

Dùng các thư viện và công cụ AI đã khai báo. Các ca kiểm tra dùng dữ liệu hư cấu và bộ phân loại giả lập. Không phát sinh mục khai báo mới trong README.

## 7. Files Next Agent Must Read First

1. `AGENTS.md`, `.ai/STATE.md` và `.ai/ROSTER.md`.
2. Handoff này và `task-3-report.md` trong workspace SDD.
