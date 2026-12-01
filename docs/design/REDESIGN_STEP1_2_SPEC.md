# Redesign bước 1–2 — spec đã chốt (Team Lead, 30/11/2026)

Nguồn: phiên chất vấn 3 vòng (Q1–Q26) giữa Team Lead và Claude; tham chiếu Threads (ảnh feed tối, ngăn kéo "Bảng feed", video kéo để làm mới).
Hạn: bước 1 + 2 xong trong ngày 30/11. Bước 3 (hiệu năng + review UX/UI) chất vấn riêng sau.

## Nền tảng
- **Đen trắng toàn bộ.** Bỏ lime/tím UV; bỏ hình minh hoạ voxel. Chỉ giữ màu rủi ro (đỏ nguy hiểm, cam cảnh giác, xanh an toàn).
- **Mặc định nền đen chữ trắng cho mọi chế độ**; nút Sáng/Tối vẫn còn. `/guardian` giữ khoá sáng (người thân).
- **Chữ:** bỏ Tektur; toàn bộ Be Vietnam Pro; JetBrains Mono cho số liệu (Chuyên viên). Logo giữ Manrope ("Nếp lật").
- **Hai chế độ (như Claude chat vs Claude Code):**
  - Người dùng: đen dịu `#0A0A0A`, bo 16px, chữ to, thoáng, một việc chính mỗi màn.
  - Chuyên viên: đen tuyệt đối `#000`, góc 8px, dày thông tin, số mono, kẻ mảnh + hiệu ứng: (a) quầng sáng theo con trỏ trên thẻ, (b) viền thẻ tự vẽ khi tải, (c) lưới chấm + hạt nhiễu nền, (d) số đếm tăng dần + chấm trực nhấp nháy, (e) dòng trạng thái gõ kiểu terminal, (f) chuyển chế độ: logo gập như lật trang.

## Khung ứng dụng
- **Điện thoại — thanh trên:** ☰ trái · logo giữa · nút Trợ lý AI phải (bỏ FAB). Cuộn xuống ẩn, cuộn lên hiện.
- **Ngăn kéo (☰):** trượt từ trái, đẩy nội dung sang phải + thu nhỏ + bo góc + tối đi. Nội dung: tiêu đề "Bảng tin" + nút + (đăng cảnh báo) · 2 nút vuông Dễ đọc / Sáng-Tối · thẻ danh sách (Người dùng: Dành cho bạn, Đã xác minh, Mới nhất, Hướng dẫn; Chuyên viên: Duyệt bài, Cảnh báo, Điều tra, Luật, Thống kê) · dưới cùng công tắc Người dùng/Chuyên viên.
- **Máy tính (≥1024px):** thanh bên trái cố định chứa các mục trên.
- **Thanh đáy:** thanh liền mép (không phải viên thuốc nổi), đổi theo giao diện (tối: nền đen icon trắng; sáng: nền trắng icon đen), kẻ mảnh phía trên, không chữ (chữ hiện khi bật Dễ đọc); icon thường mờ ~55%, icon đang chọn 100% + tô đặc + nảy; nút Quét QR giữa = tròn trắng icon đen.

## Trang chủ (kiểu Threads)
- Ô "Có gì mới?" đầu trang → mở trình đăng bài. **Không** có dải "Kiểm tra nhanh".
- Bảng tin một cột; bộ lọc Dành cho bạn / Đã xác minh / Mới nhất (trong ngăn kéo/thanh bên).
- Thẻ bài: avatar ẩn danh chữ cái đầu · ✓ cạnh tên nếu đã xác minh · "Bài mẫu" + loại chiêu lừa bằng chữ xám cạnh thời gian · số TK/trang web trong khối viền mảnh · hàng nút Đồng tình (tay giơ, "tôi cũng gặp"), Bình luận, Chia sẻ, Lưu; Báo cáo trong menu "…".
- **Kéo để làm mới:** kéo → logo trên thanh trên mờ xám, mảng lật gập theo độ kéo; thả → phần sáng chạy trái→phải qua logo + chữ như thanh tiến trình, vòng xoay nhỏ trong bảng tin; xong → bài mới hiện lần lượt. Máy tính: nút "Tải lại" cùng hiệu ứng.

## Micro-interaction (mạnh: lò xo, rung nhẹ điện thoại, hiệu ứng lớn ở thao tác quan trọng; tắt khi giảm chuyển động)
- Bảng tin: Đồng tình nổ hạt + số lật; Bình luận; Chia sẻ (sheet trượt lên); Báo cáo (xác nhận + lắc); Lưu; mở bài chi tiết; bài mới trượt vào; khung xương lấp lánh.
- Đăng bài: sheet trượt lên có nảy; đếm ký tự; nút gửi → tiến trình → ✓; bài bay vào đầu bảng tin; lỗi rung lắc.
- Kiểm tra: dán → ô nhập loé viền; thêm ảnh → ảnh bay vào; đang soi có tia quét; điểm đếm tăng, thẻ kết quả mở theo thứ tự; Sao chép → ✓.
- Quét QR: khung "thở"; bắt mã → khoá khung + rung + flash.
- Trợ lý AI: nút thanh trên phóng thành khung chat; ba chấm đang gõ; trả lời hiện dần; gợi ý nhanh bật lên.
- Khung: chuyển tab (icon đổi hình + nảy); ngăn kéo (đẩy + thu nhỏ); Sáng/Tối (vòng tròn lan từ nút); Dễ đọc (chữ phóng mượt); chuyển chế độ (logo gập); toast; nhấn giữ lún; ô nhập viền sáng khi gõ.
- Tự vệ/Tôi: checklist tick có nét vẽ; nút gọi có vòng lan; công tắc trượt nảy.

## Bước 2
- **Preloader:** lần đầu mỗi phiên; mảnh dưới trượt lên → mảnh trên rơi xuống, mảng lật gập → chữ FinShield hiện trái→phải → mờ vào trang. 0,9–1,6 s (cắt sớm nếu tải xong), chạm để bỏ qua; giảm chuyển động → logo tĩnh 0,3 s.
- **Chờ chuyển trang:** thanh tiến trình trắng mảnh mép trên; mảng lật logo gập–mở lặp; khung xương đúng bố cục trang đích + lấp lánh; `loading.tsx` cho từng nhóm trang.

## Phạm vi & quy trình
- Làm lại bố cục: khung ứng dụng + trang chủ. Các trang khác: đổi sang đen trắng qua token + đủ tương tác, không xếp lại bố cục. Không đổi API/dữ liệu.
- Tìm kiếm (trên bảng tin đã tải + bài mẫu, gợi ý chuyển sang Kiểm tra): **để sau** nếu còn thời gian.
- Làm trên nhánh hiện tại; kiểm tra 375/1366 × sáng/tối + đủ test sau mỗi phần; không deploy khi Team Lead chưa xem.
- Thứ tự: token → khung → trang chủ + kéo làm mới (**mốc xem 1**) → hai chế độ + hiệu ứng Chuyên viên → micro-interaction → preloader + màn chờ (**mốc xem 2**).
