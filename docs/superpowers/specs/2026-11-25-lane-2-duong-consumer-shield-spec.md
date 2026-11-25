# LANE 2 SPECIFICATION — Consumer & Family Shield UI (Dương)

> **Owner:** **Dương (M2)** | **AI Pair khuyến nghị:** `Antigravity (Lead Developer)` + `Gemini 4 Hydrogen (Worker)`  
> **Master Spec tham chiếu:** [`2026-11-25-finshield-ai-master-design.md`](./2026-11-25-finshield-ai-master-design.md)  
> **Git Branch:** `feat/consumer-*` | **Lane Board:** `.ai/lanes/lane-2-consumer.md`

---

## 1. Mục tiêu & Sứ mệnh của Lane 2

Dương sở hữu **ấn tượng đầu tiên quyết định điểm *Human Centered* và *Chất lượng & Hoàn thiện*** của **FinShield AI**: xây dựng sản phẩm B2C thật cho **Người dùng thanh toán số & Gia đình Việt Nam** tại `/` và `/guardian/[token]`.
Sản phẩm phải đạt 3 tiêu chí vàng:
1. **Dùng thật ngay giây đầu tiên — không rào cản:** Mở link là dùng thẳng trên ảnh chụp chat Zalo/SMS thật, ảnh bill chuyển khoản thật, ảnh/chuỗi mã QR thật hoặc đường link thật mà **không bắt đăng nhập, không làm khung điện thoại giả**.
2. **Thẩm mỹ Visual đẳng cấp thương mại:** Sạch sẽ, tin cậy, hiện đại theo chuẩn siêu ứng dụng tài chính Việt Nam (*Trustworthy Warm Light*), phân cấp thông tin rõ ràng để cả sinh viên lẫn người lớn tuổi hiểu cảnh báo trong **3 giây**.
3. **Can thiệp tâm lý nhân văn:** Biến kết quả AI thành hành động bảo vệ cụ thể (**Phanh nhận thức 15 giây**, **Link Người thân Đồng duyệt Realtime**, và **Báo cáo ẩn danh về mạng lưới phòng vệ**).

---

## 2. Phạm vi Thư mục Độc quyền (Chỉ Lane 2 chỉnh sửa)

```text
src/app/(consumer)/
├── page.tsx                              # Trang chủ sản phẩm thật: Universal Shield Scanner & Pre-Transfer Assistant
└── guardian/[token]/page.tsx             # Trang di động cực gọn cho Người thân mở link đồng duyệt Realtime
src/components/consumer/
├── UniversalShieldBox.tsx                # Khung nhập đa phương thức (kéo-thả/chụp ảnh, dán text/link/VietQR, thông tin GD)
├── ImageCompressor.ts                    # Đọc EXIF + giải mã QR (`jsqr`) trên pixel gốc + pass-through nếu <=1.5MB/1600px (gắn `wasReencoded`) + tạo `imageSha256` & `clientSessionId`
├── QuickSampleStrip.tsx                  # 4 nút "Thử nhanh dữ liệu mẫu" gọn nhẹ cho BGK khi chưa sẵn ảnh thật
└── RealtimePolicyBanner.tsx              # Thanh thông báo mượt khi Đội Ops vừa xuất bản 1 luật phòng vệ mới qua Supabase Realtime
src/components/shield/
├── AnalysisStreamCard.tsx                # Hiển thị trực tiếp từng tầng AI đang kiểm tra (Fast-Filter -> Threat KB -> Vision AI -> Policy)
├── VerdictHeroCard.tsx                   # Thẻ phán quyết trực quan (Điểm Khiên 0-100, Mức độ, Lời khuyên ngắn tiếng Việt, Bằng chứng đỏ/xanh)
├── ReceiptForensicsOverlay.tsx           # Hiển thị ảnh bill/chat đã tải kèm thẻ đánh dấu vùng/dấu hiệu bất thường & VietQR đã giải mã
├── CognitiveCoolingOffModal.tsx          # Phanh nhận thức 15s + 2 câu hỏi kiểm chứng thực tế cắt cơn hoảng loạn
├── GuardianCoSignDrawer.tsx              # Tạo link thật `/guardian/[token]` + mã QR + nút Copy gửi Zalo/Messenger + trạng thái chờ Realtime
└── ReportToOpsButton.tsx                 # Nút "Báo cáo ẩn danh cho Đội An ninh" (hiện rõ bản xem trước đã che PII)
src/app/api/shield/
├── analyze/route.ts                      # POST streaming SSE gọi Lane 1 (`analyzeShieldInput`); khi risk >= 50 tự upsert `scam_alerts` (`source='AUTO_SIGNAL'`, đã che PII) theo `verdictId`
├── guardian/route.ts                     # POST tạo yêu cầu đồng duyệt mới trong bảng `guardian_requests`
├── guardian/[token]/route.ts             # GET thông tin yêu cầu & POST phản hồi của Người thân (Dừng / Duyệt)
└── report/route.ts                       # POST upsert nâng cấp `user_reported = true` trên đúng `verdictId` trong `scam_alerts` (không tạo trùng!)
deliverables/product-guide/
└── FinShield_AI_Huong_Dan_Su_Dung.md     # Nội dung chuẩn xuất PDF đúng 1 trang A4 cho BGK
```

---

## 3. Hành trình Người dùng & Chi tiết Từng Màn hình

### 3.1. Trang Chủ `/` — Công cụ Kiểm tra An toàn Giao dịch Thật
- **Hero gọn (không dài dòng quảng cáo):**
  - Tiêu đề ngắn mạnh mẽ: *"Kiểm tra an toàn trước khi tiền rời ví."* + phụ đề 1 dòng: *"Tải ảnh chat, bill chuyển khoản, mã QR hoặc dán link nghi ngờ — nhận cảnh báo bằng chứng trong vài giây."*
  - Dưới header hiển thị chip nhỏ trực tiếp từ Supabase Realtime: `● Lá chắn trực tuyến · Đang áp dụng N luật phòng vệ`.
- **Khung Kiểm tra Đa phương thức (`UniversalShieldBox.tsx`):**
  - **Ô nhập thông minh duy nhất** nhận đồng thời: dán đoạn tin nhắn/kịch bản cuộc gọi, đường link lạ, hoặc chuỗi mã VietQR; nút kéo-thả / chọn ảnh chụp màn hình (Chat Zalo, Bill chuyển khoản, Ảnh QR). `ImageCompressor.ts` chạy 3 bước ngay trên trình duyệt **`[Engineering Call]`**: (1) đọc EXIF `softwareTag` + tính `imageSha256` + giải mã pixel QR bằng `jsqr` điền sẵn `qrPayload`, (2) **giữ nguyên byte ảnh gốc (`wasReencoded: false`)** nếu ảnh đã `<= 1.5 MB` và `<= 1600px` để bảo toàn dấu vết ELA cho Lane 1, (3) chỉ nén lại bằng Canvas (`wasReencoded: true`) khi vượt ngưỡng tránh lỗi `413` của Vercel. Đồng thời gửi kèm `clientSessionId` ẩn danh lưu trong `localStorage`.
  - **Khối tùy chọn "Sắp chuyển tiền?" (mở rộng gọn):** Số tiền (VNĐ), Tên/Số tài khoản người nhận, công tắc nổi bật **"Tôi đang nghe điện thoại / chia sẻ màn hình với người lạ"** *(tín hiệu hành vi kiểu Revolut — giúp người dùng tự nhận diện bẫy gọi điện)*.
  - **Nút hành động chính:** `"Kiểm tra ngay"` (màu nổi bật, rõ ràng).
  - **Dải 4 nút thử nhanh (`QuickSampleStrip.tsx`)** đặt tinh tế bên dưới với nhãn rõ *"Chưa sẵn ảnh thật? Thử nhanh 4 tình huống phổ biến tại VN:"*:
    1. `Combo Shipper / Tổng đài hủy gói 4 triệu` *(kèm ảnh chat mẫu tổng hợp + bật cờ đang nghe gọi)*
    2. `Quishing — QR & Link VNeID giả APK` *(kèm chuỗi VietQR/URL mẫu)*
    3. `Bill chuyển khoản 8,5 triệu bị chỉnh sửa` *(kèm ảnh bill tổng hợp đã tạo nhiễu)*
    4. `Giao dịch sạch 250.000đ ăn trưa` *(chứng minh phản hồi `< 200ms`, không làm phiền)*
- **Luồng Hiển thị Kết quả Trực tiếp (`AnalysisStreamCard` -> `VerdictHeroCard`):**
  - Khi bấm kiểm tra, hiện ngay thanh tiến trình streaming 4 bước (người dùng thấy độ trễ thật tính bằng `ms` và chi phí ước tính VNĐ của từng tầng — giám khảo MoMo rất thích sự minh bạch này!).
  - **Nếu `SAFE`:** Thẻ xanh ngọc bích (`#059669`), thông báo rõ *"Chưa phát hiện dấu hiệu lừa đảo · Kiểm tra nhanh trong X ms (0đ chi phí AI)"*, nút `"Tiếp tục an tâm"`.
  - **Nếu `CAUTION` / `HIGH` / `CRITICAL`:**
    - Thẻ cảnh báo sắc nét (Cam hoặc Đỏ/Magenta) hiển thị: **Điểm rủi ro `/100`**, **Tên thủ đoạn**, **3–4 thẻ Bằng chứng cụ thể** (ví dụ: *VietQR giải mã ra tài khoản cá nhân không khớp tên shop*, *Ảnh bill có dấu hiệu chỉnh sửa vùng số tiền*, *Phát hiện dấu hiệu đe dọa & ép giữ bí mật*), và nếu khớp luật do đội Ops vừa duyệt -> hiện huy hiệu nổi bật **`Đã chặn theo Luật Ops: [Tên luật]`**.
    - **Khối Hành động Bảo vệ Con người (Human-Centered Actions):**
      1. **Bật Phanh nhận thức 15 giây (`CognitiveCoolingOffModal`):** Khi `recommendedAction` là `COOLING_OFF_15S` hoặc cao hơn, mời người dùng dừng lại 15 giây đếm ngược êm dịu kèm 2 câu hỏi tỉnh táo dễ hiểu (*"1. Có ai đang gọi điện giục bạn làm ngay hoặc dọa mất tiền/phạt nguội không?"*, *"2. Bạn đã kiểm tra lại trực tiếp trên ứng dụng chính thức chưa?"*).
      2. **Nhờ Người thân Đồng duyệt 1 chạm (`GuardianCoSignDrawer`):** Nhập tên người thân (vd: *"Anh Minh"*) -> gọi `POST /api/shield/guardian` -> sinh **URL thật `/guardian/[token]`** + **mã QR quét bằng điện thoại thứ 2** + nút Copy gửi Zalo/Messenger + nút *"Mở thử góc nhìn Người thân ↗"* để BGK tự bấm test chỉ với 1 máy tính! Màn hình chờ cập nhật **Realtime** ngay khi bên kia bấm nút.
      3. **Gắn cờ Báo cáo Ưu tiên tới Đội Vận hành (`ReportToOpsButton`):** Khi `risk >= 50`, hiển thị dòng minh bạch *"Tín hiệu ẩn danh (đã che PII) đã được gửi tự động tới Mạng lưới Phòng vệ"* kèm khung xem trước `piiRedactedPreview` (chứng minh SĐT/STK/CCCD đã được che mờ!) -> bấm 1 chạm gọi `POST /api/shield/report` để nâng cấp `user_reported = true` (gắn nhãn ưu tiên đỏ trên `/ops` mà không tạo bản ghi trùng!).

### 3.2. Trang Người thân Đồng duyệt `/guardian/[token]`
- Thiết kế **Mobile-First cực kỳ rõ chữ** (cỡ chữ thân thiện người lớn tuổi, độ tương phản cao, mở 1 giây là hiểu ngay không cần đăng nhập):
  - Tiêu đề: **"[Tên người gửi] đang nhờ bạn kiểm tra giúp một giao dịch có nguy cơ lừa đảo!"**
  - Hiện gọn: Số tiền dự kiến, Mức rủi ro AI chấm (`92/100 — Rất nguy hiểm`), và 3 gạch đầu dòng bằng chứng rõ ràng bằng tiếng Việt đời thường.
  - Hai nút lớn ở cuối màn hình:
    - Nút Đỏ nổi bật (chính): **`🛑 DỪNG NGAY — Có dấu hiệu lừa đảo!`**
    - Nút phụ (nhỏ hơn, có xác nhận lại): **`Tôi đã gọi xác minh, giao dịch này an toàn`**
  - Ngay khi bấm, gửi `POST /api/shield/guardian/[token]` -> server cập nhật `guardian_requests` (**single-use**, từ chối nếu đã bấm hoặc quá TTL 30 phút) và phát **Supabase Realtime Broadcast** trên kênh riêng `guardian:${token}` (không lộ danh sách token qua `anon` `SELECT` RLS!) -> trang `/` bên máy người gửi lập tức đổi trạng thái Realtime (phát thông báo đỏ *"Người thân [Tên] khuyên bạn DỪNG GIAO DỊCH NGAY!"*).

### 3.3. Hiệu ứng Vòng lặp Khép kín Realtime (`RealtimePolicyBanner.tsx`)
- Đăng ký lắng nghe kênh Supabase Realtime trên bảng `policy_rules` (`status = 'ACTIVE'`).
- Ngay khoảnh khắc chuyên viên ở `/ops` (Lane 3) bấm **Duyệt & Xuất bản Luật mới**, trên trang `/` tự động trượt xuống một thông báo tinh tế: **`🛡️ Mạng lưới FinShield vừa cập nhật lá chắn mới: [Tên luật] — Hiệu lực tức thì`** -> BGK thử quét lại kịch bản cũ sẽ thấy huy hiệu khớp luật xuất hiện ngay trong `< 200ms`!

### 3.4. Ảnh Mẫu Tổng hợp (Hợp pháp — Điều 12.4) `[Engineering Call]`
- Dương phối hợp Hydrogen tạo **3 tệp ảnh mẫu tổng hợp** lưu trong `public/samples/` (100% dữ liệu hư cấu, không dùng ảnh thật của ai):
  - `sample-chat-shipper-4m.png` (đoạn chat mô phỏng kịch bản shipper + dọa trừ gói 4 triệu/tháng)
  - **`sample-bill-tampered.jpg`** *(BẮT BUỘC xuất dạng **JPEG đa thế hệ**: vẽ bill gốc lưu JPEG `Q=85`, dán đè vùng số tiền `8.500.000đ` lưu lại `Q=98`, và chèn tag EXIF `Software: "Adobe Photoshop 2026 (Synthetic Sample)"` để cả EXIF detector lẫn ELA 8×8 của Lane 1 phát hiện thật 100%!)*
  - `sample-quishing-qr.png` (ảnh chụp tờ rơi giả hoàn tiền chứa mã QR thật giải mã ra URL phishing `.example` bằng `jsqr`!)

---

## 4. Chiến lược Phát triển Độc lập (Không phải đợi Lane 1 xong!)

- Trong ngày `26–27/11`, `src/app/api/shield/analyze/route.ts` hỗ trợ biến môi trường `USE_MOCK_AI=true` trả về stream mẫu từ `src/shared/mocks.ts` -> **Dương hoàn thiện 100% giao diện, hiệu ứng streaming, Phanh 15s, Guardian Realtime và nén ảnh ngay lập tức**.
- Khi Khanh xong `analyzeShieldInput(...)`, chỉ cần đổi `USE_MOCK_AI=false` là toàn bộ UI chạy AI thật lập tức!

---

## 5. Acceptance Criteria của Lane 2 (Definition of Done)

- [ ] Mở `/` trên cả Desktop (1440px) và Mobile (390px) hiển thị sắc nét, không vỡ layout, không bắt đăng nhập.
- [ ] Tải ảnh lớn (`5–8 MB`) từ máy tính/điện thoại được tự nén xuống `< 1.5 MB` ở client và phân tích thành công trên Vercel không lỗi `413`.
- [ ] Luồng `/guardian/[token]` đồng bộ Realtime giữa 2 tab hoặc 2 thiết bị trong `< 2 giây`.
- [ ] Nhận được Realtime Banner ngay khi `/ops` xuất bản luật mới.
- [ ] Hoàn thiện bản thảo `deliverables/product-guide/` gọn đẹp đúng **1 trang A4 PDF** có link live + hướng dẫn test 3 phút cho BGK.
