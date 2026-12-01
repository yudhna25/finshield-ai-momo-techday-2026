# FinShield — Hướng redesign / nâng cấp thiết kế (30/11/2026)

Người viết: Claude (vai PM + UX/UI Designer). Trạng thái: **đề xuất, chờ Team Lead chọn**. Chưa sửa mã theo các hướng này. Bổ sung cho `UI_REDESIGN_BRIEF.md`.

## Chẩn đoán nhanh (từ ảnh chụp điện thoại thật của Team Lead)

1. **Thanh trên quá dày:** 2 hàng nút 48px chiếm ~130px chiều cao trên 812px. Mọi nút cùng trọng lượng nên không nút nào nổi bật.
2. **Thẻ lồng thẻ:** viền khung ngoài + viền thẻ trong + nền xám (trang Tự vệ) làm nội dung hẹp còn ~60% màn hình.
3. **Thiếu thứ bậc:** chữ hiển thị Tektur dùng cho mọi tiêu đề, kể cả tiêu đề thẻ nhỏ. Mắt không biết nhìn đâu trước.
4. **Nút nổi chồng lên nội dung:** nút Trợ lý AI (đã thu nhỏ hôm nay) và nút Quét QR nổi cùng góc dưới.
5. **Logo tạm:** lưới 3×3 đọc như icon "ứng dụng", không gợi tới chống lừa đảo (concept mới: `deliverables/brand/logo/concepts/`).

## Bài học từ sản phẩm thật

- **Cảnh báo theo ngữ cảnh, không phải banner thường trực:** Robinhood chỉ hiện cảnh báo khi phát hiện người dùng đang gọi điện; Revolut kiểm tra cuộc gọi và hiện banner khẩn khi người gọi không xác minh được. FinShield đã có công tắc "đang nghe điện thoại" — nên biến nó thành trạng thái thay đổi cả màn hình kết quả, không chỉ một ô bật/tắt.
- **Cảnh báo phải gọi đúng tên chiêu lừa:** Santander gắn cảnh báo riêng cho từng loại lừa; cảnh báo chung chung gây "mệt cảnh báo". Kết quả của FinShield nên mở đầu bằng tên chiêu ("Giả shipper thu hộ") trước điểm số.
- **Ma sát đúng lúc:** chờ ~5 giây trước khi nút xác nhận bật, kèm lời cảnh báo nêu loại lừa, được dùng trong các thử nghiệm giảm lừa đảo. FinShield đã có Cooling-Off 15s — giữ, nhưng chỉ bật ở mức nguy cơ cao.
- **Người lớn tuổi:** bố cục đơn giản, ít lựa chọn mỗi màn hình giúp giảm thao tác sai.

## Ba hướng đề xuất

### Hướng 1 — "Tinh gọn" (Upgrade, rủi ro thấp) ← khuyến nghị trước hạn 03/12
Giữ hệ màu carbon/lime/UV và Tektur; sửa cấu trúc:
- Thanh trên 1 hàng trên di động: logo + công tắc chế độ; Dễ đọc / Hướng dẫn / Sáng-Tối gom vào một nút menu (vùng chạm 48px).
- Bỏ khung lồng: mỗi màn chỉ một lớp thẻ; khoảng cách 16/24px thay cho viền.
- Tektur chỉ cho tiêu đề trang và kết quả; tiêu đề thẻ dùng Be Vietnam Pro đậm.
- Một nút nổi duy nhất (Quét QR); Trợ lý AI chuyển vào thanh đáy hoặc thẻ đầu trang chủ.
- Ước lượng: 0,5–1 ngày, ít ảnh hưởng test.

### Hướng 2 — "Phòng soi UV" (Redesign có cá tính)
Đẩy mạnh ý "bằng chứng nổi khối dưới đèn UV": màn kết quả nền tối, vùng bị sửa phát sáng lime, chuyển động "quét" khi phân tích; logo concept A (cột nổi) làm hạt nhân cho loader và biểu đồ.
- Mạnh cho demo/video chấm thi; rủi ro: nền tối ít thân thiện với người lớn tuổi, tốn 2–3 ngày.

### Hướng 3 — "Ngân hàng điềm tĩnh" (Redesign an toàn, tin cậy)
Nền sáng, nhiều khoảng trắng, màu nhấn ít, cảnh báo dạng thẻ lớn một hành động (giống luồng cảnh báo của ngân hàng số).
- Dễ đọc nhất; rủi ro: lẫn với ứng dụng ngân hàng khác, mất cá tính "bằng chứng nổi khối".

**Khuyến nghị:** làm Hướng 1 ngay (trước 03/12), mượn 1–2 khoảnh khắc của Hướng 2 cho màn kết quả và loader (vì đó là phần BGK xem trong video).

## Nguồn

- Robinhood/cảnh báo theo ngữ cảnh: https://uxplanet.org/i-opened-my-credit-card-app-while-on-a-call-this-ux-surprised-me-f32303369809
- Santander cảnh báo theo loại lừa: https://finextra.com/newsarticle/33649/banco-santander-issues-in-app-fraud-warnings-for-mobile-transactions
- Ma sát có chủ đích: https://www.threatmark.com/smart-friction/ · https://www.11fs.com/article/positive-friction-why-a-little-resistance-helps
- Giao diện giảm khả năng bị lừa: https://dev.to/james_smith_543/designing-user-interfaces-that-reduce-scam-susceptibility-4a5b
- Người lớn tuổi: https://smashingmagazine.com/2025/06/can-good-ux-protect-older-users-digital-scams/
- Revolut chặn lừa đảo bằng AI: https://dataconomy.com/?p=90062
