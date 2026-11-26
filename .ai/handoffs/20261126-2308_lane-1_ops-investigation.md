# Bàn giao Task 6 · Ops Investigation
Lane 1 · Khanh / Codex · 26/11/2026 · feat/lane-1-ai-core

Lane 3 gọi runOpsInvestigation(alert, { repos }, onEvent) từ src/lib/ai/ops-agents.ts. Callback nhận agent_step ở đầu và cuối mỗi bước, sau cùng nhận result. Route của Lane 3 chịu trách nhiệm lưu hồ sơ và bản nháp. Chuyên viên duyệt bản nháp riêng.

Mỗi bước có tối đa 12 giây và có thể chuyển sang phương án dự phòng độc lập. Đồ thị xét tối đa 500 cảnh báo gần nhất. Khi thiếu định danh và loại lừa đảo, luật dự phòng dùng khóa riêng của vụ việc để tránh khớp rộng. Chưa chạy DeepSeek thật. Tiếp theo là Task 7.
