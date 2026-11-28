# Report — T-043 Lời thường cho người dùng phổ thông + tối ưu hiệu năng (`28/11 15:15`)

**Vai trò:** Claude (Opus 5.5) — Orchestrator. **Yêu cầu Team Lead:** quá nhiều thuật ngữ / viết tắt khiến sinh viên và người lớn tuổi khó hiểu, giảm tin cậy; app khá lag. Thay cho report [ui-finish-review-designmd](./20261128-1345_orchestrator_ui-finish-review-designmd.md).

## 1. Kết quả
- **Production:** https://finshield-ai-phi.vercel.app @ `666add8` — `dpl_3D1Mxjd9SVMopqK9iXZagVpZ7mCa` (sin1). Bản ngay trước: `dpl_4nd2uqHQwTxXyqa5A9ZSY69KTK7i` @ `341a014`.
- `main`: `tsc` 0 lỗi · Vitest **54 file / 372 test** (tuần tự) · `next build` PASS · `/` First Load **150 kB** (trước 190 kB).
- Không sửa `src/shared`, `src/lib`, `src/app/api`, migrations hay module logic đóng băng (`git diff` rỗng ở các vùng này).

## 2. Lời thường
- **Cách làm:** module mới `src/components/shared/plain-copy.ts` chuyển chữ do tầng phân tích sinh ra sang lời thường **chỉ ở lớp hiển thị** của `/`, màn kết quả, `/guardian`. Dữ liệu gốc giữ nguyên cho API đối tác và `/ops`, `/developers`, `/trust` (đối tượng chuyên môn / BGK).
  - `plainTitle` (tiêu đề tín hiệu), `plainEvidence` (bằng chứng: "Phát hiện cụm từ (COERCION): …" → "Có câu “…”"; `isOnSuspiciousCall=true` → "Bạn cho biết đang nghe máy người lạ…"; "ELA 8x8 75/100" → "Mức nghi bị chỉnh sửa: 75/100"; "cụm 23 cảnh báo ẩn danh (HMAC)" → "đã bị cộng đồng báo cáo 23 lần"; mã `BASE-…` → "Quy tắc chặn có sẵn"), `plainTypology`, `plainPulse`, `PLAIN_PHASE` (4 bước kẻ gian), `plainFreeText` (lời AI), `plainDuration`.
  - Test chống thuật ngữ quay lại: `tests/shared/plain-copy.test.ts` (3 test).
- **Đã đổi trên màn người dùng:** nút chính "Soi nổi khối" → **"Kiểm tra ngay"**; nav "Vận hành Ops / API đối tác / Tour" → **"Chuyên viên / Doanh nghiệp / Hướng dẫn"**; "N luật đang bảo vệ" → "N quy tắc đang bật"; 4 tầng L1–L4 → "Kiểm tra nhanh · Vụ lừa đã biết · AI đọc ảnh · Quy tắc chặn"; số holdout bằng lời ("Ca rất nguy hiểm phát hiện đúng 6/6"…); tên 5 tình huống mẫu; "Soi pháp y hình ảnh (X-Ray) · ELA · EXIF · SHA-256" → **"Kiểm tra ảnh"** ("Tô màu vùng nghi sửa", "Màu càng đỏ, chỗ đó càng có thể đã bị sửa"); "Chuỗi lừa đảo (Scam Kill-Chain) · pha" → **"Kẻ gian đang ở bước nào?"**; "Bằng chứng theo tầng" → **"Lý do cảnh báo"**; "Độ nổi rủi ro" → **"Mức nguy hiểm"**; dòng "Tổng 5641 ms · Lọc nhanh · Chi phí AI" → "Kiểm tra xong trong 5,6 giây"; thanh hành động "Báo cho chuyên viên Ops" → **"Báo cáo lừa đảo"**; ngăn kéo người thân bỏ chip eyebrow "Đồng duyệt 1 chạm", "Realtime"; 4 bước Hướng dẫn viết lại. Trang `/guardian` vốn đã dễ hiểu — chỉ đổi danh sách dấu hiệu qua `plainTitle`.
- **Kiểm tra:** trích toàn bộ chữ hiển thị (màn chờ, kết quả cả 5 mẫu, phanh 15 giây) bằng Chromium headless → không còn từ nào trong danh sách thuật ngữ (ELA, EXIF, HMAC, PII, SHA-256, COERCION, isOnSuspiciousCall, BASE-, Vision AI, Kill-Chain, holdout, Prompt injection, L1–L4, Ops, Quishing, VietQR, EMVCo, Tour, "ms", APK, Realtime…).
- **DESIGN.md:** thêm quy tắc "lời thường" ở Do's và cập nhật tên nút/nhãn.

## 3. Hiệu năng (đo bằng CDP, CPU chậm 4×, build production chạy local; 2 lượt)
| Chỉ số | Trước | Sau |
|---|---|---|
| Điện thoại · màn chờ đứng yên | 28 fps (7 khung > 50 ms) | **60 fps** (0) |
| Điện thoại · cuộn màn chờ | 17 fps, khựng 717 ms | **47–49 fps**, ≤ 183 ms |
| Máy tính · màn chờ | 26 fps | **53 fps** |
| Máy tính · cuộn | 27 fps | **54–55 fps** |
| Đã cuộn khỏi bàn soi | ~30 fps | **60 fps** |
| JS tải lần đầu `/` | 190 kB | **150 kB** |
- **Nguyên nhân & sửa:** bàn soi canvas vẽ `shadowBlur` cho từng khối mỗi khung hình và lặp mãi kể cả khi khuất → chỉ vẽ quầng sáng ở khung đứng yên; khối thấp vẽ sẵn vào lớp tĩnh (chỉ vẽ lại khối động + khối ngay trước nó để giữ thứ tự che khuất); DPR tối đa 1,5; cache màu/nhãn; dừng khi khuất (IntersectionObserver). Màn kết quả (GSAP, thẻ phán quyết, ảnh, phanh, người thân, báo cáo) tách tải bằng `next/dynamic`, nạp sẵn khi người dùng chạm/gõ lần đầu. Ảnh trong "Kiểm tra ảnh" `decoding="async"`, thấp hơn trên điện thoại.
- **Chưa cải thiện:** cuộn màn kết quả giữ ~45–54 fps — chi phí vẽ ảnh lớn trong trình duyệt headless không GPU (thu ảnh còn 200 px thì đạt 60 fps); máy thật có GPU nhẹ hơn. Thời gian chặn lúc tải (TBT) dao động 1,0–1,5 s (điện thoại) / 2,9–3,3 s (máy tính) ở CPU chậm 4× — chủ yếu là hydrate React, chưa xử lý.
- Lưu ý đo: lần đo đầu bị sai do server cũ còn giữ cổng 3100 (HTML trỏ tới chunk JS đã xoá) — đã phát hiện, tắt server cũ và đo lại.

## 4. Chưa làm
- `/story` và `/trust` (BGK/công chúng) còn thuật ngữ trong nội dung chương (`story-chapters.ts` đóng băng) — đề xuất làm tiếp nếu Team Lead muốn.
- `/ops`, `/developers` giữ ngôn ngữ chuyên môn (đúng đối tượng).
- Finish review Impeccable không chạy lại cho thay đổi chữ (không đổi bố cục); chụp kiểm tra 1366/375 không vỡ bố cục.
