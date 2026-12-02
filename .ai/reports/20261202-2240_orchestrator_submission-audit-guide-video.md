# Báo cáo 02/12 22:40 — Rà bộ nộp bài, làm lại Hướng dẫn PDF, kịch bản video 3 phút

**Người làm:** Claude (Orchestrator) · **Task:** T-019 (Hướng dẫn), T-018 (Video) · **Nhánh:** `codex/pitch-deck-qc-20261202`

## 1. Đối chiếu bộ nộp bài với đề bài và thể lệ

| Thành phần | Yêu cầu | Hiện trạng | Kết luận |
| :-- | :-- | :-- | :-- |
| Sản phẩm (Hướng dẫn) | PDF ≤ 1 trang A4, có link chạy ngay, tài khoản thử nếu cần đăng nhập | Bản mới 1 trang, QR + link + mã `/ops`, 9 bước có ảnh | Đạt (sau khi làm lại) |
| Mã nguồn | `.zip` + README: cách chạy, công nghệ, tài sản có sẵn, OSS, công cụ AI, nguồn dữ liệu | Zip 561 file, khớp 100% `origin/main` (so nội dung, bỏ qua CRLF). README 7 mục đủ. Chỉ có `.env.example`, không có secret | Đạt |
| Slide | PDF ≤ 10 trang | v3.3 10 trang; phương án Khoan chuyển. 10 trang | Đạt (Team Lead đã duyệt). README đang trỏ tới v3.3: nếu nộp Khoan chuyển. thì sửa link README trước khi đóng zip |
| Video | MP4 ≤ 3:00, sản phẩm chạy thật | Chưa có. Đã viết kịch bản mới | Còn thiếu |
| Sản phẩm online | Dùng thử không phụ thuộc máy đội, AI là lõi | `/api/health` ok, `dbMode: supabase`, 4 luật ACTIVE, 14 cảnh báo NEW trong hàng đợi `/ops` | Đạt, trừ bảng tin trống (mục 2) |

## 2. Rủi ro phát hiện trên production

- **Bảng tin cộng đồng trống.** `POST /api/community/feed` trả `{"posts":[]}`. Supabase `community_posts`: 12 bài, cả 12 là `is_seed = true`, `status = HIDDEN`, ẩn ngày 01/12 trong khoảng 11:54–13:47 (giờ VN). Vấn đề đã ghi ở handoff 01/12 18:30 ("Team Lead quyết có mở lại vài bài mẫu") nhưng chưa xử lý. BGK mở link sẽ thấy "Chưa có cảnh báo nào", tính năng cộng đồng trông như chưa có ai dùng; video cảnh 1 và 9 cũng cần bài hiển thị. **Chưa sửa: chờ Team Lead quyết** (mở lại bằng nút "Hiện lại" trên `/ops` → Duyệt bài → Đã ẩn).
- Chưa kiểm phần `/ops` sau đăng nhập trên production (không nhập mã truy cập thay người dùng); nhãn nút lấy từ mã nguồn `origin/main`.

## 3. Hướng dẫn sử dụng (T-019)

Bản cũ: bảng chữ dày đặc, không hình, không QR, trống 1/3 trang, và sai 3 chỗ so với bản live:
- mẫu 01 ghi "huỷ gói 15 triệu", app ghi "hủy gói 4 triệu";
- nhắc nút "Tua nhanh" không thấy trên app;
- Trợ lý ở "góc phải dưới", thực tế là nút ✦ góc phải **trên**.
Bản cũ cũng không nói tới AI điều tra, duyệt luật, chi phí AI.

Bản mới (`deliverables/product-guide/FinShield_AI_Huong_Dan_Su_Dung.pdf`, 1 trang A4, ~0,9 MB):
- Đầu trang: một câu giới thiệu, thẻ truy cập có QR (đã giải mã lại ra `https://finshield-ai-phi.vercel.app`), link, mã `/ops`.
- Dải "vòng khép kín" 4 bước: Người dùng → Người thân → Chuyên viên + AI → Luật mới.
- Phần 1 Người dùng (6 bước, mỗi bước có "Sẽ thấy") + 4 ảnh điện thoại; Phần 2 Chuyên viên (3 bước) + đồ thị mule + 4 số đo (6/6, 0/17, ~14đ/ca, 0đ khi khớp luật).
- Chân trang: dữ liệu hư cấu, khoá 30 phút là mô phỏng, quyền riêng tư, `/trust`, `/developers`.
- Mọi tên nút đã đối chiếu với bản live (Kiểm tra, Tiếp tục chuyển, Nhờ người thân xem, Tạo link gửi người thân, Khuyên … DỪNG giao dịch, Quét QR, Tự vệ) hoặc mã nguồn (`/ops`).

Kỹ thuật: thay `FinShield_AI_Huong_Dan_Su_Dung.md` + bộ chuyển Markdown tự viết bằng mẫu `FinShield_AI_Huong_Dan_Su_Dung.template.html` (chỗ trống `{{QR_SVG}}`, `{{LINK_HOST}}`, `{{OPS_PASSCODE}}`). `export-guide.mjs` sinh QR bằng `qrcode` có sẵn, bắt buộc truyền mã `/ops` (mã không vào git). Sửa lỗi cũ: Edge trả về trước khi ghi xong PDF nên script đọc nhầm file cũ và báo sai số trang; nay xoá file cũ và chờ file đứng yên rồi mới đếm.

```
node deliverables/product-guide/export-guide.mjs "https://finshield-ai-phi.vercel.app" "<mã /ops>"
```

## 4. Kiểm chứng trên production (02/12 ~22:15, điện thoại giả lập 375×812)

- Mẫu 01 → "Dừng lại." 100/100, 6 điểm đáng ngờ, 3/4 bước kẻ gian, "Cộng đồng đã cảnh báo tài khoản này: 11 lần", "Đã chặn ngay bằng quy tắc có sẵn".
- "Tiếp tục chuyển" → phanh đếm 15 giây + 2 câu hỏi.
- "Nhờ người thân xem" → cặp từ đối chiếu + link 30 phút; mở link ở tab thứ hai → "Khuyên … DỪNG giao dịch" → tab đầu hiện thẻ đỏ ngay.
- Tự vệ: 3 câu hỏi, 6 việc cần làm, nguồn `bocongan.gov.vn` tra 28/11.
- Trợ lý: nút ✦ góc phải trên, 3 gợi ý + "Soạn cảnh báo".
- Ảnh mẫu `/samples/*` trả 200; QR mẫu trỏ tới `bcavneid-capnhat.example/download/vneid-v3.apk`.
- Dữ liệu tạo ra khi thử: 1 lượt kiểm tra (tín hiệu ẩn danh vào hàng đợi `/ops`), 1 link người thân demo (hết hạn sau 30 phút).

## 5. Kịch bản video (T-018)

`deliverables/demo-video/VIDEO_SCRIPT_3MIN.md` viết lại hoàn toàn (bản 25/11 dùng luồng và tên nút cũ). 10 cảnh, 2:55, ~440 âm tiết lời thoại. Phủ đủ tính năng chính (upload tin nhắn/link/ảnh, quét QR, phanh 15 giây, người thân, báo cáo cộng đồng/chuyên viên, AI điều tra 3 agent, duyệt luật hiệu lực tức thì, chi phí AI) và tính năng phụ (Trợ lý, Tự vệ, Cộng đồng). Mỗi cảnh có hình, thao tác, lời thoại, phương án dự phòng; có checklist trước khi quay và thông số xuất.

## 6. Bổ sung 22:55 — mở lại 5 bài mẫu

Team Lead duyệt mở lại 4–5 bài. Đã gọi `community_moderate_with_audit(id, 'post', 'RESTORE', …)` (hàm của nút "Hiện lại", có ghi `audit_logs`) cho 5 bài khác thủ đoạn: `…001` quyên góp giả, `…002` giả giao hàng đòi phí hủy gói, `…003` giả cán bộ, `…004` QR dán đè, `…006` biên lai giả. Kết quả `updated` 5/5; bảng tin production hiện đủ 5 bài, nhãn "Bài mẫu, số liệu mô phỏng · Chưa xác minh". 7 bài còn lại vẫn ẩn.

## 7. Việc còn lại

1. ~~Team Lead quyết mở lại bài mẫu trên bảng tin production.~~ Đã xong (mục 6).
2. Quay và dựng video theo kịch bản; diễn tập để ghi số chi phí AI ở cảnh 7.
3. Chốt slide nộp (v3.3 hay Khoan chuyển.) và sửa link trong README nếu cần, đóng lại zip nếu README đổi.
4. Nộp form trước 18:00 03/12.

## 8. 03/12 00:57 — Kiểm và đóng gói lại zip nộp bài

**Kiểm zip cũ (02/12 21:15) trên bản giải nén sạch:**
- 382 file code, cấu hình và migration khớp `main` 865749e, không thiếu file nào.
- `npm ci`, typecheck, 97 file / 1132 test và build đều PASS.
- Chạy `next dev` không cấu hình: 9 trang 200, `/api/health` in-memory, feed 12 bài mẫu, link `.apk` giả chấm CRITICAL 95.
- Không có secret.

**Chỗ hở đã sửa:**
- README mục 3B thêm bước nạp 12 bài mẫu bằng `scripts/prepare-community-seed.ts`. Trước đây bước này chỉ có trong `docs/testing/T-016`.
- README thêm 2 biến tuỳ chọn: `PII_HASH_SALT` (tên cũ của khoá băm) và `SUPABASE_REALTIME_PRIVATE`.
- `scripts/package-submission.ps1` nay giữ `*.template.html` của hướng dẫn. File HTML đã điền mã `/ops` vẫn bị loại.

**Đóng gói lại:**
- Không chạy script trên thư mục làm việc: bản thử lẫn `.playwright-mcp/`, `pitch-deck/html/img/gen/` và `preview/`, tổng 607 file, 29 MB.
- Đã chép đúng các file git đang theo dõi (trừ bản "Khoản chuyển" đang bị xoá trong thư mục làm việc) sang thư mục tạm, rồi chạy script với `-SourceRoot` và `-VerifyExtract`.
- Kết quả AUDIT PASSED: 561 file, 11,4 MB, 0 vi phạm, CRC ok, không chứa mã `/ops` thật.
- So với zip cũ: thêm file mẫu hướng dẫn; bỏ `.md` hướng dẫn cũ; đổi README, kịch bản video, `export-guide.mjs`, script đóng gói. Code không đổi.
- Zip cũ đã sao lưu tại scratchpad của phiên, `zip-backup-20261202-2115.zip`.

**Lưu ý lần sau:** đóng gói lại bằng thư mục tạm chứa file git đang theo dõi, không chạy thẳng trên thư mục làm việc.
