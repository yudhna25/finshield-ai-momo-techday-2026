# Báo cáo Task 6 · Điều tra và mô phỏng chính sách
Lane 1 · 26/11/2026 · T-010B, T-008, T-013

Luồng Ops tổng hợp bằng chứng, dựng đồ thị hai bước rồi tạo luật DRAFT_BY_AI. Phần mô phỏng chạy luật trên bản sao tạm thời, dùng tín hiệu Layer 1; nhãn kỳ vọng chỉ dùng để đếm kết quả. Tập đánh giá có 82 tình huống hư cấu, gồm 20 tình huống hợp lệ và 6 tình huống prompt injection. Bộ mẫu có 6 bản ghi tham khảo.

npm test đạt 75/75. npm run typecheck thành công. Test Ops bao phủ thứ tự sự kiện, hết thời gian, một bước lỗi, giới hạn điều kiện và tác động của luật trên tên miền giả lập. Chưa đo hiệu năng hoặc độ chính xác của mô hình live.
