# Bàn giao Consumer Shield
Khanh / Lane 1 · 26/11/2026 · T-010B, T-013 · feat/lane-1-ai-core

Task 5 cung cấp analyzeShieldInput cho luồng Consumer. Caller truyền repos, hmacSecret và callback onEvent. Hàm trả RiskVerdict và tự ghi AUTO_SIGNAL khi đạt ngưỡng. Caller tránh ghi lại cùng cảnh báo.

Để chạy live, cấu hình DeepSeek và Supabase phía server theo .env.example. Client giữ một lượt trong audit_logs trước mỗi yêu cầu DeepSeek. Khi kho hạn mức lỗi, Consumer chuyển sang đánh giá bằng luật. Bộ test dùng dịch vụ giả lập. Còn kiểm chứng kết nối thật và triển khai Task 6 cho Ops.
