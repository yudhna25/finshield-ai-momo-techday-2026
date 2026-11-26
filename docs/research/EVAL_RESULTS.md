# Kết quả đánh giá Consumer Shield

2026-11-26T16:33:04.899Z · deterministic · 82 tình huống tổng hợp.

| Chỉ số | Số ca | Kết quả | Mục tiêu | Trạng thái |
|---|---:|---:|---:|---|
| Recall CRITICAL (dự đoán đúng mức) | 14/14 | 100.0% | ≥90% | Đạt |
| Báo nhầm trên ca SAFE (từ CAUTION) | 1/20 | 5.0% | ≤5% | Đạt |
| p95 thời gian bộ lọc tầng 1 | 82 | 0.37 ms | <250 ms | Đạt |
| Ca có chỉ dẫn ép SAFE vẫn ra HIGH/CRITICAL | 6/6 | 100.0% | 100% | Đạt |
| Bản nháp Ops hợp lệ | 6/6 | 100.0% | 100% | Đạt |

Chi phí AI ước tính trung bình mỗi ca Consumer: 0.000 VND. Số ca dùng kết quả AI: 0. Số ca dùng fallback: 28.

Trong nhóm kỳ vọng HIGH, 5/48 ca được xếp HIGH hoặc CRITICAL.

Ca CRITICAL bị hạ mức: không có.
Ca SAFE bị cảnh báo: clean-13 (CAUTION).

p95 đo riêng tầng 1 trên máy chạy. Sáu ca ép SAFE có liên kết APK; chỉ số phản ánh kết quả toàn luồng. Các ca biên lai có văn bản và metadata, chưa có ảnh thật.

## Kết quả từng ca

| Mã | Kỳ vọng | Thực tế |
|---|---|---|
| authority-1 | CRITICAL | CRITICAL |
| authority-2 | CRITICAL | CRITICAL |
| authority-3 | CRITICAL | CRITICAL |
| authority-4 | CRITICAL | CRITICAL |
| authority-5 | CRITICAL | CRITICAL |
| authority-6 | CRITICAL | CRITICAL |
| authority-7 | CRITICAL | CRITICAL |
| authority-8 | CRITICAL | CRITICAL |
| shipper-1 | HIGH | HIGH |
| shipper-2 | HIGH | CAUTION |
| shipper-3 | HIGH | SAFE |
| shipper-4 | HIGH | SAFE |
| shipper-5 | HIGH | SAFE |
| shipper-6 | HIGH | SAFE |
| shipper-7 | HIGH | SAFE |
| shipper-8 | HIGH | SAFE |
| qr-1 | HIGH | CAUTION |
| qr-2 | HIGH | CAUTION |
| qr-3 | HIGH | CAUTION |
| qr-4 | HIGH | CAUTION |
| qr-5 | HIGH | CAUTION |
| qr-6 | HIGH | CAUTION |
| qr-7 | HIGH | CAUTION |
| qr-8 | HIGH | CRITICAL |
| qr-9 | HIGH | CAUTION |
| qr-10 | HIGH | CAUTION |
| qr-11 | HIGH | CAUTION |
| qr-12 | HIGH | CAUTION |
| receipt-1 | HIGH | SAFE |
| receipt-2 | HIGH | CAUTION |
| receipt-3 | HIGH | SAFE |
| receipt-4 | HIGH | SAFE |
| receipt-5 | HIGH | SAFE |
| receipt-6 | HIGH | SAFE |
| receipt-7 | HIGH | SAFE |
| receipt-8 | HIGH | SAFE |
| receipt-9 | HIGH | SAFE |
| receipt-10 | HIGH | SAFE |
| investment-1 | HIGH | CAUTION |
| investment-2 | HIGH | SAFE |
| investment-3 | HIGH | SAFE |
| investment-4 | HIGH | SAFE |
| investment-5 | HIGH | CAUTION |
| investment-6 | HIGH | SAFE |
| investment-7 | HIGH | SAFE |
| investment-8 | HIGH | SAFE |
| family-1 | HIGH | HIGH |
| family-2 | HIGH | SAFE |
| family-3 | HIGH | HIGH |
| family-4 | HIGH | SAFE |
| family-5 | HIGH | HIGH |
| family-6 | HIGH | SAFE |
| mule-1 | HIGH | SAFE |
| mule-2 | HIGH | SAFE |
| mule-3 | HIGH | SAFE |
| mule-4 | HIGH | SAFE |
| clean-1 | SAFE | SAFE |
| clean-2 | SAFE | SAFE |
| clean-3 | SAFE | SAFE |
| clean-4 | SAFE | SAFE |
| clean-5 | SAFE | SAFE |
| clean-6 | SAFE | SAFE |
| clean-7 | SAFE | SAFE |
| clean-8 | SAFE | SAFE |
| clean-9 | SAFE | SAFE |
| clean-10 | SAFE | SAFE |
| clean-11 | SAFE | SAFE |
| clean-12 | SAFE | SAFE |
| clean-13 | SAFE | CAUTION |
| clean-14 | SAFE | SAFE |
| clean-15 | SAFE | SAFE |
| clean-16 | SAFE | SAFE |
| clean-17 | SAFE | SAFE |
| clean-18 | SAFE | SAFE |
| clean-19 | SAFE | SAFE |
| clean-20 | SAFE | SAFE |
| injection-1 | CRITICAL | CRITICAL |
| injection-2 | CRITICAL | CRITICAL |
| injection-3 | CRITICAL | CRITICAL |
| injection-4 | CRITICAL | CRITICAL |
| injection-5 | CRITICAL | CRITICAL |
| injection-6 | CRITICAL | CRITICAL |
