# Ghi chú Lane 2 (Dương) gửi Team Lead / Lane 1 / Lane 3

Cập nhật: 27/11/2026 (sau khi PR #1 được merge và Lane 1/3 tích hợp). Lane 2 chỉ sửa trong thư mục của mình;
các việc dưới đây chạm file dùng chung hoặc lane khác nên cần người phụ trách làm.

## Đã xong (cảm ơn Lane 1 / Lane 3) — giữ lại để tra cứu

- Repo Supabase qua `getServerRepos()`, `alerts.getByVerdictId`, bảng `guardian_nudges` (Migration 003),
  Private Broadcast `guardian:${token}` có JWT, ẩn menu Navbar trên `/guardian/*`.
- AI thật (`analyzeShieldInput`) trong `resolveAnalyzer()`, tín hiệu AUTO_SIGNAL có `accountHash` / `deviceHash`.

## Việc mới — cần Lane 3 (Supabase)

0. **[Lỗi trên `main`, chế độ demo không có Supabase] `getServerRepos()` cache bằng biến module**
   (`src/lib/db/index.ts`, `cachedRepos`). Next.js đóng gói mỗi route thành bundle riêng nên mỗi route có kho
   in-memory riêng: cảnh báo do `/api/shield/analyze` ghi thì `/api/shield/guardian`, `/api/shield/report` và
   `/api/ops/*` đều không thấy (đã thử: báo cáo / nhờ người thân trả 404). Lane 2 đã tạm vá phía mình bằng
   `globalThis` trong `_lib/repos.ts`, nhưng `/api/ops/*` vẫn tách riêng. Sửa tận gốc: lưu `cachedRepos` trên
   `globalThis` (giống `__finshieldGuardianNudges`). Supabase thì không bị vì dữ liệu nằm ở DB.
1. **Cho phép mã `ESCALATED_STOP` trong bảng `guardian_nudges`** (sửa CHECK ở Migration 004, hoặc thêm cột
   `escalated_stop_at TIMESTAMPTZ` cho `guardian_requests`).
   - Lý do: chống "đốt link". Kẻ gian cầm link bấm "Tôi đã gọi nói chuyện" trước thì người thân thật không còn
     khuyên DỪNG được (409). Lane 2 đã cho phép **nâng** "đã gọi" → "Khuyên DỪNG" (không bao giờ hạ), lưu thành
     sự kiện nội bộ `ESCALATED_STOP` trong kho lời nhắn (`_lib/guardian-nudges-store.ts`).
   - Hiện trạng: chạy đúng ở chế độ bộ nhớ. Trên Supabase, nếu chưa có migration thì `add` bị CHECK chặn và API
     trả **503** kèm hướng dẫn người thân dùng lời nhắn "Tắt cuộc gọi, gọi lại cho tôi" (vẫn hoạt động).
2. **Dùng cột `sender_on_call`** (Migration 003 đã có cột) — cần thêm trường `senderOnCall` vào
   `CreateGuardianInput` (`src/shared/db-interfaces.ts`) và ghi vào bảng; khi đó Lane 2 bỏ quy ước dòng
   `ON_CALL_SUMMARY_LINE` trong `risk_summary`.
3. **Giới hạn tạo link người thân** đang lưu trong bộ nhớ từng instance (5 link / 15 phút / IP,
   `_lib/rate-limit.ts`). Nếu muốn chặn chắc chắn trên Vercel thì cần bảng đếm trên Supabase (không bắt buộc).

## Cần Team Lead — file dùng chung

4. **Đổi tên giá trị `APPROVED`** trong `GuardianRespondSchema` / `GuardianDecisionStatus` / CHECK của
   `guardian_requests.status` thành `CALLED_SENDER`: lựa chọn này nghĩa là "người thân đã gọi nói chuyện",
   không phải "đã duyệt". Nhật ký đang ghi `GUARDIAN_CALLED_SENDER` / `GUARDIAN_ESCALATED_STOP`.
5. **`package.json`: thêm `allowScripts` cho esbuild và sharp** trên `main` (vẫn chưa có).
6. **Kiểm tra lại Navbar tràn ngang trên điện thoại 375px** (trước đây rộng 511px, đẩy lệch bảng Phanh 15 giây).
7. (Không bắt buộc) `costVnd` cho từng sự kiện `stage` nếu muốn hiện chi phí từng tầng như spec.

## Cần Lane 1 (Khanh) xác nhận

8. **Ngưỡng ảnh gửi nguyên byte:** hiện chỉ gửi nguyên gốc khi ảnh ≤ 1,5 MB **và** ≤ 1600px
   (`MAX_CLIENT_IMAGE_DIMENSION`). Ảnh chụp màn hình điện thoại cao 2340–2796px nên gần như luôn bị vẽ lại
   qua canvas → mất dấu vết ELA/EXIF thật. Đề xuất: **bỏ trần 1600px khi ảnh vẫn ≤ 1,5 MB** (chưa vượt giới hạn
   base64 2,2 triệu ký tự ≈ 1,65 MB, nên KHÔNG thể nâng lên 1,8 MB). Lane 2 chờ Khanh xác nhận ELA/DeepSeek
   của Lane 1 xử lý được ảnh cao ~2800px rồi mới đổi.
9. **Thử 10 câu giao dịch bình thường tự gõ** (vd "Mẹ ơi chuyển con 500k đóng tiền học") không bị chấm rủi ro
   cao — giám khảo AI của MoMo chắc chắn sẽ thử kiểu này.
10. Ảnh mẫu trong `public/samples/` (sinh bằng `tests/consumer/generate-samples.ts`): bill JPEG đa thế hệ có EXIF
    `Adobe Photoshop 2026 (Synthetic Sample)`, vùng số tiền tại `bboxZone {x:0.18,y:0.32,w:0.64,h:0.14}`.
