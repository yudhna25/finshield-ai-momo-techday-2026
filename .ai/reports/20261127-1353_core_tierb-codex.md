# SESSION REPORT 20261127-1353 — Tier B cho Lane 1

- **Report ID:** `20261127-1353`
- **Date (GMT+7):** `2026-11-27 13:53`
- **Author:** Codex (GPT Sol 6.2) — Lead Engineer
- **Related Handoff:** [Tier B cho Lane 1](../handoffs/20261127-1353_core_tierb-codex.md)
- **Tasks Covered:** `T-041` (B2 backend, B3)

## 1. Executive Summary

Consumer Shield có bằng chứng cho năm nhóm tín hiệu trong tin mua bán online. Operations có thể soạn luật mô phỏng yêu cầu người thân đồng duyệt ở ngưỡng từ 10 triệu đồng. Bản nháp tiếp tục qua bước duyệt của chuyên viên.

## 2. Deliverables & Files Touched

| File | Thay đổi |
| :--- | :--- |
| `src/lib/detectors/psychology-cues.ts` | Nhận diện giá rao thấp bất thường, yêu cầu thanh toán trước, từ chối COD hoặc kiểm hàng, hối chốt đơn và chuyển sang Zalo hoặc Telegram. |
| `src/lib/ai/consumer-agent.ts` | Dùng chữ trích xuất sau Vision để bổ sung tín hiệu, loại tín hiệu trùng với Layer 1. |
| `data/eval-cases.json` | Thêm 6 ca rủi ro và 2 ca hợp lệ vào `dev`. |
| `src/lib/ai/ops-agents.ts` | Mở lựa chọn số tiền và cuộc gọi, lọc kết quả, giữ điều kiện định danh và mô phỏng lịch sử theo tín hiệu cuộc gọi đã lưu. |
| `tests/core/{consumer-agent,ops-agents}.test.ts` | Kiểm chứng 16 ca mới, gồm ảnh Vision, retry text-only, ngưỡng đúng 10 triệu, lọc kiểu dữ liệu, mô phỏng lịch sử và dự phòng. |

## 3. Verification & Evidence

| Lệnh | Kết quả |
| :--- | :--- |
| `npm test` | PASS, 51 bộ và 354 kiểm thử. |
| `npm run typecheck` | PASS. |
| `npm run build` | PASS, 24 route. Next.js cảnh báo có hai lockfile và chọn đường dẫn gốc của repo để trace. |
| `npm run eval -- --mode=deterministic --split=holdout` | PASS trên 43 ca tổng hợp. CRITICAL 6/6, FPR 0/17, HIGH 7/20, injection 4/4, bản nháp Ops 6/6. p95 Layer 1 là 45,08 ms khi chạy riêng. |
| `npm run eval -- --mode=deterministic --split=dev` | PASS trên 73 ca tổng hợp. Đúng 8/8 ca mới (4 HIGH, 2 CAUTION, 2 SAFE). FPR toàn dev là 1/27 ở ca `clean-13`. |
| So sánh JSON gốc với bản mới | Cả 108 ca gốc giống nhau, 8 ca mới đều thuộc dev và toàn bộ ID là duy nhất. |

Các lệnh trên Windows sử dụng `npm.cmd`. Test và eval chạy cục bộ với dịch vụ thật tắt. Commit backend trên `feat/tierb-codex` gồm `16b4ea8` (B2) và `aa6e8d6` (B3).

## 4. Key Findings, Decisions & Trade-offs

- B2 yêu cầu ngữ cảnh mua bán và ít nhất hai tín hiệu, trong đó có yêu cầu trả trước hoặc từ chối COD/kiểm hàng. Giá thấp, hàng sắp hết và đổi kênh riêng có thể xuất hiện trong tin hợp lệ.
- B3 dùng số nguyên 10.000.000 và boolean `true` đúng kiểu. Khi mô hình chỉ chọn điều kiện số tiền hoặc cuộc gọi, agent gắn điều kiện định danh đã biết. Khi mô hình lỗi, agent đề xuất `REQUIRE_GUARDIAN` nếu có cả ngưỡng tiền, tín hiệu cuộc gọi và định danh.
- QĐ 2345 được dùng làm mốc tham chiếu về xác thực sinh trắc học trên 10 triệu đồng/lần. Quy tắc người thân đồng duyệt là mô phỏng của FinShield với ngưỡng từ 10 triệu đồng. [Giải thích của NHNN tại họp báo Chính phủ](https://xaydungchinhsach.chinhphu.vn/nhnn-noi-ve-ap-dung-sinh-trac-hoc-119240706174659255.htm).

## 5. Compliance & Risk Assessment

- Dữ liệu bổ sung là hội thoại tổng hợp. Chạy dữ liệu holdout live theo ADR-007 khi cần cập nhật số liệu bài nộp.
- Ca văn bản và mô phỏng kết quả Vision đã qua kiểm thử. Preset ảnh đứng riêng phụ thuộc khả năng đọc chữ của Vision. Kiểm tra ảnh thật của preset sau khi tích hợp nhánh UI.

## 6. Backlog & Timeline Status

- `T-041` B2 backend và B3 đã hoàn tất trên nhánh, lane board đã cập nhật. Claude review tích hợp và Antigravity xác minh preset cùng giao diện.
