# Spec nâng cấp — FinShield trên điện thoại: Cộng đồng chống lừa đảo + Trợ lý AI

- **Trạng thái:** `APPROVED` — Team Lead duyệt `28/11`; bước tiếp theo: kế hoạch xây (writing-plans).
- **Ngày:** 2026-11-28 · **Người viết:** Claude (Orchestrator) · **Task:** `T-046`, `T-047` (+ task mới sẽ tách khi spec chốt)
- **Nguồn:** yêu cầu Team Lead 28/11 tối; tư vấn trong [report T-045](../../../.ai/reports/20261128-2105_orchestrator_rust-anything-and-direction.md) §3.

> Quy ước: mục **"Team Lead đã chốt"** chỉ ghi điều Team Lead nói. Mọi thứ Claude tự điền nằm ở mục **"Đề xuất của Claude"** kèm lý do, chờ Team Lead sửa.

---

## 1. Vì sao làm

- Thêm chủ đề **Trợ lý AI** bên cạnh **Chống lừa đảo** (một sản phẩm được thuộc nhiều chủ đề — đề thi).
- Đưa cộng đồng ra trước mặt người dùng thường: người gặp tình huống giống nhau xác nhận cho nhau, báo cáo càng đông càng được nhiều người thấy.
- Người dùng thật (sinh viên, người lớn tuổi) dùng điện thoại → giao diện ưu tiên điện thoại.

## 2. Team Lead đã chốt (28/11)

1. **Làm cả hai** tính năng đã đề xuất: **quét QR bằng camera** và **trợ lý sau khi bị lừa**.
2. **Thiết kế ưu tiên điện thoại**, máy tính là phụ. **Thanh điều hướng dưới đáy kiểu ứng dụng ví**: các tab hai bên, **nút quét QR nổi tròn ở giữa** (ảnh tham khảo: thanh dưới của một ứng dụng ví phổ biến — chỉ lấy *bố cục*, xem ràng buộc thương hiệu §3).
3. **Hai chế độ: Người dùng / Chuyên viên**, mỗi chế độ một giao diện riêng, có **nút chuyển** giữa hai chế độ.
4. **Cộng đồng chống lừa đảo công khai**: báo cáo không chỉ nằm trong chế độ Chuyên viên mà hiện ở **trang chủ của chế độ Người dùng**, dạng **bảng tin mạng xã hội**.
   - Ai gặp tình huống tương tự bấm **"Đồng tình"**; **mỗi lượt đồng tình tính là 1 báo cáo** cho trường hợp đó.
   - Trường hợp càng nhiều báo cáo **càng dễ xuất hiện** trên bảng tin để mọi người **cùng thảo luận**.
   - **Mỗi người dùng có một bảng tin khác nhau** về các trường hợp lừa đảo khác nhau.
5. **Trợ lý AI** hỗ trợ **mọi tính năng** trong ứng dụng; **chức năng chính** là **cá nhân hoá việc cần làm sau khi bị lừa**: gọi ngân hàng, báo công an, lưu bằng chứng, cảnh giác "dịch vụ lấy lại tiền".
6. **Số điện thoại và cổng trình báo phải lấy từ nguồn chính thức.**
7. **Kiểm duyệt bảng tin (Q1 = phương án C):** báo cáo **lên ngay** với nhãn **"Chưa xác minh"** sau khi AI đã che thông tin; **chuyên viên duyệt** thì thành **"Đã xác minh"** và được **đẩy lên cao**; bài **AI thấy đáng ngờ** (nêu tên thật, tố mà không có bằng chứng) **chờ duyệt** mới lên.
8. **Định danh (Q2 = phương án A):** **không đăng nhập**, nhận ra người dùng **theo máy**; bảng tin cá nhân hoá trên máy. **Về sau** (tính năng mở rộng, không làm trước hạn nộp): tuỳ chọn **đăng nhập bằng số điện thoại + OTP hoặc Google** cho ai muốn cá nhân hoá sâu hơn.
9. **Thảo luận (Q3 = phương án A):** **bình luận đơn giản** — danh sách phẳng, không trả lời lồng nhau, không thích bình luận; mỗi bình luận qua **cùng bộ lọc AI** như bài đăng; có **nút trả lời nhanh** cho người ngại gõ; bài nhiều bình luận có **AI tóm tắt "Mọi người đang nói gì"** ở đầu.
10. **Vào chế độ Chuyên viên (Q4 = phương án A):** bấm nút chuyển là **hỏi passcode ngay**; có passcode mới xem được giao diện Chuyên viên. *(Hệ quả, Claude ghi:* passcode phải nằm trong Hướng dẫn sử dụng 1 trang cho BGK; dùng lại cơ chế passcode → cookie HttpOnly hiện có của `/ops`, nhập một lần thì nhớ phiên; chuyển về chế độ Người dùng không cần passcode.)
11. **Bố cục chế độ Người dùng = phương án A** (xem phác thảo `nav-layout.html`): **"Kiểm tra" là một tab riêng**; **bỏ** nút 🆘 "Tôi vừa bị lừa" trên bảng tin.
12. **Đầu trang chủ** có **ô kiểu "Bạn đang nghĩ gì?"** để **đăng cảnh báo**, bên dưới là bảng tin.
13. **Trợ lý AI không phải một tab** mà là **nút nổi kiểu khung chat ở góc dưới bên phải trang chủ**; **thỉnh thoảng hiện dòng chữ** gợi ý (ví dụ "Bạn vừa bị lừa? Báo cáo ngay", …).
14. **Tab thay chỗ "Trợ lý AI"**: **bảo vệ bản thân khỏi lừa đảo** (tên ngắn sẽ chốt) — **nâng cao nhận thức** về lừa đảo **và xử lý** khi đã lỡ bị lừa.
15. **Case study mới — quyên góp, từ thiện:** phân biệt **thật / giả / lừa đảo** với các tổ chức thiện nguyện, lời kêu gọi quyên góp giúp người khó khăn, **số tài khoản quyên góp**…, để **mạnh thường quân biết tiền đến đúng người cần giúp**, tránh bê bối.
16. **Cách phân biệt quyên góp thật/giả (Q9 = phương án A):** **đối chiếu danh sách tài khoản quyên góp chính thức** (lấy từ trang chính thức của tổ chức, ghi nguồn + ngày tra) **kèm AI soi dấu hiệu**. Khớp → "Khớp tài khoản công bố trên trang chính thức của …"; không khớp → "Không có trong danh sách chính thức" + các dấu hiệu AI thấy.
17. **Tên tab (Q10):** **"Tự vệ"**.
18. **Lịch xây & thứ tự cắt (Q7)** — Team Lead đồng ý đề xuất của Claude:
    - `29/11`: ADR-010 + bảng dữ liệu mới; khung app 2 chế độ (thanh dưới, nút chuyển có passcode); tab Kiểm tra (dùng lại màn hiện có); quét QR bằng camera.
    - `30/11`: bảng tin + ô đăng cảnh báo + kiểm duyệt C + đồng tình + xếp hạng; tab "Duyệt bài" của chế độ Chuyên viên.
    - `01/12`: trợ lý chat ("Lỡ bị lừa?" + phân tích + soạn nháp bài) + tab Tự vệ + quyên góp + bình luận; smoke `T-016`; Freeze `23:59`.
    - **Cắt theo thứ tự nếu trễ:** (1) AI tóm tắt bình luận → (2) bài học + câu hỏi tự kiểm tra trong "Nhận biết" → (3) bình luận tự viết (giữ trả lời nhanh) → (4) cá nhân hoá theo nhóm người dùng (giữ xếp hạng theo báo cáo + độ mới) → (5) cột trái trên máy tính.
    - **Không cắt:** khung 2 chế độ; bảng tin + đồng tình + kiểm duyệt; trợ lý "Lỡ bị lừa?" với nguồn chính thức; quét QR camera; quyên góp.
19. **Nền mặc định:** chế độ **Người dùng nền sáng** (theme "porcelain" đã có), chế độ **Chuyên viên nền tối** (carbon) — như phác thảo; nút đổi sáng/tối vẫn giữ. *(Thay mặc định tối hiện tại của màn người dùng; `/guardian` vẫn luôn sáng.)*

## 3. Ràng buộc đã biết (từ dự án)

- **Thời gian:** Feature Freeze `01/12 23:59`; nộp nội bộ `03/12 18:00`; sau `03/12 23:59:59` cấm sửa mã, slide, sản phẩm (Điều 10.5). Slide/Video/Hướng dẫn (`T-017`..`T-019`) chưa làm và cần chụp giao diện **sau** khi nâng cấp xong.
- **Vùng đóng băng:** `src/shared/*`, `supabase/migrations/001_init.sql`, `src/components/shared/*`, `src/app/{layout.tsx,globals.css}` chỉ sửa qua **ADR mới**. Thanh điều hướng (`src/components/shared/Navbar.tsx`), khung trang (`layout.tsx`), kiểu dữ liệu và bảng mới cho bảng tin đều nằm trong vùng này → cần **ADR-010** + migration `004`.
- **Chưa có tài khoản người dùng.** Định danh hiện có: `device_hash` trên `scam_alerts`; `/ops` mở bằng passcode → cookie HttpOnly.
- **Thương hiệu:** không dùng thương hiệu, màu, chữ "MoMo" hay logo của ví nào (`PRODUCT.md`). Thanh dưới dùng màu, tên, dấu FinShield theo `DESIGN.md`.
- **Chuẩn thiết kế:** `DESIGN.md` ("Bằng chứng nổi khối") vẫn là chuẩn; lời thường trên màn người dùng; `/guardian` luôn nền sáng tương phản cao; tôn trọng `prefers-reduced-motion`; chế độ Dễ đọc.
- **Hành vi bất biến:** phanh 15 giây chỉ khi bấm "Tiếp tục chuyển"; khoá 30 phút (mô phỏng) chỉ khi rủi ro nghiêm trọng **và** đang nghe máy lạ; mọi phần mô phỏng ghi "Mô phỏng".
- **Dữ liệu cá nhân & pháp lý:** Nghị định 13/2023 (dữ liệu cá nhân); báo cáo công khai có thể nêu số tài khoản/số điện thoại/tên miền của người bị tố → nguy cơ tố sai, bôi nhọ. Dữ liệu demo phải hư cấu (`.example`, số tài khoản giả).
- **Đã có sẵn để dựa vào:** báo cáo người dùng → `scam_alerts` (`source = USER_REPORT`, có `masked_account`, `pii_redacted_preview`, `typology`); cụm cảnh báo cộng đồng theo `recipient_account_hash` (mã hoá một chiều); `/ops` với 3 trợ lý AI đề xuất luật, chuyên viên duyệt; DeepSeek (`deepseek-flash`, có đọc ảnh); giới hạn tần suất theo IP; `jsQR` cho giải mã QR.

## 4. Mục tiêu · Không làm · Phản mục tiêu

**Mục tiêu (thành công khi, trước `01/12 23:59`):**
- BGK mở **một link** trên điện thoại (hoặc máy tính) là thấy một app kiểu ví: thanh dưới 5 nút, nút Quét QR nổi giữa, nút chuyển Người dùng ↔ Chuyên viên.
- Trang chủ là **bảng tin cộng đồng sống**: đăng cảnh báo, đồng tình (= 1 báo cáo), bình luận/trả lời nhanh, nhãn Chưa xác minh/Đã xác minh, mỗi máy một thứ tự bài khác nhau.
- Người vừa bị lừa nhận được **danh sách việc cần làm ngay, cá nhân hoá**, mọi số điện thoại/cổng trình báo **có nguồn chính thức + ngày tra**.
- Mạnh thường quân kiểm tra một lời kêu gọi quyên góp và nhận câu trả lời trung thực: khớp danh sách chính thức hay không, kèm dấu hiệu.
- Quét QR bằng camera điện thoại đưa thẳng vào luồng kiểm tra hiện có.
- Mọi thứ đang chạy vẫn chạy: luồng kiểm tra, phanh 15 giây, khoá 30 phút (mô phỏng), người thân đồng duyệt, `/ops` 3 trợ lý AI, API v1; 375 test cũ vẫn xanh.

**Không làm (trước hạn nộp):** đăng nhập (lộ trình); ảnh trong bài đăng cộng đồng (§7.3); trả lời lồng nhau, thích bình luận, thông báo đẩy; app cài đặt/native; tích hợp thật với ngân hàng, ví, tổ chức từ thiện hay tra tên chủ tài khoản; bật bản port Rust.

**Phản mục tiêu (dù chạy được vẫn là thất bại nếu):**
- Bảng tin thành nơi **tố, bêu tên, lộ dữ liệu cá nhân** của người thật.
- AI **tự viết ra** một số điện thoại, số tài khoản hay đường link "chính thức".
- Người lớn tuổi **không dùng được**: chữ nhỏ, nút nhỏ, nhãn ẩn, chuyển động gây rối.
- Giật lag trên điện thoại rẻ (mất thành quả `T-043`: 60 khung hình/giây).
- Dữ liệu mẫu/mô phỏng **không ghi nhãn**, hoặc tuyên bố đã tích hợp với MoMo/ngân hàng/tổ chức.

**Câu hỏi còn mở:** không còn câu nào thuộc về Team Lead; các lựa chọn Claude tự quyết được đánh dấu *"Đề xuất"* / *"Claude quyết"* để Team Lead soát khi đọc.

## 5. Đề xuất của Claude về hành vi (Team Lead soát khi đọc)

### 5.1. Vòng đời một bài trên bảng tin (theo Q1 = C)

```
Người dùng gửi cảnh báo ──► AI lọc ──┬─ sạch ─────► [Chưa xác minh] hiện trên bảng tin
                                     └─ đáng ngờ ─► [Chờ duyệt] chỉ người đăng thấy
Chuyên viên (chế độ Chuyên viên):  duyệt ─► [Đã xác minh] + được đẩy lên cao
                                   từ chối ─► ẩn, người đăng thấy lý do
Người khác bấm "Đồng tình" ─► +1 báo cáo cho trường hợp đó ─► xếp hạng cao hơn
```

- **Đề xuất — AI che trước khi đăng:** số tài khoản chỉ còn 4 số cuối (`••••1234`, giống `masked_account` hiện có); số điện thoại, họ tên người thật, địa chỉ, ảnh mặt người trong lời kể bị xoá/che; tên miền giữ nguyên (đó là bằng chứng cảnh báo cho người khác). *Lý do:* người khác vẫn nhận ra cùng một kẻ gian, nhưng không lộ dữ liệu cá nhân của ai.
- **Đề xuất — AI đánh dấu "đáng ngờ" khi:** còn sót tên người thật / số điện thoại đầy đủ sau khi che; lời lẽ xúc phạm; tố một cửa hàng/người cụ thể mà không có bằng chứng (ảnh, đường link, số tài khoản); nội dung không liên quan lừa đảo. *Lý do:* đúng các rủi ro tố sai, bôi nhọ, Nghị định 13.
- **Đề xuất — "Đồng tình" nối vào dữ liệu sẵn có:** mỗi lượt đồng tình ghi thành một báo cáo gắn với cùng trường hợp (cùng `recipient_account_hash` / tên miền / loại lừa đảo), nên cụm cảnh báo cộng đồng ở màn kết quả và hàng đợi `/ops` tự thấy số báo cáo tăng. *Lý do:* không tạo hai nguồn sự thật.
- **Đề xuất — từ chối có lý do:** chuyên viên chọn lý do có sẵn (thiếu bằng chứng, lộ thông tin cá nhân, không phải lừa đảo, trùng bài); người đăng thấy lý do.

### 5.2. Định danh theo máy & bảng tin riêng (theo Q2 = A)

- **Đề xuất — mã máy:** lần đầu mở, app tạo một mã ngẫu nhiên lưu trên máy; máy chủ chỉ lưu **bản mã hoá một chiều** của mã này (cùng cách với `device_hash` hiện có). Không hỏi tên, số điện thoại, email. *Lý do:* đúng Q2 = A, không thu dữ liệu cá nhân.
- **Đề xuất — hồ sơ trên máy:** một câu hỏi khi mở lần đầu, **bỏ qua được**: "Bạn là: Sinh viên / Đi làm / Người lớn tuổi / Bán hàng online". Cộng thêm: loại lừa đảo người đó từng kiểm tra, bài đã đồng tình/đã xem. Hồ sơ nằm trên máy; khi lấy bảng tin, app gửi kèm **nhóm người dùng + các loại lừa đảo quan tâm** (không gửi lịch sử chi tiết). *Lý do:* đủ để mỗi người một bảng tin, vẫn giữ riêng tư.
- **Đề xuất — xếp hạng bảng tin** (tính ở máy chủ, đơn giản, giải thích được cho BGK):
  `điểm = log2(1 + số báo cáo) × 3 + (Đã xác minh ? 4 : 0) + mức hợp hồ sơ (0–3) − độ cũ (ngày × 0,5) − (đã xem ? 2 : 0)`.
  *Lý do:* "càng nhiều báo cáo càng dễ lên" (log để một bài không chiếm mãi), xác minh được ưu tiên (Q1), hợp hồ sơ → mỗi người một bảng tin, bài mới và chưa xem được đẩy lên. Hệ số là điểm khởi đầu, chỉnh khi thử.
- **Đề xuất — chống đồng tình ảo:** mỗi mã máy đồng tình **1 lần / bài**; giới hạn theo IP (dùng chung module rate-limit hiện có); bài nhận đồng tình bất thường (nhiều lượt từ ít IP trong thời gian ngắn) được gắn cờ trong chế độ Chuyên viên. Giới hạn đã biết: xoá dữ liệu trình duyệt là có mã máy mới — ghi rõ trên Trang minh bạch.
- **Đề xuất — chuẩn bị cho đăng nhập về sau:** mã máy được thiết kế để sau này **gắn vào tài khoản** (đăng nhập thì gộp lịch sử của máy). **Không đặt nút đăng nhập giả** trước hạn nộp; đăng nhập chỉ xuất hiện ở phần "Lộ trình" của slide/Trang minh bạch. *Lý do:* nguyên tắc trung thực — không có nút bấm vào không chạy.

### 5.3. Bình luận (theo Q3 = A)

- **Đề xuất — trả lời nhanh** (một chạm, đi thẳng không cần AI lọc vì là câu có sẵn): "Tôi cũng bị gọi y hệt" · "Tôi cũng nhận tin nhắn này" · "Tôi suýt mất tiền" · "Tôi đã mất tiền" · "Cảm ơn đã cảnh báo". Mỗi câu kiểu "cũng gặp" **đồng thời tính là một lượt Đồng tình** nếu máy đó chưa đồng tình. *Lý do:* người lớn tuổi tham gia không cần gõ; số báo cáo tăng đúng ý Q1/Q2.
- **Đề xuất — bình luận tự viết:** tối đa 300 ký tự; qua bộ lọc AI của §5.1 (che số tài khoản/điện thoại/tên thật; xúc phạm hoặc tố không bằng chứng → "Chờ duyệt", chỉ người viết thấy). Giới hạn 10 bình luận / giờ / máy.
- **Đề xuất — AI tóm tắt:** hiện khi bài có từ **5 bình luận**; lưu sẵn và chỉ tạo lại khi có thêm 5 bình luận mới (không gọi AI mỗi lần mở bài). Tóm tắt ghi "AI tóm tắt" và không nêu ai nói gì. *Lý do:* chi phí AI thấp, dễ đọc cho người lớn tuổi.
- **Đề xuất — chuyên viên** ẩn được bình luận (cùng danh sách lý do §5.1).

### 5.4. Khung điều hướng (theo §2.11–14)

```
Người dùng:   Trang chủ · Kiểm tra · ( Quét QR ) · Tự vệ · Tôi        + nút chat AI nổi góc dưới phải (trang chủ)
Chuyên viên:  Duyệt bài · Cảnh báo · ( AI Điều tra ) · Luật · Thống kê   (nền tối)
```

- **Đề xuất — tên tab §2.14: "Tự vệ"** (đúng nghĩa "tự bảo vệ bản thân", 5 ký tự vừa nhãn tab). Phương án khác: "An toàn", "Phòng lừa". Bên trong có 2 phần: **"Nhận biết"** (chiêu lừa mới, bài học ngắn, tự kiểm tra kiến thức) và **"Lỡ bị lừa?"** (kế hoạch xử lý do AI cá nhân hoá — chức năng chính của trợ lý, §2.5).
- **Đề xuất — chế độ Chuyên viên:** các tab như trên; nền tối để phân biệt; bản đồ nhóm tài khoản và tải lô CSV chỉ trên máy tính (điện thoại hiện "Mở trên máy tính").
- **Đề xuất — bong bóng gợi ý của nút chat:** xoay vòng vài câu ("Bạn vừa bị lừa? Báo cáo ngay", "Nhận được tin nhắn lạ? Hỏi mình nhé", "Định quyên góp? Kiểm tra tài khoản trước"); hiện sau ~20 giây ở trang chủ, mỗi câu ~6 giây, tối đa 3 lần mỗi phiên, có nút tắt; không chuyển động khi `prefers-reduced-motion`. *Lý do:* nhắc mà không làm phiền (nguyên tắc 2 của sản phẩm).
- **Đề xuất — máy tính:** cùng các tab chuyển thành cột trái; nội dung giữa rộng ~600px; nút chat nổi giữ góc dưới phải.
- **Đề xuất — tab "Tôi":** nhóm người dùng (hồ sơ §5.2), lịch sử kiểm tra trên máy, chế độ Dễ đọc, và đường dẫn tới các trang hiện có: Câu chuyện (`/story`), Trang minh bạch (`/trust`), Dành cho đối tác (`/developers`), Trạng thái (`/status`). `/guardian/[token]` vẫn là trang riêng không có thanh dưới (người thân mở từ link).

### 5.5. Quyên góp / từ thiện (theo Q9 = A)

- **Đề xuất — đầu vào:** dán lời kêu gọi (chữ, link), ảnh chụp bài đăng hoặc màn hình chuyển khoản, quét mã QR, hoặc nhập số tài khoản + ngân hàng. Có ở tab Kiểm tra (mục "Quyên góp") và trong khung chat.
- **Đề xuất — bước 1, đối chiếu danh sách chính thức** (`data/charity-official-accounts.json`, mới): mỗi dòng gồm tổ chức, chiến dịch, ngân hàng (mã BIN), số tài khoản, tên chủ tài khoản, **đường dẫn trang chính thức**, **ngày tra**, **hạn chiến dịch** (nếu có). So khớp theo BIN + số tài khoản (VietQR đã giải ra được hai thông tin này).
  - Khớp và còn hạn → **"Khớp tài khoản công bố trên trang chính thức của … (tra ngày …)"** + đường dẫn nguồn.
  - Khớp nhưng chiến dịch đã hết hạn → "Tài khoản này từng được công bố cho chiến dịch … (đã kết thúc). Hãy kiểm tra trang chính thức trước khi chuyển."
  - Lời kêu gọi **nêu tên một tổ chức có trong danh sách** nhưng số tài khoản **không có** trong danh sách → **nghi giả danh**, mức rủi ro cao.
  - Không liên quan tổ chức nào trong danh sách → "Không có trong danh sách chính thức" + bước 2.
- **Đề xuất — bước 2, AI soi dấu hiệu** (tầng lọc từ khoá + mô hình AI như luồng kiểm tra hiện có): tài khoản cá nhân nhưng xưng là quỹ/tổ chức; tên người nhận trong ảnh chuyển khoản khác tên tổ chức; thúc giục chuyển gấp, đánh mạnh vào cảm xúc; xin chuyển qua nhiều tài khoản; link lạ, xin mã OTP; không nói gì về việc công khai số tiền nhận/phân phối (Nghị định 93/2021/NĐ-CP yêu cầu cá nhân vận động phải thông báo UBND cấp xã, ghi sổ và công khai — **cần đối chiếu văn bản gốc và kiểm tra đã có nghị định thay thế chưa**); cộng đồng đã báo cáo tài khoản này (cụm cảnh báo hiện có).
- **Đề xuất — luôn kèm "Trước khi quyên góp":** xem trang chính thức của tổ chức; xem tên người nhận hiện trong app ngân hàng có khớp không; hỏi về việc công khai sao kê; ưu tiên kênh chính thức của tổ chức.
- **Đề xuất — trung thực:** "Khớp danh sách" không phải bảo đảm; luôn hiện ngày tra; **không** tuyên bố đã tích hợp với tổ chức hay ngân hàng nào.
- **Đề xuất — bảng tin:** thêm loại "Quyên góp giả" để bài cảnh báo về từ thiện được phân loại và cá nhân hoá.
- **Ghi nhận khi tra cứu 28/11:** số tài khoản tiếp nhận ủng hộ của MTTQ **thay đổi theo từng đợt vận động** (ví dụ đợt bão số 3 năm 2024 khác đợt bão số 10 tháng 10/2025) và đã có tài khoản **giả mạo MTTQ** lan truyền. Tìm kiếm chưa ra trang mattran.org.vn gốc → **mỗi dòng trong danh sách phải được mở và đối chiếu trực tiếp trên trang chính thức khi xây**, không lấy từ báo.

### 5.6. Kế hoạch "Lỡ bị lừa?" (chức năng chính của trợ lý, §2.5)

- **Đề xuất — 3 câu hỏi:** chuyển tiền qua đâu (ngân hàng nào / ví nào), bao lâu rồi, đã lộ gì thêm (mật khẩu, OTP, ảnh CCCD, cài ứng dụng lạ?). AI dựa vào đó sắp thứ tự việc cần làm.
- **Các việc (khớp với khuyến cáo của ngân hàng và báo chí tra ngày 28/11):** gọi ngay tổng đài ngân hàng hoặc đến chi nhánh để **yêu cầu tra soát / tạm khoá**; **trình báo công an**; **lưu bằng chứng** (biên lai, tin nhắn, lịch sử cuộc gọi, số tài khoản nhận); **không chuyển thêm tiền** để "mở khoá hồ sơ"; **cảnh giác "dịch vụ lấy lại tiền"** và người tự xưng luật sư/công an liên hệ sau đó (cơ quan chức năng không làm việc qua điện thoại); đổi mật khẩu, gỡ ứng dụng lạ nếu đã cài.
- **Yêu cầu nguồn (Q8):** mọi số điện thoại / cổng trình báo (tổng đài các ngân hàng lớn, đường dây nóng, cổng cảnh báo `canhbao.khonggianmang.vn`…) lưu trong một file dữ liệu có **đường dẫn trang chính thức + ngày tra**; chỉ lấy từ trang của chính ngân hàng / cơ quan đó; có test bảo đảm mỗi mục đều có nguồn. Tra cứu 28/11 qua công cụ tìm kiếm **chưa** ra được trang chính thức của Bộ Công an / cổng cảnh báo → phải mở trực tiếp khi xây.
- **Đề xuất — kết quả:** danh sách việc có ô đánh dấu, lưu trên máy; nút "Đăng cảnh báo cho cộng đồng" tạo sẵn bài (AI che thông tin, người dùng duyệt trước khi đăng).

### 5.7. Trợ lý AI làm được gì (Q6 phần còn mở)

- **Đề xuất — làm được:** (1) kế hoạch "Lỡ bị lừa?" (§5.6, chức năng chính); (2) phân tích tin nhắn / link / ảnh người dùng dán vào, bằng **chính luồng kiểm tra hiện có**, trả về thẻ tóm tắt + nút mở kết quả đầy đủ; (3) kiểm tra lời kêu gọi quyên góp (§5.5); (4) soạn nháp bài cảnh báo cho bảng tin (người dùng duyệt); (5) trả lời câu hỏi về các chiêu lừa dựa trên kho mẫu lừa đảo, có dẫn nguồn; (6) dẫn tới tính năng (mở quét QR, bài học trong "Tự vệ").
- **Đề xuất — không làm:** thực hiện hay huỷ giao dịch; gọi ngân hàng thay người dùng; hứa lấy lại được tiền; tư vấn pháp lý ngoài hướng dẫn chính thức; giới thiệu bất kỳ "dịch vụ lấy lại tiền" nào. Dùng lại lớp chống prompt injection hiện có.
- **Theo Team Lead (§2.13):** nút chat ở **trang chủ**.

## 6. Phương án xây dựng (Team Lead chọn **A**, 28/11)

| | Cách | Đánh đổi |
| :-: | :--- | :--- |
| **A ✔** | **Thay khung ngay trong app Next.js hiện tại**: thanh trên → thanh dưới (máy tính: cột trái) + nút chuyển chế độ; `/` thành bảng tin; Kiểm tra dùng lại màn hiện có; `/ops` chia tab | Một link, dùng lại gần hết logic và test. Phải sửa vùng đóng băng qua ADR-010; mọi trang đổi điều hướng → rủi ro hồi quy, chặn bằng 375 test + smoke + lùi bản Vercel tức thì |
| B | Khu mới song song dưới đường dẫn riêng, giữ giao diện cũ, ngày cuối mới chuyển `/` | Production đứng yên khi xây, nhưng hai giao diện/hai thanh điều hướng cùng tồn tại, vẫn phải bọc màn cũ, rủi ro dồn vào lần chuyển cuối, nhiều code hơn |
| C | App riêng (cài đặt / React Native) gọi API hiện có | Loại: BGK phải cài, thêm một bộ code, iOS không kịp |

**Vì sao A:** BGK chỉ mở một link; logic kiểm tra, `/ops`, AI được dùng lại; khả năng "lùi lại" của B đã có sẵn nhờ lịch sử deploy Vercel.

## 7. Thiết kế kỹ thuật (Claude quyết, theo A)

### 7.1. ADR-010 và vùng đóng băng
- Viết `ADR-010` (trong `.ai/DECISIONS.md`) mở có giới hạn: `src/app/layout.tsx` (thay `Navbar` bằng khung app), `src/components/shared/*` (khung app mới thay `Navbar.tsx`), `src/shared/{types,schemas,db-interfaces,in-memory-repos}.ts` (kiểu + kho dữ liệu cộng đồng, loại lừa đảo "Quyên góp giả"), migration mới **`004_community.sql`** (không sửa `001`). Mọi file khác của vùng đóng băng giữ nguyên.

### 7.2. Đường dẫn
| Chế độ | Tab | Đường dẫn | Nội dung |
| :--- | :--- | :--- | :--- |
| Người dùng | Trang chủ | `/` | ô đăng cảnh báo + bảng tin + nút chat AI nổi |
| | Kiểm tra | `/kiem-tra` | màn kiểm tra + màn kết quả **hiện có** (chuyển từ `/`), thêm mục "Quyên góp" |
| | Quét QR | lớp phủ camera trên mọi trang | giải mã ra `qrPayload` → `/kiem-tra` chạy luồng sẵn có |
| | Tự vệ | `/tu-ve` | "Lỡ bị lừa?" + "Nhận biết" |
| | Tôi | `/toi` | nhóm người dùng, lịch sử trên máy, Dễ đọc, link `/story` `/trust` `/developers` `/status` |
| | (chi tiết bài) | `/bai/[id]` | bài + bình luận + trả lời nhanh + AI tóm tắt |
| Chuyên viên | Duyệt bài | `/ops` | hàng đợi bài/bình luận chờ duyệt, bài nhiều báo cáo, cờ đồng tình bất thường |
| | Cảnh báo · Điều tra · Luật · Thống kê | `/ops/canh-bao`, `/ops/dieu-tra`, `/ops/luat`, `/ops/thong-ke` | tách từ trang `/ops` hiện có, dùng lại component |
- `/guardian/[token]` giữ nguyên, **không** có khung app. `/story`, `/trust`, `/developers`, `/status` nằm trong khung (thanh dưới vẫn hiện), nội dung giữ nguyên.
- Nút chuyển chế độ ở thanh trên: sang Chuyên viên → mở `/ops`; chưa có cookie phiên → cổng passcode hiện có hiện ngay (Q4 = A). Về Người dùng → `/`.
- Tour BGK (`JudgeTourPopover`) và `PRODUCT.md` cập nhật theo đường dẫn mới (bước 1 là `/kiem-tra`, thêm bước bảng tin).

### 7.3. Dữ liệu (migration `004_community.sql` + repo in-memory tương đương)
- `community_posts`: `id`, `title` (≤ 120), `body` (≤ 1000, **đã che**), `typology`, `cluster_key` (hash tài khoản nhận / tên miền chuẩn hoá / null), `masked_account`, `domain_normalized`, `status` (`PENDING_REVIEW` · `UNVERIFIED` · `VERIFIED` · `REJECTED` · `HIDDEN`), `reject_reason`, `ai_flags` (JSON), `author_device_hash`, `source_verdict_id` (nếu đăng từ màn kết quả), `report_count`, `comment_count`, `is_seed`, `created_at`, `reviewed_at`.
- `post_reports` (đồng tình): `post_id`, `device_hash`, `ip_hash`, `kind` (`AGREE` / mã trả lời nhanh), `created_at`; **duy nhất (`post_id`, `device_hash`)**.
- `post_comments`: `id`, `post_id`, `device_hash`, `body` (≤ 300, đã che) hoặc `quick_reply_code`, `status` (`VISIBLE` · `PENDING_REVIEW` · `HIDDEN`), `created_at`.
- `post_summaries`: `post_id`, `summary`, `comment_count_at`, `created_at`.
- RLS: **không** cho `anon` đọc/ghi trực tiếp; mọi truy cập qua API phía máy chủ (giống `guardian_requests`).
- **Không ảnh trong bài v1** (Claude quyết): ảnh người dùng đính kèm chỉ dùng để AI trích chữ khi soạn bài, **không** đăng lên. *Lý do:* che mặt/tên trong ảnh đáng tin cậy là việc lớn; tránh lộ dữ liệu.
- Nối với dữ liệu cũ: mỗi **bài** tạo/ghép **một** `scam_alerts` (`USER_REPORT`) cho hàng đợi `/ops`; **lượt đồng tình không** tạo dòng `scam_alerts` mới mà được **cộng vào số đếm cụm cộng đồng** (tín hiệu `community-cluster` đếm thêm `post_reports` của bài cùng `cluster_key`).
- Bài mẫu (`is_seed`): ~12 bài hư cấu (`.example`, số tài khoản giả), số báo cáo khởi tạo; **mang nhãn "Bài mẫu"** (nguyên tắc trung thực).
- File dữ liệu mới: `data/official-contacts.json` (tổng đài ngân hàng, cơ quan, cổng trình báo) và `data/charity-official-accounts.json`; mỗi mục **bắt buộc** `sourceUrl` (trang của chính đơn vị đó) + `checkedAt`; test chặn mục thiếu nguồn. Khai báo trong `README.md` §7.

### 7.4. API (Route Handlers, `runtime = nodejs`)
- `POST /api/community/feed` — body: nhóm người dùng, loại lừa đảo quan tâm, tối đa 200 id bài đã xem; trả trang bài đã xếp hạng (§5.2). Xếp hạng tính bằng TypeScript trên tập ứng viên (bài 30 ngày gần nhất, không `REJECTED/HIDDEN`, `PENDING_REVIEW` chỉ hiện với chính người đăng).
- `POST /api/community/posts` — tạo bài: giới hạn tần suất → che thông tin (bộ che PII hiện có) → AI kiểm (§5.1) → `UNVERIFIED` hoặc `PENDING_REVIEW`. **AI lỗi/hết hạn mức → che xác định + `PENDING_REVIEW`** (mặc định an toàn).
- `POST /api/community/posts/[id]/report` (đồng tình), `GET|POST /api/community/posts/[id]/comments`.
- `POST /api/assistant` — trợ lý (§7.5). `POST /api/charity/check` hoặc mở rộng `POST /api/shield/analyze` với chế độ quyên góp (người xây chọn, miễn dùng chung tầng phát hiện).
- `/api/ops/community/*` — duyệt/từ chối/xác minh/ẩn; sau cổng cookie phiên `/ops` hiện có.
- Mã máy: chuỗi ngẫu nhiên trong `localStorage`, gửi kèm header; máy chủ băm bằng khoá HMAC hiện có (`resolveRuntimeHmacSecret`). Giới hạn tần suất dùng module hiện có.

### 7.5. Trợ lý AI (nút chat nổi ở trang chủ)
- **Bộ định tuyến ý định, không phải tác tử tự do:** chip gợi ý → luồng cố định; câu tự gõ → phân loại (từ khoá + gọi mô hình ngắn) vào `RECOVERY` · `ANALYZE` · `CHARITY` · `DRAFT_POST` · `QA` · `NAVIGATE` · `OUT_OF_SCOPE`.
- **Số liệu không do AI viết:** mọi số điện thoại, số tài khoản, đường link chính thức được chèn từ `data/official-contacts.json` / `data/charity-official-accounts.json` theo khoá; AI chỉ chọn thứ tự và lời lẽ. Test: câu trả lời không chứa dãy số dạng điện thoại/tài khoản nào ngoài dữ liệu có nguồn.
- `ANALYZE` / `CHARITY` gọi đúng luồng kiểm tra hiện có, trả thẻ tóm tắt + nút "Xem chi tiết" mở `/kiem-tra`.
- `DRAFT_POST` tạo bản nháp, người dùng sửa/duyệt rồi mới gửi qua `POST /api/community/posts`.
- Dùng lại `deepseek-client.ts`, lớp chống prompt injection, hạn mức gọi/ngày và fallback khi mô hình lỗi (khi lỗi: luồng "Lỡ bị lừa?" vẫn chạy được bằng danh sách việc mặc định từ dữ liệu).
- Kế hoạch "Lỡ bị lừa?" là **một component dùng chung** cho khung chat và tab Tự vệ; danh sách việc + trạng thái đánh dấu lưu trên máy.

### 7.6. Quét QR bằng camera
- `getUserMedia({ video: { facingMode: 'environment' } })`; dùng `BarcodeDetector` nếu trình duyệt có, nếu không thì `jsQR` trên khung hình canvas (~8 lần/giây); dừng camera khi đóng lớp phủ hoặc tab ẩn.
- Bị từ chối quyền / không có camera → nút "Chọn ảnh mã QR" (luồng tải ảnh hiện có). Mã đọc được → `/kiem-tra` với `qrPayload` (trường đã có trong `AnalyzeRequestSchema`).

### 7.7. Quyên góp
- Bộ phát hiện xác định mới (`src/lib/detectors/charity.ts`): so khớp BIN + số tài khoản với danh sách chính thức, nhận tên tổ chức được nhắc tới, từ khoá dấu hiệu; tín hiệu đưa vào verdict như các tầng hiện có; mô hình AI nhận thêm ngữ cảnh quyên góp. Kết quả và nhãn theo §5.5.
- Thêm ~10 ca quyên góp hư cấu vào bộ đánh giá ở tách **`dev`**; **số holdout chính thức giữ nguyên** trừ khi chạy lại live holdout và cập nhật mọi nơi trích dẫn.

### 7.8. Giao diện, trợ năng, hiệu năng
- Theo `DESIGN.md` (màu, chữ Tektur / Be Vietnam Pro / JetBrains Mono, cách nổi khối); cập nhật mục Overview (mặc định sáng cho Người dùng), Navigation + thêm thành phần mới (thanh dưới, nút QR, nút chat, thẻ bài, ô đăng cảnh báo) vào `DESIGN.md`. Mặc định theo §2.19: Người dùng sáng, Chuyên viên tối (`ThemeProvider` hiện chọn theme theo vai trò bề mặt — mở rộng cho 2 chế độ). Kiểm lại tương phản của bàn soi/relief stage trên nền sáng.
- Vùng bấm ≥ 48px, nhãn tab luôn hiện, chữ thân bài ≥ 16px trên điện thoại, chế độ Dễ đọc áp dụng cho bảng tin/chat, `prefers-reduced-motion`, nhãn ARIA cho thanh dưới/nút nổi, bẫy focus trong khung chat và lớp phủ camera; thanh dưới chừa `safe-area-inset-bottom`.
- Giữ ngân sách `T-043`: không thêm thư viện nặng; bảng tin tải theo trang; camera và khung chat tải lười.

### 7.9. Kiểm thử & tài liệu
- Test đơn vị: xếp hạng; che thông tin + mặc định `PENDING_REVIEW` khi AI lỗi; đồng tình duy nhất/giới hạn tần suất; trả lời nhanh = đồng tình; so khớp quyên góp (khớp / hết hạn / giả danh / không có); mọi mục dữ liệu chính thức có nguồn + ngày; trợ lý không tự sinh số; repo in-memory ↔ Supabase cùng hành vi (theo mẫu test parity hiện có).
- Cập nhật kịch bản smoke `T-016` (thêm: đăng bài → đồng tình → chuyên viên xác minh → lên cao; quét QR; "Lỡ bị lừa?"; quyên góp).
- Cập nhật `PRODUCT.md` (bề mặt, tour), `DESIGN.md`, `README.md` (tính năng, dữ liệu mới + nguồn), Trang minh bạch (cá nhân hoá trên máy, kiểm duyệt bảng tin, nguồn số liệu), Hướng dẫn 1 trang (passcode chuyên viên).

### 7.10. Claude quyết sau khi đọc lại dưới vai người xây
- **Độ rộng nội dung:** bảng tin, Tự vệ, Tôi, chi tiết bài ~600px ở giữa; `/kiem-tra` và các tab Chuyên viên giữ bố cục rộng hiện có trong vùng nội dung bên phải cột trái (máy tính).
- **Chuyên viên trên máy tính:** cùng 5 tab (cột trái), không giữ trang `/ops` một trang cũ song song.
- **Mức hợp hồ sơ (§5.2):** một bảng ánh xạ nhóm người dùng → các loại lừa đảo hay gặp (ví dụ Người lớn tuổi → giả danh công an/ngân hàng; Bán hàng online → bill giả, giả shipper; Sinh viên → việc làm/đầu tư nhiệm vụ, trúng thưởng) nằm trong một file cấu hình, người xây chỉnh.
- **Danh bạ chính thức** gồm ngân hàng lớn **và ví điện tử**, chỉ ghi tên bằng chữ (không logo), số và nguồn lấy từ trang của chính đơn vị đó.
- **Hội thoại trợ lý không lưu ở máy chủ**: chỉ giữ trong phiên trên máy; máy chủ chỉ ghi nhật ký kỹ thuật đã che thông tin (như luồng kiểm tra hiện có).
- **Nhãn loại lừa đảo** trong ô đăng cảnh báo dùng lời thường (qua `plain-copy.ts`), ánh xạ vào `ScamTypology` (thêm `CHARITY_SCAM`).

## 8. Để người xây tự quyết
Cấu trúc component, tên file/hàm, chi tiết SQL và chỉ mục, hình dạng JSON của API (trong khuôn §7.4), bộ icon (`lucide-react` đã có), lời văn cụ thể (theo quy tắc lời thường), chi tiết chuyển động, hệ số xếp hạng sau khi thử.

## 9. Ngoài phạm vi / Không làm

- Đăng nhập (số điện thoại + OTP, Google) — **lộ trình mở rộng**, không làm trước hạn nộp (Q2).
- Ảnh trong bài đăng cộng đồng; trả lời lồng nhau; thích bình luận; thông báo đẩy.
- App cài đặt / native; tích hợp thật với ngân hàng, ví, tổ chức từ thiện; tra tên chủ tài khoản.
- Bật bản port Rust (`exp/rust-anything`).
