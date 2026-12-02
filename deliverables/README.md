# Deliverables Guide & Hard Submission Checklist

> Dựa trên `docs/contest/raw/exam.json` và Điều 10, Điều 14, Điều 31 của `the-le-cuoc-thi.pdf`.  
> **Hạn chót nộp bài:** `23:59:59, 03/12/2026` (GMT+7) | **Mục tiêu hoàn thành nội bộ:** `18:00, 03/12/2026`.  
> **Cổng nộp bài:** `https://docs.google.com/forms/d/e/1FAIpQLSc0C4Zcc_ILiL-DEC-S5nYjgwH29vYtT9J-qAIMGe3DMcJH8A/viewform?usp=dialog`

---

## 1. Bốn thành phần bài nộp bắt buộc

| Thành phần | Thư mục lưu | Định dạng & Giới hạn cứng | Kiểm tra bắt buộc trước khi nộp |
| :--- | :--- | :--- | :--- |
| **1. Sản phẩm (Hướng dẫn sử dụng)** | `deliverables/product-guide/` | **PDF, tối đa 1 trang A4** | Có link URL online chạy được ngay (mở ẩn danh không lỗi); có tài khoản demo hoặc nút 1-click sandbox; có luồng test nhanh 2–3 phút cho BGK; **không vượt quá 1 trang A4**. |
| **2. Mã nguồn** | `deliverables/submission-zip/` | **Tệp nén `.zip`** chứa toàn bộ mã nguồn + `README.md` | `README.md` khai báo đủ: cách chạy, công nghệ, **Tài sản có sẵn**, **OSS licenses**, **Công cụ AI đã dùng**, **Nguồn dữ liệu & căn cứ pháp lý**. Giải nén sang thư mục sạch và test chạy lại từ đầu thành công. Không chứa `.env` hay secret thật. |
| **3. Tài liệu mô tả (Slide)** | [PDF v3.3](../deliverables/pitch-deck/pdf/FinShield_AI_Pitch_MoMo_Tech_Contest_2026.pdf) · [HTML trình chiếu](../deliverables/pitch-deck/html/deck.html) | **PDF, tối đa 10 trang** | PDF 10 trang đã duyệt để nộp. Nêu vấn đề, giải pháp, kiến trúc AI, kiểm chứng và tác động. Dùng cùng PDF cho Chung kết 11/12 và giữ nguyên sau khi nộp. |
| **4. Video giới thiệu** | `deliverables/demo-video/` | **MP4, tối đa 3 phút (<= 180 giây)** | Quay **sản phẩm đang chạy thật** (không chỉ slide/mockup). Phần vượt quá 3 phút sẽ **không được xem**. Khuyến nghị độ dài `2:35 – 2:55`, có phụ đề/voice rõ ràng. |

---

## 2. Lưu ý vận hành sau khi nộp bài

- **Chống sửa sau hạn chót (Điều 10.5 & 31.4):** Sau `23:59:59 ngày 03/12/2026`, tuyệt đối không push code thay đổi hành vi sản phẩm lên deployment link đã nộp, không thay thế slide hay tài liệu.
- **Duy trì uptime (Điều 10.4):** Hệ thống online phải hoạt động ổn định 24/7 từ lúc nộp cho đến hết ngày **11/12/2026** để Ban Giám khảo đánh giá ở Vòng Sơ loại và trình diễn ở Chung kết.
- **Nộp nhiều lần (Điều 10.3):** Nếu phải nộp lại trước hạn chót, BTC chỉ tính bài nộp gần nhất trước `23:59:59, 03/12/2026`.
