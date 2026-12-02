# Báo cáo 20261202-2048 · Khoan chuyển.

- Thời gian GMT+7 20:48, 02/12/2026
- Codex · Lead Engineer + Acting Lead Developer
- T-017 · [Bàn giao](../handoffs/20261202-2048_workspace_khoan-chuyen.md)

## Thiết kế và nội dung

- Dàn trang ấn phẩm giấy ngà, mực đen và đỏ cảnh báo. Cắt chéo ở bìa lặp lại trong chuyển trang. Mỗi đoạn trong câu chuyện có bố cục riêng. PDF kết ở trạng thái tĩnh, các thao tác HTML có bản diễn giải phù hợp khi in.
- Mượn nguyên tắc tổ chức lưới bất đối xứng từ [BCN Més](https://www.behance.net/gallery/52600277/BCN-Ms-newspaper-redesign), nguyên tắc nhấn chữ từ [Editorial Design](https://www.behance.net/gallery/245992681/Editorial-Design-Visual-Systems-Bold-Typography) và [Pinterest Headline Styles](https://guide.pinterest.com/design/headline-styles/). Không nhúng ảnh từ các tham chiếu.
- Nguồn số liệu là khảo sát [NCA 2024](https://baohiemxahoi.gov.vn/chidaodieuhanh/Pages/thong-tin-bao-chi.aspx?CateID=0&ItemID=24154&OtItem=date) do Bảo hiểm xã hội Việt Nam dẫn lại và `docs/research/EVAL_RESULTS.holdout.md` cho thử nghiệm. Ghi rõ ca tổng hợp, các kế hoạch SDK và liên ngân hàng.

## Kiểm chứng

- Playwright ngoại tuyến ở 1664 × 989, 1000 × 640 và 390 × 844. Font và ảnh tải từ cùng tệp, không có request mạng hay lỗi JavaScript. Kiểm mốc cuộc gọi, chọn màn hình, mục lục, ghi chú, chuyển nhanh và giảm chuyển động. Bộ đếm chạy đủ 15 giây ở 1664 × 989 và về 15 khi rời slide.
- Soát bố cục tĩnh cả 10 slide, kiểm chữ ngoài vùng và chồng chữ giữa các khối. Xử lý một lỗi tương phản ở trạng thái rê chuột của mốc cuộc gọi.
- PDF có 10 trang, font nhúng và 3 liên kết. Giải mã QR từ ảnh render trang 10 ra `https://finshield-ai-phi.vercel.app/kiem-tra`. Kiểm không có em dash trong nội dung trích xuất.
- Cử chỉ vuốt đã thử trong Chromium giả lập cảm ứng. In trực tiếp từ slide đang mở tạo cùng 10 trang và trở về đúng slide.
- `git diff 0de20a7` trên đường dẫn HTML, hình và PDF của v3.3 không có thay đổi.

## Lượt chỉnh 20:59

- Đưa FinShield AI lên bìa, giảm cỡ và nới khoảng cách chữ của một số tiêu đề, đưa màu đỏ từ nền toàn slide về vùng cảnh báo. Mockup bìa tăng kích thước và giảm độ nghiêng.
- Viết lại các tiêu đề và ghi chú trình bày, gắn số liệu NCA về việc nạn nhân tìm người thân với giải pháp nhờ kiểm tra. Nêu ba vai trò AI, năm lớp xử lý và điều kiện chuyên viên duyệt. Giải thích vì sao ba ca bị báo an toàn trước bản sửa.
- Kiểm ngoại tuyến ở ba khung 1664 × 989, 1000 × 640, 390 × 844. Kiểm chuyển nhanh, các mốc cuộc gọi, đổi màn hình, mục lục, bộ đếm 15 giây và giảm chuyển động. Không lỗi JavaScript. PDF 10 trang, ba liên kết, font nhúng, QR trỏ đúng trang Kiểm tra.
