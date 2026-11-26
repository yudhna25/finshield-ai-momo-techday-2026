# HANDOFF — Lane 1 Task 1

- **Handoff ID:** `20261126-1459`
- **Timestamp (GMT+7):** `2026-11-26 14:59`
- **From:** Khanh (M1) + Codex (Lead Engineer)
- **To:** Khanh / Lead Engineer — tiếp tục Lane 1
- **Role Failover / Usage Exhaustion?:** No
- **Git Branch / Commit:** `feat/lane-1-ai-core @ 0a1bf04`; Task 1 ở working tree.

## 1. Current State & Context

Phase 3. Task 1 đã triển khai và kiểm tra smoke cho parser và URL. Không có lock đang giữ.

## 2. Completed in This Session

- [x] Parser VietQR, CRC-16, tra mã BIN, giải mã ảnh QR trong `src/lib/detectors/vietqr.ts`.
- [x] Bộ dò APK, tên miền gần giống, TLD và URL rút gọn trong `src/lib/detectors/url-analyzer.ts`.
- [x] Bộ test `tests/core/vietqr-and-url.test.ts` và khai báo nguồn BIN trong README.

## 3. In-Progress / Unfinished Items

Chờ chạy Vitest, kiểm tra kiểu và commit Task 1. T-010A còn các detector của Task 2.

## 4. Exact Next Steps

1. Trên nhánh hiện tại, chạy `npm.cmd ci`, `npm.cmd test`, `npm.cmd run typecheck`.
2. Commit các file Task 1 và hồ sơ bàn giao với quyền ghi Git.
3. Tiếp tục Plan 1 Task 2.

## 5. Blockers & Decisions Needed

Shell thiếu npm, không phân giải được npm registry, pnpm tích hợp bị chặn khi tạo symlink. Git bị từ chối tạo `.git/index.lock`.

## 6. Compliance Deltas

- **Pre-existing assets added:** Mã BIN công khai từ VietQR Kit by Casso, đã ghi nguồn trong README.
- **OSS libraries added:** None.
- **AI tools/models used:** Codex, đã khai báo trong README.
- **Datasets added/updated:** Bảng tra 15 BIN, fixture kiểm thử tổng hợp.
- **README updated:** Yes.

## 7. Files Next Agent Must Read First

1. `AGENTS.md`
2. `.ai/STATE.md`
3. `.ai/ROSTER.md`
4. Handoff này và `.ai/reports/20261126-1459_lane-1_task-1-report.md`
5. `docs/superpowers/plans/2026-11-25-plan-1-lane-1-khanh-ai-core.md`
