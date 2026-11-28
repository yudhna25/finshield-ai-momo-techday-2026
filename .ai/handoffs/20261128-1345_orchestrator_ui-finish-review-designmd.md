# Handoff — T-042 đóng: finish review `ship`, DESIGN.md, production mới (`28/11 13:45`)

- **Từ:** Claude (Opus 5.5) — Orchestrator · **Nhánh:** `main @ d3e3c57` (đã push).
- **Production:** https://finshield-ai-phi.vercel.app — `dpl_4nd2uqHQwTxXyqa5A9ZSY69KTK7i` @ `341a014` (READY, `sin1`; thêm sửa số ca eval trên `/trust`). Bản ngay trước: `dpl_8VUsWcHRGccfT389KFvwSsJQLnWB` @ `d3e3c57`. Bản lùi gần nhất: `dpl_7yW7f1bjqs5QDk1KrZFm5U3xrrFt` (`9c1f495`); trước redesign: tag `pre-ui-redesign-20261127` / `dpl_2gdLqJvYJfxdfPeamiGMMrTEUnL9`.
- **Report:** [ui-finish-review-designmd](../reports/20261128-1345_orchestrator_ui-finish-review-designmd.md) · thay cho [ui-redesign-shipped](./20261128-0035_orchestrator_ui-redesign-shipped.md).

## 1. Trạng thái
- T-042 xong: 8 bề mặt theo `ADR-009`, finish review Impeccable kết luận **ship**; `DESIGN.md` + `.impeccable/design.json` đã có (nguồn chuẩn cho mọi màn mới).
- `main`: tsc 0 lỗi · 369/369 test (tuần tự) · build PASS (`/` 190 kB). Không có task lock mở.
- Quyết định Team Lead 28/11: giữ "Bỏ qua đếm ngược" sau 3 giây; Shield Pulse chỉ còn trạng thái (không số "s/nhịp", không đường sóng).

## 2. Việc tiếp theo
1. **Team Lead:** chạy bước tour `/ops` trên production (passcode → điều tra 3-agent → duyệt luật) và xác nhận tên gọi trong `DESIGN.md` (north star "The UV Evidence Bench", tên màu).
2. (Tuỳ chọn, nhỏ) Dọn lệch documenter ghi nhận: eyebrow chữ hoa ở JudgeTourPopover/ScamKillChainBar/GuardianCoSignDrawer/SimoInterbankCard; viền/nền đỏ + bóng ở ScamKillChainBar/ActiveSafetyLockBanner; "AI giải thích"/"Bằng chứng theo tầng" sang Tektur; nút "Xóa hết" bỏ dạng viên thuốc. Màn mới phải theo `DESIGN.md`.
3. `T-021` dọn dữ liệu thử; Slide/Video (`T-017`..`T-019`) dùng ảnh `docs/design/after-20261128/`.

## 3. Lưu ý
- `README.md`, `AGENTS.md`, `STATE.md` đã cập nhật theo hiện trạng `28/11` (report §6). Mỗi lần đóng task phải soát cả README (trạng thái, số test, số liệu) chứ không chỉ STATE/BACKLOG.
- Deploy: push `main` không tự lên production (Vercel Hobby chặn tác giả Git); dùng Vercel MCP `create_deployment` với `gitSource {type: github, org: yudhna25, repo: finshield-ai-momo-techday-2026, ref: main, sha}`, `project: prj_46TQzqCgCNOIU9zCUSqZBC1fl1Qh`, `target: production`.
- Khi máy bận, `tests/workspace/package-audit.test.ts` và `dev-route-isolation.test.ts` có thể hết giờ; xác nhận bằng `npx vitest run --no-file-parallelism` hoặc chạy riêng file.
