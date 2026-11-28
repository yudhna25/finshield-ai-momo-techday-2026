# Report — T-045 Thử rust-anything + tư vấn hướng đi (`28/11 21:05`)

**Vai trò:** Claude (Opus 5.5) — Orchestrator. **Yêu cầu Team Lead:** đọc toàn dự án; cài rust-anything (`npm i -g rust-anything`, `rust-anything setup`), chạy `rust-anything go -- <lệnh chậm>` và port tới khi `rust-anything gate` pass; đọc lại đề + cách chấm; tư vấn giữa (1) viết lại toàn bộ bằng Rust + quét QR camera, liên kết thanh toán, dữ liệu lừa đảo với ví/ngân hàng, cộng đồng chống scam, AI lập luật, hỗ trợ nạn nhân và (2) giữ sản phẩm, thêm vài tính năng đó, làm lại toàn bộ bằng WebGL/Three.js/GSAP. Thay cho report [plain-story-trust](./20261128-2015_orchestrator_plain-story-trust.md).

## 1. Kết quả port Rust (nhánh `exp/rust-anything` @ `d111427`, worktree `.worktrees/rust-anything`, **chưa merge, chưa push**)
- **Lệnh chậm được chọn:** `npm run eval` chế độ deterministic (`node --import tsx tests/evals/run-eval.ts`), chạy toàn bộ tầng 1 trên 116 ca. Profile: 1.468 ms, **chỉ 10% thời gian nằm trong code của đội** (phần còn lại là nạp module/tsx). Hàm nóng nhất: `decodeQrFromImageBase64` (`src/lib/detectors/vietqr.ts:11`, 27% tổng, nhưng gần như toàn bộ là `sharp` + `jsQR`).
- **Port:** `rust/decode-qr-from-image-base64-rs/src/port.rs` (96 dòng, 0,8× số dòng TS): giải mã base64 giống hệt `Buffer.from(…,'base64')` của Node (bỏ ký tự lạ, dừng ở `=` hoặc ký tự ngoài BMP), bỏ tiền tố `data:image/…;base64,` chỉ theo ASCII như regex `/i` không `u`, chặn ảnh > 4 triệu điểm ảnh trước khi giải mã (giống `limitInputPixels`), đọc ảnh bằng `image` (JPEG/PNG/GIF/WebP), giải QR bằng `rqrr`, thử ảnh đảo màu như `jsQR` `attemptBoth`.
- **Gate:** PASS toàn bộ (fmt, clippy không cảnh báo, cargo test 3 test/7 assert, 0 `unsafe`, kích thước, không chép kết quả ghi sẵn, build, API, **229/229 ca khớp**). 229 ca = 200 ca sinh tự động + 10 lượt gọi thật từ eval + 3 lượt từ `tests/core/vietqr-and-url.test.ts` + bẫy regex.
- **Bench:** 441 µs → 241 µs mỗi lượt (**1,8× nhanh hơn**, tính cả chi phí gọi qua napi). Báo cáo: `rust/decode-qr-from-image-base64-rs/report/REPORT.md` + `card.svg`.
- **Không `enable`:** `enable` sẽ sửa `vietqr.ts` để gọi module `.node`. Module này chỉ build được cho Windows trên máy này; Vercel chạy Linux → bật lên sẽ làm hỏng production. `main` và bản online **không đổi**.

### Môi trường đã cài trên máy Team Lead
- `rust-anything 5.0.2` (npm global, đã kiểm tra: 11k sao GitHub, không có install script). `rust-anything setup` thêm MCP server + skill cho Claude Code, Codex, Gemini CLI, OpenCode (bản sao lưu `*.rust-anything.bak` cạnh từng file cấu hình). Gỡ: `rust-anything setup --remove`.
- Rust 1.100.1 qua rustup (Team Lead đồng ý trong phiên): toolchain `stable-x86_64-pc-windows-msvc` (mặc định) + `stable-x86_64-pc-windows-gnu` + `llvm-tools`. **Máy thiếu Windows SDK** nên MSVC không link được; build dùng GNU với 3 mẹo (xem handoff §3).

## 2. Đề thi — kiểm tra lại ngày `28/11`
- `exam.json` **không đổi** so với bản lưu `25/11`. FAQ thêm 1 mục (lỗi AWS/Kiro), không ảnh hưởng.
- **Ban giám khảo trên web giờ có 11 người** (Thể lệ Điều 21 vẫn ghi 7): thêm Bùi Huỳnh Kinh Luân (Manager - Software Engineering), Trịnh Xuân Tuân (Head of Data Science), Nguyễn Thanh Hải (Manager - Data Engineering), Lê Văn Thể (AI Research Engineer). Nghiêng mạnh về AI/Data → họ sẽ hỏi sâu về cách đánh giá, dữ liệu, chi phí.
- **Cách chấm (Điều 18–19):** 3 tiêu chí Sáng tạo · Chất lượng & mức độ hoàn thiện · Tiềm năng tác động. **Thể lệ không công bố trọng số** ("Cách tính điểm chi tiết do BGK thống nhất trước khi chấm"); ghi chú "1/3 trọng số" trong `TOPIC_DEEP_ANALYSIS.md` là giả định, đã sửa. Sơ loại: ≥ 3 giám khảo chấm độc lập trên **bài nộp** (link, video ≤ 3 phút, slide ≤ 10 trang, guide 1 trang, zip) → Top 5. Chung kết: thuyết trình + hỏi đáp, **phải dựa trên bài đã nộp, slide không được sửa**. Sau `23:59:59 03/12` cấm sửa code/slide/sản phẩm (Điều 10.5).
- FAQ: BTC **không cung cấp API/SDK/sandbox MoMo**; dữ liệu cá nhân phải có đồng ý rõ ràng và khai báo nguồn (Điều 11–12).

## 3. Tư vấn: chọn hướng nào
**Kết luận: không chọn nguyên vẹn hướng nào.** Giữ sản phẩm hiện tại (hướng 2 nhưng không làm lại toàn bộ), thêm 2 tính năng còn thiếu của hướng 1, chỉ thêm tối đa một cảnh 3D ở `/story`, và dồn sức cho video + slide.

### Vì sao không chọn hướng 1 (viết lại toàn bộ bằng Rust)
- **Thời gian:** còn 5 ngày tới hạn cứng, Feature Freeze `01/12`. App có ~20.900 dòng TS (99 file nguồn, 375 test) gồm cả giao diện React. Viết lại bằng Rust = viết lại cả giao diện (Leptos/Dioxus) hoặc làm app native.
- **Bằng chứng đo hôm nay:** code của đội chỉ chiếm 10% thời gian chạy; hàm nóng nhất nhanh lên 1,8× = tiết kiệm ~0,2 ms mỗi ảnh. Người dùng chờ mô hình AI (tới ~4,5 giây), không chờ tầng 1 (~40–50 ms p95). BGK sẽ không cảm nhận được.
- **Rủi ro vận hành:** module Rust native cần bản build Linux cho Vercel; hôm nay build trên Windows đã cần 3 mẹo. Tiêu chí 2 chấm "vận hành ổn định" → đây là rủi ro lớn nhất.
- **App cài đặt** (native) làm BGK khó "tự dùng thử, không phụ thuộc máy của đội"; iOS gần như không kịp.
- **Liên kết thanh toán thật, chia sẻ dữ liệu lừa đảo với ví/ngân hàng thật:** không có API MoMo/ngân hàng (FAQ), cần hợp tác + pháp lý (NHNN, Nghị định 13/2023). Chỉ làm được ở dạng **Mô phỏng**, mà app đã có: API v1 cho đối tác + định dạng SIMO-ready (đề xuất, chưa tích hợp).
- **Phần lớn hướng 1 đã có sẵn:** cộng đồng giữ riêng tư (cụm cảnh báo theo tài khoản nhận đã mã hoá một chiều), báo cáo → `/ops` → 3 trợ lý AI đề xuất luật → chuyên viên duyệt → luật áp dụng ngay cho app và API. Đây chính là "AI lập luật từ báo cáo cộng đồng".
- **Rust nên giữ ở đâu:** nhánh `exp/rust-anything` làm bằng chứng kỹ thuật. Không đưa vào slide như thể đang chạy trên production (nguyên tắc trung thực số liệu trong `PRODUCT.md`); nếu nhắc thì ghi "lộ trình".

### Vì sao không làm lại toàn bộ bằng WebGL/Three.js/GSAP
- Đội vừa làm lại giao diện (`T-042`, finish review *ship*), viết lại bằng lời thường và sửa giật lag (điện thoại 28 → 60 khung hình/giây) **vì người dùng là sinh viên và người lớn tuổi**. WebGL toàn trang kéo hiệu năng trên điện thoại rẻ đi xuống, khó đọc hơn cho người già; `/guardian` phải luôn nền sáng tương phản cao.
- 3 tiêu chí chấm ý tưởng, độ ổn định và quy mô tác động — không chấm hiệu ứng. Hiệu ứng giúp ấn tượng đầu trong video, nhưng 11 giám khảo là CTO và trưởng nhóm AI/Data/kỹ thuật: họ chấm chiều sâu AI, cách đánh giá, chi phí.
- "Làm lại toàn bộ" trong 3 ngày trước Freeze = rủi ro hồi quy trên sản phẩm 375 test đang chạy ổn.

### Nên làm (theo thứ tự, mỗi việc nhỏ, có test)
1. **Quét QR bằng camera** ngay trên web (`getUserMedia`; dùng `BarcodeDetector` nếu trình duyệt có, nếu không thì `jsQR` đã có trong dự án), đưa thẳng nội dung vào luồng kiểm tra sẵn có. Hiện chỉ có tải ảnh QR lên. Khớp hành động thật ở quầy/khi nhận mã chuyển khoản.
2. **"Tôi vừa bị lừa / vừa lỡ chuyển tiền"** — trợ lý hỗ trợ nạn nhân: hỏi 2–3 câu, AI cá nhân hoá danh sách việc cần làm ngay (gọi ngân hàng yêu cầu tra soát/phong toả, trình báo công an, lưu bằng chứng, cảnh giác "dịch vụ lấy lại tiền" — lừa đảo lần 2), tạo sẵn báo cáo gửi `/ops`. Hiện app chưa có luồng này. Đưa sản phẩm vào cả chủ đề **Trợ lý AI** lẫn **Chống lừa đảo**. **Số điện thoại/cổng trình báo phải kiểm tra từ nguồn chính thức trước khi đưa lên.**
3. *(Chỉ khi 1–2 xong trước `30/11`)* **Một cảnh 3D duy nhất** ở đầu `/story` (dòng tiền bị chặn qua 4 pha), tải lười, có bản tĩnh khi `prefers-reduced-motion`, không đặt trên `/`, màn kết quả hay `/guardian`.
4. **`T-016` smoke + Freeze `01/12`**, rồi **video 3 phút + slide 10 trang + guide 1 trang** (`T-017`..`T-019`, đang `TODO`) — đây là thứ BGK sơ loại xem đầu tiên và slide dùng lại ở Chung kết.

## 4. Kiểm tra & giới hạn
- `main` không đổi code (chỉ docs). Không chạy lại `npm test` trên `main` vì không có thay đổi mã.
- Chưa chạy module Rust bên trong app Next.js (chỉ qua `diff`/`bench` của rust-anything); chưa build cho Linux.
- `rqrr` và `jsQR` có thể khác nhau trên ảnh QR mờ/nghiêng ngoài 229 ca đã ghi; cần `rust-anything fuzz` + ảnh thật trước khi bật.
- Tư vấn §3 là nhận định của Orchestrator, Team Lead quyết.
