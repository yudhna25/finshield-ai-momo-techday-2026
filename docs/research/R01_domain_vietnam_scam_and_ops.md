# R01 — Nghiên cứu Bối cảnh Lừa đảo Tài chính Việt Nam & Khoảng trống Sản phẩm (2024–2026)

> **Phase:** Phase 1 Research | **Trạng thái:** Baseline hoàn thiện cho **ADR-001 (Hybrid A + B)**  
> **Mục tiêu:** Cung cấp số liệu thực tế Việt Nam (cho thiết kế AI & Slide Chung kết), 6 kịch bản lừa đảo cốt lõi, phân tích khoảng trống giải pháp hiện có, và quy tắc dữ liệu mô phỏng hợp pháp (Điều 12.4).

---

## 1. Bức tranh Thực tế tại Việt Nam (Số liệu Bộ Công an / A05 & NCA)

1. **Quy mô thiệt hại cực lớn:**
   - Năm **2024:** Tổng thiệt hại do lừa đảo trực tuyến tại Việt Nam ước tính **~18.900 tỷ đồng** (~740 triệu USD). Trung bình cứ **220 người dùng smartphone có 1 nạn nhân (`0,45%`)**.
   - Giai đoạn **2020–2025:** Tổng thiệt hại lũy kế gần **40.000 tỷ đồng** (riêng năm **2025** ước tính **hơn 8.000 tỷ đồng**).
   - **9 tháng đầu năm 2026:** Ghi nhận hơn **1.800 vụ** (giảm ~20% so với cùng kỳ 2025 nhờ xác thực sinh trắc học & chuẩn hóa SIM), nhưng tội phạm chuyển mạnh sang các chiêu thức tinh vi hơn như **Deepfake thế hệ mới**, OTT ẩn danh (Zalo, Telegram, Viber), ví điện tử và chiến dịch tấn công có chủ đích vào hệ thống tài chính.
2. **Hai con số "Vàng" định hình thiết kế sản phẩm của chúng ta (Báo cáo NCA 2024):**
   - **~89% nạn nhân** có trao đổi/kể lại với người thân, bạn bè về sự việc — nhưng thường là **SAU KHI đã mất tiền**.  
     -> *Thiết kế đột phá (Hướng A):* Đưa hành vi tham vấn người thân từ **"hậu kiểm hối tiếc"** lên **"tiền kiểm trước khi tiền rời ví"** qua tính năng **Cooling-Off + 1-Tap Family Guardian Co-Sign**.
   - Chỉ có **~45,69% nạn nhân** trình báo cơ quan chức năng — nghĩa là **hơn 54% vụ lừa đảo bị "mù thông tin"** đối với đội ngũ vận hành & phòng chống gian lận.  
     -> *Thiết kế đột phá (Hướng B):* Tự động ẩn danh hóa tín hiệu cảnh báo từ **Consumer Shield** đẩy trực tiếp vào **Agentic Fraud & SecOps Investigation Workspace** để đội ngũ fintech điều tra cụm chiến dịch (campaign clustering) và đẩy luật chặn mới ngược về bảo vệ hàng triệu người dùng khác theo thời gian thực!

---

## 2. Khoảng trống Giải pháp Hiện có (Tại sao chúng ta khác biệt?)

| Giải pháp hiện tại | Điểm mạnh | Điểm mù chết người (Khoảng trống) | Cách **FinShield AI (A + B)** lấp đầy |
| :--- | :--- | :--- | :--- |
| **Xác thực sinh trắc học ngân hàng / ví (QĐ 2345)** | Chặn rất tốt chiếm đoạt tài khoản (ATO) khi kẻ gian lấy trộm mật khẩu. | **Vô tác dụng trước Social Engineering:** chính nạn nhân tự quét mặt chuyển tiền vì bị dọa giả danh Công an hoặc dụ đầu tư. | Can thiệp ở **tầng nhận thức & ngữ cảnh trước khi quét mặt** (đọc ảnh chat/cuộc gọi, bóc tách áp lực tâm lý, bật Cooling-Off + Guardian Co-Sign). |
| **App tra cứu SĐT / Blacklist URL tĩnh** | Nhanh, miễn phí, cảnh báo tốt các số/link đã có nhiều người tố cáo. | Chậm hơn chiến dịch mới vài ngày; không đọc được ảnh chụp bill chuyển khoản giả, mã QR động, hoặc đoạn chat thao túng tâm lý. | **Đa phương thức + Vòng lặp khép kín:** Forensics ảnh/QR/URL + AI Agent điều tra cụm mule/phishing mới nổi và cập nhật Policy Rule ngay lập tức. |
| **Rule Engine truyền thống của Fintech Ops** | Tốc độ mili-giây, giải thích được, dễ kiểm soát. | Cứng nhắc trước biến thể lừa đảo ngôn ngữ tự nhiên; chuyên viên Fraud Ops mất `30–60 phút` ghép log thủ công cho 1 case. | **3-Agent Investigation Pipeline + Policy AST Engine:** Agent tự điều tra & gom bằng chứng trong `< 15 giây`, **Human Analyst duyệt 1-click** (không bao giờ để AI tự khóa oan tài khoản). |

---

## 3. Sáu (06) Kịch bản Lừa đảo Trọng tâm cần mô hình hóa

1. **Giả danh Cơ quan chức năng / VNeID / Công an / Thuế (Coercion & Isolation):**  
   *Dấu hiệu tâm lý:* đe dọa pháp lý ("liên quan đường dây rửa tiền"), ép giữ bí mật tuyệt đối, ép cài app APK hoặc chuyển tiền vào "tài khoản tạm giữ để chứng minh trong sạch".
2. **Việc nhẹ lương cao / Hoàn tiền nhiệm vụ / Đầu tư tài chính ảo (Task/Investment Scam):**  
   *Dấu hiệu:* trả hoa hồng thật 1–2 đơn nhỏ đầu tiên, sau đó nâng mức nạp lớn rồi báo "lỗi hệ thống đóng băng vốn" để ép nạp thêm.
3. **Bill Chuyển khoản / Biên lai Ví điện tử Giả (Fake Receipt Forensics):**  
   *Dấu hiệu:* chỉnh sửa số tiền/tên người nhận/thời gian trên ảnh chụp màn hình ngân hàng hoặc ví; sai lệch phông chữ, căn lề, độ nén vùng số tiền (Error Level / Metadata anomaly) hoặc mã tham chiếu không hợp lệ.
4. **QR Thanh toán & Link Phishing giả thương hiệu (QR / Brand Impersonation):**  
   *Dấu hiệu:* link typosquatting (`m0mo-quatang[.]com`, `vnpay-hoantien[.]xyz`), hoặc mã VietQR hợp lệ về cú pháp EMVCo nhưng tên chủ TK thụ hưởng / số tiền nhúng sẵn mâu thuẫn với nội dung shop rao bán.
5. **Giả danh Người quen / Shipper hối chuyển khoản gấp (Urgency Impersonation):**  
   *Dấu hiệu:* nhắn tin Zalo/Messenger hỏi vay gấp, đổi số tài khoản lạ, hoặc shipper gọi báo chuyển khoản phí giao hàng vào link lạ.
6. **Tấn công Phía Hệ thống Fintech (Money Mule Ring & Account Takeover Surge — Góc nhìn Hướng B):**  
   *Dấu hiệu:* một tài khoản nhận hàng loạt giao dịch từ nhiều nạn nhân mới mở phiên, ngay lập tức chia nhỏ chuyển qua 3–4 tài khoản trung gian (fan-in -> fan-out mule graph) kèm tín hiệu thiết bị lạ / IP bất thường.

---

## 4. Quy chuẩn Dữ liệu Tổng hợp & Tuân thủ Pháp lý (Điều 12.4 Thể lệ)

Vì BTC không cung cấp API/SDK/Sandbox của MoMo, toàn bộ dữ liệu trong `data/` và `src/shared/mocks.ts` **bắt buộc tuân thủ 4 nguyên tắc sau**:
1. **100% Dữ liệu Tổng hợp (Synthetic):** Toàn bộ SĐT, số tài khoản, tên người dùng, mã giao dịch, URL phishing và kịch bản chat đều là dữ liệu giả lập hư cấu (dùng tiền tố thử nghiệm như `9704-DEMO-XXXX`, domain `.example` hoặc domain hư cấu chưa đăng ký, SĐT dạng `0900-XXX-XXX`).
2. **Không dùng ảnh CCCD/biên lai thật của bất kỳ ai:** Ảnh bill chuyển khoản mẫu được **tự vẽ/sinh bằng code** (HTML Canvas / Python Pillow / SVG-to-PNG) với 2 phiên bản: bản sạch và bản cố ý chèn nhiễu sửa số để bộ Forensics phân tích thật.
3. **Không đánh đồng thương hiệu thật làm bên lừa đảo:** Các trường hợp giả mạo thương hiệu trong demo dùng tên trung lập hoặc mô tả rõ là kịch bản mô phỏng phishing nhằm bảo vệ người dùng.
4. **Khai báo đầy đủ trong `README.md` (Mục 7):** Ghi rõ nguồn = *"Dữ liệu tổng hợp do đội thi tự thiết kế dựa trên các hình thái lừa đảo công bố bởi Bộ Công an & Hiệp hội An ninh mạng Quốc gia (NCA)"*, phạm vi = *"Mô phỏng huấn luyện kịch bản & đánh giá benchmark trong phạm vi MoMo Tech Contest 2026"*, căn cứ = *"Dữ liệu hư cấu không chứa dữ liệu cá nhân thật"*.
