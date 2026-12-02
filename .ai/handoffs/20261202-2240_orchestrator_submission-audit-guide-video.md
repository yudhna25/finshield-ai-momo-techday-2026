# Bàn giao 02/12 22:40 — Rà bộ nộp bài, Hướng dẫn PDF mới, kịch bản video

**Từ:** Claude (Orchestrator) · **Nhánh:** `codex/pitch-deck-qc-20261202` (lệch `origin/main` 7/7 commit) · **Chưa commit**
**Báo cáo:** [20261202-2240_orchestrator_submission-audit-guide-video.md](../reports/20261202-2240_orchestrator_submission-audit-guide-video.md)

## Đã xong
- Đối chiếu 4 thành phần nộp với `docs/contest/OFFICIAL_BRIEF.md` + `RULES_COMPLIANCE.md`: zip khớp `origin/main`, README đủ mục, slide 10 trang; còn thiếu video.
- T-019: Hướng dẫn 1 trang A4 làm lại hoàn toàn từ mẫu HTML (QR, ảnh, 9 bước, số đo). Xuất bằng `node deliverables/product-guide/export-guide.mjs "<link>" "<mã /ops>"`. File `.html`/`.pdf` sinh ra chứa mã `/ops`, không commit.
- T-018: kịch bản video 10 cảnh, 2:55, tại `deliverables/demo-video/VIDEO_SCRIPT_3MIN.md`.

## Chờ quyết định / việc tiếp theo
1. ~~Bảng tin production trống~~ — 22:55 đã mở lại 5 bài mẫu (`…001`, `…002`, `…003`, `…004`, `…006`) qua hàm RESTORE có nhật ký; 7 bài còn lại vẫn ẩn.
2. Quay video theo kịch bản, diễn tập trước để ghi số chi phí AI cảnh 7 và kiểm cảnh 3 (QR) + cảnh 8 (luật).
3. Chốt slide nộp; nếu là Khoan chuyển. thì sửa link slide trong README và đóng lại zip.
4. Commit các thay đổi trên nhánh này: `export-guide.mjs`, mẫu `.template.html`, xoá `.md`, kịch bản video, `.ai/*`.

## Không đụng
- Không đăng nhập `/ops` production. Thay đổi dữ liệu production duy nhất: mở lại 5 bài mẫu như trên.

## Cập nhật 03/12 00:57
- Đã commit và push mục 4 (865749e trên `main`).
- Zip nộp bài đã đóng gói lại từ các file git đang theo dõi: 561 file, 11,4 MB, AUDIT PASSED. Chi tiết ở báo cáo mục 8.
- README và `package-submission.ps1` đã sửa nhưng **chưa commit**.
- Việc còn lại: quay video, nộp form trước 18:00 03/12.
