# FinShield AI — Kịch bản video demo 2:55

> **Yêu cầu BTC:** MP4, **tối đa 3:00**, quay **sản phẩm đang chạy thật** (phần quá 3:00 không được xem).
> **Mục tiêu:** 2:50–2:55. Quay trên link production `https://finshield-ai-phi.vercel.app`, cho thấy thanh địa chỉ ít nhất một lần trên mỗi thiết bị.
> **Cập nhật 02/12/2026** theo bản live (mã nguồn `origin/main`). Tên nút trong ngoặc kép là chữ thật trên màn hình.

## Tổng quan 10 cảnh

| # | Thời gian | Cảnh | Tính năng | Thiết bị |
| :-: | :-- | :-- | :-- | :-- |
| 1 | 0:00–0:10 | Mở đầu | Vấn đề, tên sản phẩm | Điện thoại A |
| 2 | 0:10–0:36 | Kiểm tra tin nhắn, link, ảnh | **Upload ảnh/tin nhắn/link cho AI**, kết quả dễ hiểu | Điện thoại A |
| 3 | 0:36–0:46 | Quét QR | **Quét QR** | Điện thoại A + màn hình có mã QR |
| 4 | 0:46–0:58 | Phanh 15 giây | **Phanh 15 giây** | Điện thoại A |
| 5 | 0:58–1:20 | Người thân khuyên dừng | **Người thân hỗ trợ trước khi chuyển** | Điện thoại A + B (chia đôi màn hình) |
| 6 | 1:20–1:32 | Báo cáo | **Báo cáo cho chuyên viên và cộng đồng** | Điện thoại A |
| 7 | 1:32–2:12 | Phòng điều tra | **AI điều tra (3 agent, đồ thị mule)**, **chuyên viên duyệt luật** | Máy tính |
| 8 | 2:12–2:24 | Luật có hiệu lực ngay | **Hiệu lực tức thì, chi phí AI cực thấp** | Máy tính + điện thoại A |
| 9 | 2:24–2:46 | Tính năng phụ | **Trợ lý AI, Tự vệ, Cộng đồng** | Điện thoại A |
| 10 | 2:46–2:55 | Kết | Lời mời dùng thử | Khung logo + link |

Lời thoại khoảng 440 âm tiết, đọc tốc độ vừa (~3 âm tiết/giây) là vừa 2:55. Nếu bản dựng vượt 2:55, cắt ở cảnh 9 trước (rút còn Trợ lý + Tự vệ), không cắt cảnh 5, 7, 8.

---

## Kịch bản chi tiết

### Cảnh 1 · 0:00–0:10 · Mở đầu
**Hình:** Điện thoại A mở `finshield-ai-phi.vercel.app`, thấy rõ thanh địa chỉ. Bảng tin cộng đồng. Chữ trên hình: *“Kẻ gian chỉ cần bạn chuyển tiền trong 1 phút.”*
**Lời:** “Kẻ gian không cần hack điện thoại. Chúng chỉ cần bạn hoảng và chuyển tiền trong một phút. FinShield AI chen vào đúng một phút đó.”

### Cảnh 2 · 0:10–0:36 · Kiểm tra tin nhắn, link và ảnh
**Hình:**
1. Bấm “Kiểm tra” ở thanh dưới.
2. Dán tin nhắn chuẩn bị sẵn (có link), ví dụ: *“Anh vừa đăng ký nhầm gói hội viên 4 triệu/tháng, chuyển 15 triệu trong 15 phút để huỷ, tuyệt đối giữ bí mật. Xác nhận tại tongdai-huygoi.example”*.
3. Bấm “Tải hoặc kéo thả ảnh chụp”, chọn 2 ảnh: `sample-chat-shipper-4m.png` và `sample-bill-tampered.jpg`.
4. Bật công tắc “Bạn đang nghe điện thoại…”, bấm “Kiểm tra ngay”. (Cắt bớt lúc chờ AI.)
5. Kết quả “Dừng lại.” → cuộn chậm qua: điểm nguy hiểm, “Kẻ gian đang ở bước nào?”, “Tô màu vùng nghi sửa” trên ảnh bill, “Cộng đồng đã cảnh báo tài khoản này”.

**Lời:** “Gặp tin nhắn, đường link hay ảnh chụp đáng ngờ, chỉ cần dán vào hoặc tải lên, tối đa mười ảnh một lượt. FinShield soi đường link giả, nhận ra lời thao túng tâm lý, dùng AI đọc ảnh để phát hiện bill bị sửa. Rồi giải thích bằng lời thường: kẻ gian đang ở bước nào, và tài khoản nhận tiền đã bị cộng đồng báo bao nhiêu lần.”

> Dự phòng: nếu AI chậm hoặc kết quả khác lúc diễn tập, bấm mẫu **01 “Giả tổng đài đòi hủy gói 4 triệu”** (một chạm, kết quả ổn định 100/100).

### Cảnh 3 · 0:36–0:46 · Quét QR
**Hình:** Bấm nút “Quét QR” giữa thanh dưới → cấp quyền camera → hướng camera vào mã QR mở trên laptop (`/samples/sample-quishing-qr.png`) → kết quả cảnh báo.
**Lời:** “Mã QR bị dán đè ở quầy thanh toán? Bấm Quét QR, FinShield đọc đích đến trước khi bạn chuyển, và chỉ ra đó là trang giả mạo.”

> Dự phòng: không quay được camera thì bấm “Chọn ảnh mã QR”, hoặc mẫu **02 “Mã QR dán đè, dẫn tới VNeID giả”**.

### Cảnh 4 · 0:46–0:58 · Phanh 15 giây
**Hình:** Quay lại kết quả cảnh 2 → bấm “Tiếp tục chuyển” → màn “Hít thở chậm trước khi chuyển tiền”, đồng hồ đếm 15 → bấm “Có, đúng như vậy” → bấm “Dừng chuyển”.
**Lời:** “Nếu vẫn muốn chuyển, FinShield không cấm, mà kéo phanh mười lăm giây với hai câu tự hỏi. Đủ để cơn hoảng hạ xuống.”

### Cảnh 5 · 0:58–1:20 · Người thân khuyên dừng
**Hình (chia đôi màn hình A | B):**
1. A: bấm “Nhờ người thân xem” → “Tạo link gửi người thân” → hiện cặp từ đối chiếu (ví dụ “Chó Hồng”) → “Sao chép tin nhắn” gửi qua Zalo.
2. B: mở link → thấy bằng chứng, số tiền, cùng cặp từ → bấm “Khuyên … DỪNG giao dịch”.
3. A: thẻ đỏ “… khuyên bạn DỪNG GIAO DỊCH NGAY!” hiện ngay. Giữ 2 giây.

**Lời:** “Người lớn tuổi thường không tự nhận ra mình đang bị lừa. Một chạm, FinShield tạo đường link riêng cho người thân, kèm cặp từ đối chiếu để chống link giả. Người thân xem đúng bằng chứng, bấm khuyên dừng, và cảnh báo hiện ngay trên màn hình bố mẹ, kể cả khi họ đang bị giữ máy.”

### Cảnh 6 · 1:20–1:32 · Báo cáo cho chuyên viên và cộng đồng
**Hình:** A cuộn xuống: “FinShield đã tự gửi tín hiệu ẩn danh” → bấm “Báo cho chuyên viên chống lừa đảo” → bấm “Đăng cảnh báo cho cộng đồng”, lướt qua bản nháp đã che thông tin.
**Lời:** “Mỗi vụ bị chặn thành dữ liệu bảo vệ người sau: tín hiệu ẩn danh đã che số điện thoại và tài khoản được gửi về chuyên viên, và chỉ một chạm để cảnh báo cả cộng đồng.”

### Cảnh 7 · 1:32–2:12 · Phòng điều tra của chuyên viên
**Hình (máy tính, `finshield-ai-phi.vercel.app/ops`, đã đăng nhập từ trước):**
1. Tab “Cảnh báo”: tín hiệu vừa gửi nằm đầu hàng đợi → chọn ca. (6 giây)
2. Tab “Điều tra” → “Điều tra bằng 3 AI Agents”. Zoom theo 3 bước: Forensics Agent → Mule Graph Agent → Policy Drafter Agent. (12 giây)
3. Đồ thị tài khoản mule: các nạn nhân cùng trỏ về một tài khoản, bấm vào nút tài khoản mule. (8 giây)
4. Zoom vào dòng thời gian và chi phí AI của lượt điều tra. (4 giây)
5. Tab “Luật”: bản nháp luật, “Chặn nhầm ước tính”, “Dự kiến chặn thêm”, “Con người giữ quyền ký duyệt cuối” → bấm “Duyệt & Phát Luật Trực tuyến”. (10 giây)

**Lời:** “Phía sau là không gian làm việc của đội chống gian lận. Cảnh báo vừa gửi hiện ngay đầu hàng đợi. Chuyên viên bấm điều tra, ba AI cùng vào việc: một AI bóc chứng cứ, một AI truy đồ thị và thấy nhiều nạn nhân cùng chuyển vào một tài khoản, AI thứ ba soạn sẵn luật chặn. Cả lượt điều tra chỉ tốn vài chục đồng tiền AI. Nhưng AI không được tự phát luật: chuyên viên xem tỉ lệ chặn nhầm, rồi mới bấm duyệt.”

> Đọc con số chi phí thật trên màn hình lúc diễn tập. Nếu khác “vài chục đồng”, sửa lời thoại cho khớp.

### Cảnh 8 · 2:12–2:24 · Luật có hiệu lực ngay, chi phí cực thấp
**Hình:** Bấm “Kiểm chứng luật tại Consumer (/kiem-tra)” → kiểm tra lại tin nhắn cùng thủ đoạn → kết quả có thẻ “Trùng với quy tắc chặn do chuyên gia duyệt” và “Đã chặn ngay bằng quy tắc có sẵn”. Cắt nhanh 2 giây sang `/developers`: gửi request, thấy luật trong phản hồi. Chữ trên hình: **“Khớp luật: 0đ, < 200 ms · Cần AI: ~14đ/ca”**.
**Lời:** “Luật có hiệu lực ngay, cho cả ứng dụng lẫn API của ví, ngân hàng. Ca khớp luật: dưới hai trăm mili giây, không tốn tiền AI. Ca cần AI: khoảng mười bốn đồng.”

### Cảnh 9 · 2:24–2:46 · Trợ lý AI, Tự vệ, Cộng đồng
**Hình:**
1. Nút ✦ góc phải trên → “Trợ lý FinShield” → bấm “Tôi vừa bị lừa” → câu trả lời. (7 giây)
2. “Tự vệ” → “Lỡ bị lừa hoặc lỡ chuyển tiền?” → chọn ngân hàng, “Dưới 30 phút” → danh sách “Việc cần làm ngay” có nguồn chính thức. (8 giây)
3. “Trang chủ”: lướt bảng tin, mở một bài, thả cảm xúc, bình luận. (7 giây)

**Lời:** “Ngoài ra còn Trợ lý AI để hỏi bất cứ lúc nào; trang Tự vệ lập ngay việc cần làm khi lỡ chuyển tiền, kèm tổng đài chính thức; và cộng đồng chống lừa đảo, nơi mọi bình luận đều qua AI lọc trước khi hiện.”

### Cảnh 10 · 2:46–2:55 · Kết
**Hình:** Nền trắng, logo FinShield, link `finshield-ai-phi.vercel.app`, dòng “Human Centered. AI Powered.”
**Lời:** “FinShield AI: chặn trước khi tiền rời ví, chặn cả đường dây phía sau. Mời Ban Giám khảo dùng thử tại đường link trong hướng dẫn.”

---

## Chuẩn bị trước khi quay

- [x] Bảng tin production có 5 bài mẫu hiển thị (mở lại 02/12 22:55): quyên góp giả, giả cán bộ, giả giao hàng đòi phí hủy gói, QR dán đè, biên lai giả. Dùng cho cảnh 1 và 9.
- [ ] Mở `finshield-ai-phi.vercel.app/api/health`, thấy `"status":"ok"` và `"dbMode":"supabase"`.
- [ ] Tải sẵn về điện thoại A: `/samples/sample-chat-shipper-4m.png`, `/samples/sample-bill-tampered.jpg`. Mở `/samples/sample-quishing-qr.png` trên laptop cho cảnh 3.
- [ ] Điện thoại A, B: chế độ không làm phiền, pin đầy, trình duyệt ẩn danh, đã qua bước chọn nhóm người dùng.
- [ ] Laptop: đăng nhập `/ops` trước khi quay (không cần quay cảnh nhập mã), tắt thông báo, phóng 110–125% để chữ đọc được trong video.
- [ ] Diễn tập toàn bộ một lần: ghi số chi phí AI ở cảnh 7, kiểm cảnh 3 và cảnh 8 ra đúng kết quả.
- [ ] Quay màn hình điện thoại bằng tính năng quay màn hình có sẵn (1080p trở lên); laptop 1920×1080, 30 fps.
- [ ] Luật duyệt ở cảnh 7 sẽ có hiệu lực 6 giờ trên production, nên chọn ca có thủ đoạn rõ ràng để không chặn nhầm người dùng thật.

## Dựng và xuất

- MP4 (H.264 + AAC), 1920×1080, 30 fps, dưới 200 MB để tải lên ổn định.
- Chèn phụ đề tiếng Việt cứng (BGK có thể xem không bật tiếng). Nhạc nền nhỏ, không lấn giọng.
- Nhãn cảnh nhỏ ở góc (ví dụ “1 · Kiểm tra”) giúp BGK theo dõi.
- Kiểm tra lần cuối: tổng thời lượng **≤ 2:55**, không lộ thông tin cá nhân hay thông báo riêng trên màn hình.
