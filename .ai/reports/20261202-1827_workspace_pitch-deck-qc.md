# Báo cáo 20261202-1827 · Slide FinShield v3.3

- Thời gian GMT+7 18:27, 02/12/2026
- Codex · Lead Engineer + Acting Lead Developer
- T-017 · [Bàn giao](../handoffs/20261202-1827_workspace_pitch-deck-qc.md)

## Thay đổi

- Slide 4 dùng chủ ngữ người dùng ví điện tử chưa thành thạo công nghệ và nêu tình huống bị giục chuyển.
- Slide 6 trình bày bốn màn hình thật. Trang chủ có các bài cảnh báo mẫu. Tự vệ minh họa phần cần làm khi lỡ chuyển tiền. Slide 7 phóng ảnh đồ thị vào các nút và liên kết.
- Slide 8 giải thích ba ca lừa đảo bị báo an toàn và nêu đủ ngưỡng 500.000 đ và 20 ký tự trong điều kiện đã sửa. Đối chiếu `src/lib/ai/consumer-agent.ts` và kết quả holdout 01/12.
- Slide 9 thay ảnh API bằng phần nhập và kết quả trả về, có liên kết tài liệu. Ba giai đoạn phân biệt phần đang chạy, SDK dự kiến và đề xuất liên ngân hàng. Slide 10 đổi câu kết và làm rõ đường đi từ QR tới bộ mẫu.
- Chuẩn hóa tên khai báo font thành Be Vietnam Pro và JetBrains Mono theo `DESIGN.md`. Phím Enter khi focus vào liên kết sẽ mở liên kết.

## Kiểm chứng

- Chromium `?qa` sạch, tải đủ ảnh. Render PDF ở 1280 × 720 để đối chiếu bố cục.
- PDF có 10 trang, 960 × 540 pt mỗi trang, font nhúng và 3 liên kết trên trang 1, 9, 10. Bản xem nhanh và ảnh các slide đã chỉnh nằm trong `deliverables/pitch-deck/html/preview/`.
- Playwright kiểm 11 lần chuyển trên mỗi khung 1664 × 989, 1280 × 720, 1000 × 640 và 390 × 844. Bấm phím liên tiếp, ghi chú, nhấp chuyển slide, phím Enter trên liên kết và giảm chuyển động đều đạt. Không có lỗi JavaScript.

## Rà soát sau hook thiết kế

- Bỏ nhãn phụ mới trong thẻ API của slide 9, đưa đối tượng sử dụng vào phần mô tả. Bản render có 48 px khoảng trống ở mép trên và dưới nội dung thẻ.
- Đối chiếu với bản trước và đo bằng Chromium ở khung 1280 × 720. Tám vị trí bị cảnh báo `cramped-padding` có khoảng cách từ chữ tới mép được báo ít nhất 8,2 px. Công cụ đọc nhầm căn giữa bằng flex/grid thành thiếu khoảng đệm. Lưu ngoại lệ cho đúng quy tắc này trên `deck.html` bằng Impeccable CLI.
- Năm cảnh báo về quầng sáng bìa và nhãn mục đã có từ bản trước. `?qa` sạch, bốn lượt chuyển quanh slide 9 và phím Enter trên liên kết đạt. PDF xuất lại có 10 trang, font nhúng và 3 liên kết.

## QC ảnh điện thoại và nội dung slide 4

- Slide 4 in đậm “Người dùng ví điện tử chưa thành thạo công nghệ” và “có thể đã bị chuyển cho kẻ xấu”, đồng bộ ghi chú nói.
- Cộng đồng chụp mới ở chế độ sáng, 1170 × 2532, từ demo in-memory dùng bài mẫu sẵn có. Ẩn riêng nút phát triển khi chụp. Soát ảnh gốc và PDF thấy đủ biểu tượng và nhãn Trang chủ.
- Kiểm tra cả 6 mockup ở chế độ in và 3 kích thước trình chiếu (1664 × 989 DPR 1,5, 1000 × 640 và 390 × 844 có giảm chuyển động). Ảnh giữ đúng tỷ lệ và không đè nhau. Dynamic Island cách vùng ảnh ít nhất 6,32 px ở kích thước thiết kế. Chuyển slide đạt, không lỗi JS. PDF 10 trang, 3 liên kết và font nhúng.

## QC tỷ lệ iPhone 16 Pro Max

- Khung CSS dùng tỷ lệ thân 77,6 : 163 và màn hình 1320 : 2868 theo [thông số Apple](https://support.apple.com/en-us/121032). Dynamic Island và thanh điều hướng hệ thống nằm trong vùng trống của khung. Bốn ảnh FinShield chụp tại demo in-memory ở 1284 × 2580 px. Ảnh Kết quả dùng ca tổng đài mô phỏng đạt 95/100.
- Đo cả sáu mockup ở chế độ in và 3 kích thước trình chiếu. Tỷ lệ cao/rộng thân đo được 2,1005. Màn hình nằm giữa viền và cả bốn góc ảnh nằm trong vùng bo. Kiểm lại PDF sau khi chỉnh vị trí màn hình trong bản in. Không có lỗi JS. PDF 10 trang, 3 liên kết, font nhúng.
