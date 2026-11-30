# SESSION REPORT — Claude sửa 4 lỗi QA giao diện (QA-U1/U2/M1/M2)

- Ngày (GMT+7): 30/11/2026, 14:40–15:05.
- Người làm: Claude (Opus 5.5) — Orchestrator, nhận lại vai trò từ Codex (ROSTER #22). Team Lead giao Claude tiếp quản lượt sửa trên nhánh của Codex (ROSTER #23). Tự làm trực tiếp, không gọi agent (quy tắc #21).
- Nhánh: `codex/ui-qa-fixes-20261130` (tách từ main `503c075`). **Chưa commit/merge/push/deploy.**
- Handoff tương ứng: `.ai/handoffs/20261130-1505_orchestrator_claude-qa-ui-fixes.md`.

## 1. Kết quả

Đã sửa đủ 4 lỗi của báo cáo QA `20261130-1350`, kiểm tra lại trên trình duyệt ở 375×812 và 1366×900. **Cổng UI đạt trong phạm vi đã kiểm tra.** Test toàn bộ **88 file / 1088 test PASS** (tuần tự `--no-file-parallelism --testTimeout=30000`), typecheck PASS, `next build` PASS, `git diff --check` sạch.

## 2. Thay đổi

| Lỗi | File | Thay đổi |
| :--- | :--- | :--- |
| QA-U2 (Important, API) | `src/app/api/ops/community/_lib/handlers.ts`, `route.ts` | Thêm `handleReviewLookup`: `GET /api/ops/community?postId=` (bắt buộc phiên ops, kiểm mã `^[A-Za-z0-9_-]{1,128}$` trước khi đọc repo, 400/404/503, `no-store`). Dùng `getPost` sẵn có ở cả hai repo nên không đổi repo/SQL. Hàng đợi chờ duyệt không đổi. 6 test Codex viết trước (lúc đó đang đỏ) nay xanh. |
| QA-U2 (UI) | `src/components/ops/ReviewQueue.tsx` | Khu "Tìm lại bài đã xử lý": nhập mã bài hoặc dán link `/bai/<id>`, hiện thẻ bài với các nút sẵn có (Ẩn/Xác minh/Từ chối); bài đã Ẩn/Từ chối chỉ hiện trạng thái. Thẻ bài tách thành `postCard` để hàng đợi và kết quả tra cứu dùng chung. Sau khi thao tác thì tra cứu lại để cập nhật trạng thái. |
| QA-U1 (Important) | `src/components/assistant/AssistantPanel.tsx` | Bỏ việc cuộn xuống đáy (`scrollTop = scrollHeight`). Chỉ cuộn khi có tin mới (`messages.length`), đưa **đầu** tin mới nhất lên đầu khung. Chọn ngân hàng/thời gian trong kế hoạch không làm khung nhảy. |
| QA-M1 (Minor) | `src/app/globals.css` | Chế độ Dễ đọc: chiều cao tối thiểu của nút 46px → 48px. |
| QA-M2 (Minor) | `GuardianCoSignDrawer.tsx`, `ReportToOpsButton.tsx`, `CognitiveCoolingOffModal.tsx` | Chữ hướng dẫn/nút lên 16px (`text-base`). Ngoài 3 chỗ QA đã ghi, còn sửa các chỗ đo thêm trong cùng component: nút "Báo cho chuyên viên chống lừa đảo" 12px/40px → 16px/48px; "Tiếp tục chuyển" 14.5 → 16px; trong ngăn nhờ người thân, lời hướng dẫn 14 → 16px, nút "Tạo link gửi người thân" 15 → 16px, hai ô nhập 14.5px/44px → 16px/48px (dưới 16px thì iPhone tự phóng to khi chạm vào ô). |

## 3. Kiểm chứng trên trình duyệt

Preview local `127.0.0.1:4318` (`next start`, DB in-memory, không có khoá model/DB, `USE_MOCK_AI=false`).

| Mục | Kết quả |
| :--- | :--- |
| QA-U1 375px | Chip "Tôi vừa bị lừa": khung 443px / nội dung 4083px, `scrollTop` 321, **không ở đáy**, đầu câu trả lời cách đỉnh khung 16px ("Bạn hãy ngừng chuyển thêm tiền…"). Bấm "Ngân hàng" trong kế hoạch: vị trí cuộn giữ nguyên (583→583). |
| QA-U1 1366px | Khung 550 / 3539px, `scrollTop` 295, không ở đáy, đầu câu trả lời cách đỉnh 16px; ảnh chụp cho thấy câu trả lời và đầu thẻ "Lỡ bị lừa…" cùng câu hỏi 1. |
| QA-U2 1366px | Vào phiên ops (mã thử của preview local) → Xác minh `community-seed-3` → bài rời hàng đợi (8→7). Dán `http://localhost:4318/bai/community-seed-3` → thẻ "Đã xác minh" có nút Ẩn → Ẩn → chip "Đã ẩn", không còn nút Ẩn; API công khai của bài này trả 404 (bài khác vẫn 200). |
| QA-U2 375px | `/ops` không tràn ngang; ô tìm và nút "Tìm bài" cao 48px, chữ 16px. |
| QA-M1 | Bật Dễ đọc ở trang chủ 375px: nút Đồng tình 48px; không còn nút nào trong `main` thấp hơn 48px; không tràn ngang. |
| QA-M2 | Sau khi kiểm tra một tin lừa mẫu ở `/kiem-tra` 375px: nút báo chuyên viên 16px; lời xác nhận sau khi báo 16px; nút màn chờ 16px/52px; "Tiếp tục chuyển" 16px; ngăn nhờ người thân: lời hướng dẫn 16px, nút chính 16px/48px, 2 ô nhập 16px/48px; không tràn ngang. |

Lần chạy test song song mặc định (`npm test`) có 3–4 test `package-audit` bị timeout do máy tải nặng; chạy riêng file đó thì đạt 3/3, chạy tuần tự toàn bộ thì đạt 1088/1088. Đây là lỗi chập chờn đã có từ trước (README đã gợi ý `--no-file-parallelism`), không do lượt này gây ra.

## 4. Giới hạn và việc còn mở

- Không kiểm tra trên điện thoại thật, camera thật, AI thật, Supabase thật hay bản production. Lượt này không động tới repo Supabase/SQL; lookup dùng `getPost` sẵn có, bản Supabase trả `null` với mã không phải UUID nên ra 404.
- Lượt này không có review độc lập khác model (Claude tự sửa, tự kiểm tra).
- Còn chữ nhỏ trong **các trạng thái sau khi gửi** của `GuardianCoSignDrawer` (dòng ~89, 253–273, 459–475: 13–15.5px), chưa đo trên trình duyệt nên chưa sửa. Đề xuất gộp vào lượt rà soát cuối.
- Các mục hoãn trước đó (số đồng tình về muộn R2-3, nudge gắn lại) vẫn để mở.
- Preview QA cũ của Codex (cổng 4317, bản build trước khi sửa) vẫn chạy vì lệnh dừng bị bộ phân loại quyền chặn. Bản build `.next` đã được thay nên preview đó có thể lỗi khi tải trang.
- Cấu hình preview tạm cổng 4318 đã được gỡ khỏi `.claude/launch.json` sau khi kiểm tra xong.

## 5. Tuân thủ

Không thêm thư viện, dữ liệu hay mô hình AI. Không có bí mật nào trong diff (mã ops là giá trị thử trong helper gitignored của dự án, chỉ dùng trên localhost). Chưa commit/push/deploy.
