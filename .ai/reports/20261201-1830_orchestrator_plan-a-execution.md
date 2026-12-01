# REPORT 20261201-1830 — Phương án A: gói vá P1 + hồ sơ nộp (trước bước Slide)

**Commit:** `4bab2fc` trên `main` (đã push). **Người làm:** Claude (Orchestrator). Tiếp nối phiên trước bị dừng giữa chừng vì hết credit (bước 3/5).

## Bằng chứng
- `npx tsc --noEmit` → exit 0
- `npx vitest run` → 94 file / 1122 test pass
- `npm run build` → exit 0
- `npm run eval -- --mode=live --split=holdout` (01/12 10:47 UTC) → `docs/research/EVAL_RESULTS.holdout.md`: HIGH-cohort 15/20 → **19/20**; investment-3, family-5, mule-3 (trước SAFE) nay HIGH/CRITICAL; receipt-5 HIGH→CAUTION (dao động do AI đọc ảnh). CRITICAL 6/6, FPR 0/17 giữ nguyên.
- `scripts/package-submission.ps1` → `AUDIT PASSED: 514 clean files (5047.6 KB), 0 secret/path violations`
- PDF Hướng dẫn: pypdf → 1 trang, không placeholder, 1 link `https://finshield-ai-phi.vercel.app/`
- Supabase `finshield-ai`: `community_posts` 12 bài, tất cả `author_device_hash = 'seed'`, đều `HIDDEN`; `policy_rules` 4 ACTIVE (27/11).

## Chưa xong / bị chặn
- Deploy: Team Lead cho phép → `dpl_9EBT2BR6ygpBBtHdmpSQohvvk5kk` @ `4bab2fc` (READY 01/12 18:26, rollback `dpl_Bw39WgzpUC4wVXUJuoaz2B9ZiAu2` @ `81ef891`). Prod `/api/health` ok (`dbMode: supabase`, 4 luật); `/kiem-tra` 375×812 nút Kiểm tra ngay 655–711 px, Quét QR 756–804 px — không đè.
- **18:30 bổ sung — đăng bài kèm ảnh trên prod (Chrome giả lập 375×812):** chọn ảnh PNG 1200×800 → nén JPEG trên máy (data URL 21.243 ký tự, không lỗi; trước bản vá P1-1 bước này hỏng 100%) → `POST /api/community/posts` **201** → bài `PENDING_REVIEW` + 1 dòng `post_images`, giao diện hiện “1 ảnh đính kèm, chỉ hiện sau khi duyệt”. Không tràn ngang (scrollWidth 375). Bài test `834d619d…` đã xóa bằng SQL (ảnh xóa theo cascade; không có audit `COMMUNITY_DELETE` vì không qua `/ops`).
- **Dọn hàng đợi `/ops`:** 78 cảnh báo `NEW` sinh từ các lượt test (không gắn hồ sơ) được sao lưu vào `backup.scam_alerts_test_20261201` (schema riêng, đã revoke `anon`/`authenticated`) rồi xóa. Còn lại: `NEW` 4 (đều `alert-seed-*`), `INVESTIGATING` 4, `CONTAINED` 7 — giữ nguyên vì có hồ sơ điều tra gắn kèm. Khôi phục: `insert into public.scam_alerts select * from backup.scam_alerts_test_20261201;`
- **Chưa kiểm trên điện thoại thật** (`M-041` camera, `M-042` VoiceOver/TalkBack): Claude chỉ giả lập được trong trình duyệt; Team Lead cần thử tay 2 phút.

## Thay đổi công cụ/thư viện/dữ liệu
Không thêm thư viện, mô hình hay bộ dữ liệu mới. Số liệu eval công bố cập nhật ở README, `/trust`, `EVAL_RESULTS.holdout.md`.
