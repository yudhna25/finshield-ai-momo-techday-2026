# R03 — Benchmark Sản phẩm Chống lừa đảo & Định hướng Nâng cấp UI cho FinShield AI

- **Tác giả:** Claude (Opus 5.5) — Orchestrator · **Ngày:** 27/11/2026
- **Mục tiêu:** Học từ sản phẩm chống lừa đảo hàng đầu và từ chính MoMo (đơn vị tổ chức), cộng với xu hướng thiết kế được Awwwards vinh danh, để chọn các nâng cấp **gây ấn tượng mạnh nhất với BGK** mà vẫn kịp trước Feature Freeze `01/12 23:59`.
- **Phương pháp:** tìm kiếm web và đọc trang chính thức/báo chí (nguồn ở cuối); duyệt bộ sưu tập Awwwards mục *Security*; đối chiếu với tiêu chí chấm (Điều 18) và thành phần BGK.

---

## 1. Ai chấm và họ sẽ nhìn gì

**BGK gồm 7 người, đều là lãnh đạo kỹ thuật và AI của MoMo:** CTO, Head of AI & Data, Research Scientist, các Manager/Lead AI Engineering và Software Engineering.

Tiêu chí chấm có 3 phần: **Sáng tạo**, **Chất lượng & hoàn thiện**, **Tiềm năng tác động**. Hệ quả:

1. **Chiều sâu AI và độ chặt về đo lường** (eval holdout, chi phí, độ trễ, chống injection) được chấm kỹ hơn mức trang trí giao diện. FinShield đã có nền tốt: holdout live đạt HIGH 70%, CRITICAL 100%, FPR 0%, khoảng 11 đồng/ca.
2. **Không lặp lại thứ MoMo đã có** (xem §2). Phải cho thấy *bổ sung* được gì cho MoMo.
3. **Kịch bản tích hợp thực tế** (API, cách vận hành của đội Fraud Ops, tuân thủ quy định NHNN) chứng minh "tiềm năng tác động".

## 2. MoMo đã làm gì — đừng lặp lại, hãy nối tiếp

| Tính năng MoMo đã công bố | Ý nghĩa với FinShield |
| :--- | :--- |
| **Cảnh báo tài khoản nhận (Receiver Label):** hiện cảnh báo nếu tài khoản nhận có dấu hiệu rủi ro | Cảnh báo **mức tài khoản** MoMo đã có. FinShield khác ở mức **nội dung**: soi ảnh bill, đoạn chat, QR/link, ngữ cảnh cuộc gọi |
| **AI phân tích hành vi trên app**, cảnh báo khoảng **29.000 giao dịch bất thường/ngày**; **99,5%** người dùng dừng lại kiểm tra khi thấy cảnh báo | Nên đo cùng thước đo: **"tỉ lệ dừng lại sau cảnh báo"** (Stop Rate) trên `/ops` (đề xuất A3) |
| **Báo cáo & tra cứu lừa đảo ngay trên MoMo**, kể cả sự việc xảy ra ngoài app | FinShield đã có báo cáo ẩn danh + Mule Graph. Nên hiển thị **trí tuệ cộng đồng** mà vẫn giữ riêng tư (A1) |
| Chiến dịch **"Kiểm trước tin sau"** cùng cơ quan Chính phủ; triết lý *"thay vì ngăn kẻ xấu, hãy bảo vệ người tốt khỏi mắc sai lầm"* | Dùng đúng ngôn ngữ này trong pitch: FinShield là **"Kiểm trước" bằng bằng chứng**, có Phanh nhận thức và Người thân đồng duyệt |
| Nhận diện deepfake, chủ động kiểm soát liên kết & hạn mức | Để vào **lộ trình** (không làm trong 4 ngày) |

**Định vị đề xuất cho Slide:**
> *"MoMo đã cảnh báo **tài khoản** rủi ro. FinShield thêm lớp **bằng chứng nội dung**: soi bill, chat, QR, cuộc gọi. Thêm **mạng an toàn gia đình**, và **vòng lặp Agentic** để đội Fraud Ops biến một báo cáo thành luật bảo vệ hàng triệu người trong vài giây, luôn có con người phê duyệt."*

⚠️ **Không** dùng logo hay tên thương mại MoMo trong sản phẩm và **không** tuyên bố có tích hợp thật (thể lệ: không có API MoMo). Chỉ mô tả "khả năng tích hợp qua API v1".

## 3. Quy định Việt Nam liên quan (làm luận điểm tuân thủ)

- **Quyết định 2345/QĐ-NHNN** (từ 01/7/2024): xác thực sinh trắc học khi chuyển hơn 10 triệu/lần hoặc tổng hơn 20 triệu/ngày. Ngưỡng này nên xuất hiện trong luật mẫu (B3).
- **Thông tư 17/2024** và việc cảnh báo/chặn chuyển tới tài khoản nghi lừa đảo dựa trên dữ liệu của cơ quan chức năng (A05). Ngân hàng tăng xác thực ở các bước rủi ro cao.
- **Nghị định 340/2025/NĐ-CP** (từ 02/2026): phạt 100–150 triệu đồng cho hành vi mua/bán/cho thuê tài khoản thanh toán. Đây chính là loại **tài khoản mule** mà Mule Graph phát hiện.
- Công cụ cộng đồng: **nTrust** (Hiệp hội An ninh mạng quốc gia: tra số điện thoại, tài khoản, link, QR), **tinnhiemmang.vn** (tra website), **chongluadao.vn** (báo cáo cộng đồng). Cơ quan chức năng đang thí điểm hệ thống truy vết, thu hồi tiền lừa đảo.

## 4. Benchmark quốc tế — tính năng đáng học

| Sản phẩm | Tính năng | Bài học cho FinShield | Đã có? |
| :--- | :--- | :--- | :-: |
| **Revolut** (01/2026) | Phát hiện app đang mở **trong lúc có cuộc gọi**, kiểm tra người gọi có phải số Revolut không, hiện banner và nút báo cáo | Cuộc gọi đang diễn ra là tín hiệu mạnh nhất. Nên **hỏi trước tiên** và hiện banner nổi bật | Có toggle; cần đưa lên hàng đầu (A2) |
| **BioCatch** | "Active call" xuất hiện **trong hơn 1/4 ca lừa đảo** và **phổ biến gấp khoảng 30 lần** ở phiên lừa đảo so với phiên thật | Số liệu cho Slide: vì sao `isOnSuspiciousCall` +30 điểm | Có |
| **Starling Scam Intelligence** (10/2025, Gemini) | Khách **tải ảnh chụp tin rao/listing**, AI chỉ ra dấu hiệu lừa; tỉ lệ huỷ thanh toán tăng **300%**; ảnh không dùng để huấn luyện | Gần nhất với FinShield: cần **công khai cách xử lý dữ liệu ảnh** (Trust Center A4) và thêm preset **lừa đảo mua bán online** (B2) | Có Vision; thiếu preset mua bán + cam kết dữ liệu |
| **Google Scam Detection** (Pixel/Android) | Phát hiện lừa đảo trong cuộc gọi/tin nhắn **trên thiết bị**, không lưu audio; mặc định tắt với danh bạ | Kể câu chuyện quyền riêng tư: PII bị che trước khi gửi LLM, HMAC, RLS | Có kỹ thuật; thiếu trang giải thích |
| **CBA CallerCheck / NameCheck** | Xác minh người gọi bằng tin bảo mật trong app; kiểm tra tên/tài khoản nhận lần đầu (khoảng 4 triệu lượt/tháng) | **Mã đối chiếu 4 số** của Guardian chính là "CallerCheck gia đình". Cần gọi tên rõ trong UI và pitch | Có, chưa được nhấn mạnh |
| **CBA Truyu Scam Checker** (08/2025) | Tải ảnh tin nhắn nghi ngờ để phân tích | Khẳng định hướng đi "dán/tải bằng chứng" là chuẩn ngành | Có |
| **Singapore Money Lock + ScamShield** | Khoá một phần tiền không chuyển online được; Anti-Scam Centre phối hợp ngân hàng nhắn tin cảnh báo nạn nhân đang bị lừa | Ý tưởng **"Khoá an toàn 30 phút"** khi có CRITICAL + có cuộc gọi; vòng lặp Ops → người dùng | Một phần (luật realtime) |

**Quy trình & sự chuyên nghiệp đáng học:**
- Công bố số liệu kết quả (MoMo 99,5%, Starling +300%, CBA 4 triệu/tháng).
- Minh bạch xử lý dữ liệu (Starling, Google).
- Hợp tác với cơ quan chức năng (Singapore, MoMo "Kiểm trước tin sau").
- Kênh báo cáo rõ ràng.
- Opt-in cho tính năng AI nhạy cảm.

## 5. Xu hướng thiết kế (Awwwards — mục Security, 2025–2026)

- **Orchid Security** (rebrand): chuyển câu chuyện **từ "bảo vệ" sang "nhìn thấy được"**. Rất hợp với FinShield vì giá trị cốt lõi là *bằng chứng minh bạch*.
- **Deceptive Security** (CISPA): **scrollytelling**, kể chuyện về sự lừa dối bằng cuộn trang.
- **Prime Security**, **Symbiotic Security**, **GitHub Advanced Security** (Honorable Mention): hình ảnh hoá "phát hiện tại chỗ, gợi ý xử lý trong ngữ cảnh"; nền tối; dữ liệu là nhân vật chính; chuyển động có chủ đích.

**Ngôn ngữ thị giác đề xuất "Evidence Noir × ZEN Kaiz"** (giữ token `ADR-006`, không đổi design system):
1. **Bằng chứng là nhân vật chính:** heatmap ELA phủ ảnh, đường quét X-Ray, "sổ cái bằng chứng" có nguồn từng tầng.
2. **Chuyển động mang nghĩa:** trạng thái AN TOÀN thì nhịp chậm, đều; NGUY HIỂM thì nhịp gấp. Phanh 15 giây thở theo nhịp. Hai người cùng xác nhận là "hai chìa khoá" (two-key).
3. **Kể chuyện cho BGK:** một trang **/story** dạng scrollytelling 60–90 giây, làm nền cho video và Chung kết.
4. **Con người là trung tâm:** chế độ **"Dễ đọc"** cho người lớn tuổi (cỡ chữ và tương phản lớn), đúng chủ đề *Human Centered*.

## 6. Đề xuất nâng cấp — xếp theo tác động × khả thi

### Tier A — nên làm trước Feature Freeze (mỗi mục ≤ 1 ngày, không đổi `src/shared`)

| # | Nâng cấp | Tác động với BGK | Ai làm | File chính |
| :-: | :--- | :--- | :--- | :--- |
| **A1** | **Trí tuệ cộng đồng giữ riêng tư:** verdict hiện "Tài khoản nhận nằm trong cụm **N cảnh báo** của cộng đồng (định danh bằng HMAC, không lộ số tài khoản)", dữ liệu lấy từ `alerts` theo `recipientAccountHash` | Nối Receiver Label của MoMo với Mule Graph. Cho thấy hiệu ứng mạng lưới | Codex (backend signal `MULE_GRAPH`) + Antigravity (UI) | `consumer-agent.ts`, `VerdictHeroCard.tsx` |
| **A2** | **Thanh tiến trình chuỗi lừa đảo (Scam Kill-Chain):** 4 pha Mồi nhử → Cô lập → Hối thúc → Chiếm quyền, sáng lên theo tín hiệu tâm lý đã có; câu hỏi **"Bạn có đang nghe điện thoại?"** đưa lên đầu form | Giải thích AI bằng hình ảnh; dựa trên dữ liệu thật (BioCatch, Revolut) | Antigravity | `UniversalShieldBox.tsx`, `VerdictHeroCard.tsx` |
| **A3** | **Chỉ số Stop Rate:** ghi `audit_logs` khi người dùng chọn "Dừng lại" hoặc "Vẫn tiếp tục", hiện thẻ KPI trên `/ops` (đối chiếu 99,5% của MoMo) | Thước đo tác động kiểu ngân hàng; thuyết phục CTO | Codex (route + repo) + Antigravity (thẻ KPI) | `src/app/api/shield/*`, `ops/page.tsx` |
| **A4** | **Trust Center + AI Model Card + `/status` + `security.txt`:** model, dữ liệu, chỉ số holdout, giới hạn, giám sát con người, cách xử lý ảnh (không lưu, không huấn luyện), cam kết Nghị định 13 | Cực hợp với Head of AI & Data / Research Scientist; trả lời trước câu hỏi Q&A | Claude (nội dung) + Antigravity (trang) | `src/app/(developers)/trust/*`, `public/.well-known/security.txt` |
| **A5** | **Heatmap ELA X-Ray phía client:** canvas encode lại JPEG ở Q≈90 rồi tính sai khác, hiện heatmap nhiều ô kèm đường quét. Không đổi contract server | Khoảnh khắc thị giác đặc trưng, độc nhất | Antigravity | `ReceiptForensicsOverlay.tsx` |
| **A6** | **Chế độ "Dễ đọc"** (người cao tuổi/thị lực kém): toggle cỡ chữ và tương phản, lưu `localStorage` | Human Centered; MoMo chú trọng nhóm dễ tổn thương | Antigravity | `ThemeProvider.tsx` (shared; cần ADR-008 cho phép) |

### Tier B — nếu còn thời gian (có thể sau 01/12 chỉ ở mức copy/nội dung)

| # | Nâng cấp | Ghi chú |
| :-: | :--- | :--- |
| B1 | Trang **/story** scrollytelling 60–90 s (vấn đề → bằng chứng → gia đình → Ops → tác động) | Làm nền video và Chung kết; xong trước 02/12 |
| B2 | Preset **lừa đảo mua bán online** (ảnh tin rao giá rẻ bất thường, giống Starling) + ca eval mới | Cần ảnh tổng hợp + typology hiện có `INVESTMENT/URGENCY`, hoặc ánh xạ `PHISHING`; tránh đổi enum shared |
| B3 | **Luật mẫu theo quy định NHNN** (≥ 10 triệu + cuộc gọi lạ → Người thân đồng duyệt) trong `choices` của Policy Drafter + mục "SIMO-ready" trong `/developers` | Thể hiện tuân thủ và tích hợp; không cần migration |
| B4 | Hero **"Shield Pulse"** (SVG/Canvas): nhịp chuyển động phản ánh mức rủi ro | Không thêm thư viện nặng (tránh three.js) |
| B5 | **Khoá an toàn 30 phút** (giống Money Lock) mô phỏng khi CRITICAL + đang có cuộc gọi | Chỉ demo state; ghi rõ "mô phỏng" |

### Tier C — để vào lộ trình trên Slide (không code)
Phát hiện deepfake giọng/video; sinh trắc hành vi (cách gõ phím, thao tác); xác minh cuộc gọi ngân hàng (CallerCheck thật); chia sẻ tín hiệu liên ngân hàng/SIMO; mô hình on-device.

## 7. Kế hoạch & điều kiện

- **Cần quyết định của Team Lead:** chọn các mục Tier A/B để làm. Mở `ADR-008` (Phase 4c Upgrade Scope), cho phép sửa có kiểm soát `src/components/shared/ThemeProvider.tsx` (A6), **giữ nguyên `src/shared/*` và migrations**.
- **Phân công song song** (giống Phase 4b): Codex làm A1, A3 (backend), B3; Antigravity làm A2, A5, A6, giao diện A1/A3/A4, B1/B4; Claude làm nội dung A4, review chéo, merge, deploy và eval lại.
- **Mốc thời gian:**
  - 28/11: Tier A code.
  - 29/11: review, merge, deploy, eval live lại.
  - 30/11: Tier B (B1/B3).
  - 01/12: smoke `T-016` + Feature Freeze.
  - 02/12: Slide/Video/Guide.
- **Rủi ro:** thêm tính năng làm tăng diện lỗi trước Freeze → mỗi mục phải có test, review chéo; không deploy sau 01/12 trừ sửa lỗi P0.

## Nguồn

- MoMo cảnh báo nguy cơ lừa đảo trước khi chuyển tiền — [VnExpress](https://vnexpress.net/momo-canh-bao-nguy-co-lua-dao-truoc-khi-chuyen-tien-5105527.html)
- MoMo dùng AI quét 29.000 giao dịch bất thường mỗi ngày — [VnExpress](https://vnexpress.net/momo-dung-ai-quet-29-000-giao-dich-bat-thuong-moi-ngay-5078052.html), [SGGP](https://www.sggp.org.vn/ai-cua-momo-phat-hien-gan-29000-giao-dich-bat-thuong-moi-ngay-post865460.html)
- MoMo "Kiểm trước tin sau" — [Znews](https://znews.vn/momo-dong-hanh-cung-co-quan-chinh-phu-xay-dung-kiem-truoc-tin-sau-post1674537.html); triết lý "bảo vệ người tốt khỏi mắc sai lầm" — [Doanh nhân & Pháp luật](https://doanhnhan.baophapluat.vn/cach-lam-khac-biet-de-bao-ve-nguoi-dung-so-tu-momo-thay-vi-ngan-chan-ke-xau-hay-bao-ve-nguoi-tot-khoi-viec-mac-sai-lam.html); MoMo tại AI Awards 2026 — [Đại biểu Nhân dân](https://daibieunhandan.vn/cu-dup-cua-momo-tai-ai-awards-2026-kien-tao-trai-nghiem-tai-chinh-so-an-tam-an-toan-10443009.html); [CafeF](https://cafef.vn/lua-dao-ai-danh-vao-tam-ly-momo-chu-dong-bao-ve-bang-cong-nghe-188260811164239781.chn)
- Sinh trắc học & cảnh báo tài khoản nghi lừa đảo — [VTV](https://vtv.vn/kinh-te/tu-1-1-2025-khong-the-chuyen-khoan-neu-chua-xac-thuc-sinh-trac-hoc-2024122010224339.htm), [VietnamPlus](https://www.vietnamplus.vn/trien-khai-canh-bao-nghi-lua-dao-khi-chuyen-khoan-cam-su-dung-tai-khoan-bi-danh-post1040815.vnp), [CafeF](https://cafef.vn/se-chan-giao-dich-chuyen-khoan-den-tai-khoan-ngan-hang-nghi-ngo-lua-dao-gia-mao-18824072508541061.chn)
- nTrust — [App Store](https://apps.apple.com/vn/app/ntrust-ph%c3%b2ng-ch%e1%bb%91ng-l%e1%bb%aba-%c4%91%e1%ba%a3o/id6504554337); thí điểm truy vết thu hồi tiền lừa đảo — [LSVN](https://lsvn.vn/du-kien-thi-diem-he-thong-truy-vet-thu-hoi-tien-lua-dao-truc-tuyen-a182270.html)
- Revolut call identification — [Revolut](https://www.revolut.com/news/revolut_amps_up_fight_against_impersonation_scams_with_new_call_identification_feature/), [Irish Times](https://www.irishtimes.com/business/2026/01/13/revolut-adds-new-in-app-security-features-to-combat-scam-calls)
- BioCatch active call — [The Paypers](https://thepaypers.com/thought-leader-insights/when-authorised-payments-are-not-spotting-coercion-in-online-transactions--1250005), [BioCatch Scams360](https://www.biocatch.com/press-release/biocatch-delivers-scams360?hs_amp=true)
- Starling Scam Intelligence — [Starling press release](https://www.starlingbank.com/news/scam-intelligence-launch/), [American Banker](https://www.americanbanker.com/news/starling-rolls-out-new-ai-scam-advisor-tool)
- Google Scam Detection — [Google blog](https://blog.google/security/new-ai-powered-scam-detection-features/), [9to5Google](https://9to5google.com/2026/10/14/google-messages-enhanced-protection-mode/)
- CBA NameCheck/CallerCheck/Truyu — [CommBank](https://commbank.com.au/articles/newsroom/2023/02/namecheck-callercheck-scam-detection.html), [CommBank 2025](https://www.commbank.com.au/articles/newsroom/2025/08/commbank-customer-scam-losses-fall-truyu.html)
- Singapore Money Lock / Anti-Scam Centre — [MoneySense](https://www.moneysense.gov.sg/scams/moneylock/), [SPF 2026](https://www.police.gov.sg/media-hub/news/2026/03/20260304_anti-scam_centre_and_five_banks_collaborate_to_foil_over_300_ongoing_scams)
- Awwwards Security collection — [awwwards.com/websites/security](https://www.awwwards.com/websites/security/) (Orchid Security, Deceptive Security, Prime Security, Symbiotic Security, GitHub Advanced Security)
