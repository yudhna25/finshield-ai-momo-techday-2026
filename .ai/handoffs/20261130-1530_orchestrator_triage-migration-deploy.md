# HANDOFF — Mobile upgrade đã lên production

- Thời gian (GMT+7): 30/11/2026 15:30.
- Từ: Claude (Opus 5.5) — Orchestrator.
- Tới: Team Lead / phiên mới (logo, preloader, animation, hiệu năng, review tổng bằng model mạnh nhất).
- Report: `.ai/reports/20261130-1530_orchestrator_triage-migration-deploy.md`.

## Trạng thái

- `main` = `origin/main` (commit sản phẩm `f2d55eb` + commit tài liệu này). Repo PRIVATE.
- Production **`dpl_9tWZx9cM5ZdiA57S4aChVzs8snse`** @ `f2d55eb` tại https://finshield-ai-phi.vercel.app. Rollback: `dpl_ByagQuCzxx5tqmx2W7ec7W5EhrLk` @ `d03af16`.
- Supabase `finshield-ai`: migration `004_community` + 12 bài mẫu đã áp dụng; quyền đã kiểm tra.
- Test 88 file / 1088 test (tuần tự), typecheck, build PASS.
- Smoke production chỉ đọc đạt; còn các bước cần đăng nhập ops, ghi dữ liệu và điện thoại thật.
- Không có lock nào đang mở. Không có agent nào đang chạy do Claude khởi động.

## Việc tiếp theo

1. **Team Lead:** đăng nhập `/ops` trên production để thử duyệt/xác minh/ẩn bài và ô "Tìm lại bài đã xử lý"; thử đăng cảnh báo, Đồng tình, bình luận; dùng điện thoại thật thử camera QR. Sau đó T-021 dọn dữ liệu thử.
2. **Phiên mới (do Team Lead mở):** logo, preloader/loading, animation/effect, tối ưu hiệu năng, rà soát tính năng, review tổng bằng model mạnh nhất. Danh sách Minor còn hoãn: `.superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/final-review-deferred.md`. Mọi thay đổi UI theo `DESIGN.md` (ADR-009). Sau mỗi thay đổi, deploy lại theo quy tắc: test/build xanh → Vercel `create_deployment` từ `main`.
3. **Để lại theo yêu cầu Team Lead:** T-017 Slide, T-018 Video, T-019 điền link + xuất PDF hướng dẫn. Hạn nội bộ 03/12 18:00, hạn chót 23:59:59.

## Lưu ý

- Supabase advisor còn cảnh báo có từ trước: hàm `public.rls_auto_enable()` SECURITY DEFINER mà anon gọi được. Không phải code của dự án; Team Lead nên xem xét.
- Preview cũ của Codex ở cổng 4317 có thể vẫn chạy trên máy (Claude không được phép dừng).
- Giữ nguyên các file untracked: `.impeccable/config.json`, `.impeccable/sketches/`, `deliverables/product-guide/FinShield_AI_Huong_Dan_Su_Dung.{html,pdf}`.
