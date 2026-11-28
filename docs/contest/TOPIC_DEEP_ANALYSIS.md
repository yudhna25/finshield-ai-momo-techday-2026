# Phân tích Chuyên sâu Đề bài & Chiến lược Chọn Hướng Giải pháp — MoMo Tech Contest 2026

> **Tài liệu này là nền tảng chiến lược cho Phase 1**, được tổng hợp trực tiếp từ `exam.json`, `content.vi.json`, `the-le-cuoc-thi.pdf` và hồ sơ Ban Giám khảo + Lãnh đạo MoMo.

---

## 1. Giải phẫu Đề bài: Không chỉ là "làm một con chatbot"

Đọc kỹ nguyên văn đề bài trong `exam.json`:
> **"Imagine the Future Workspace (Human Centered. AI Powered)**: Hãy tưởng tượng AI sẽ **thay đổi cách đội ngũ fintech làm việc**, và **qua đó thay đổi cách con người mua sắm, thanh toán, quản lý tài chính và tự bảo vệ mình trên không gian số**, rồi biến ý tưởng đó thành **sản phẩm dùng được ngay hôm nay**."

Có **hai vế nhân–quả** rất sâu sắc trong câu đề bài mà phần lớn thí sinh đọc lướt sẽ bỏ qua:
1. **Vế 1 — "AI thay đổi cách đội ngũ fintech làm việc" (Future Workspace / AI-Native Operations):**  
   Không gian làm việc tương lai không chỉ là trợ lý văn phòng chung chung, mà là cách **đội ngũ vận hành, bảo mật, chống gian lận, chăm sóc khách hàng, kỹ sư phần mềm/fintech** cộng tác cùng các AI Agent (con người giữ vai trò điều hướng, phê duyệt, đặt chính sách — *"Human Centered"* — còn AI tự động hóa phân tích, đối soát, kiểm chứng, thực thi).
2. **Vế 2 — "Và qua đó thay đổi cách con người mua sắm, thanh toán, quản lý tài chính và tự bảo vệ mình trên không gian số":**  
   Tác động cuối cùng phải chạm tới **người dùng thực ngoài đời** (cá nhân, hộ kinh doanh/tiểu thương, khách hàng fintech, hoặc người dùng cuối được bảo vệ bởi hệ thống/trợ lý đó).
3. **Vế 3 — "Thành sản phẩm dùng được ngay hôm nay":**  
   Không chấp nhận slide ý tưởng suông, không chấp nhận mockup Figma hay demo chạy trên `localhost`. BGK sẽ tự bấm link, tự thao tác và đánh giá độ hoàn thiện ngay tại thời điểm nộp (`03/12/2026`).

---

## 2. Giải mã Hội đồng Giám khảo & "Tín hiệu Chiến thắng"

Ban Giám khảo gồm **7 lãnh đạo kỹ thuật/AI/Data cấp cao nhất của MoMo** *(cập nhật `28/11`: trang web liệt kê 11 người, thêm Manager - Software Engineering, Head of Data Science, Manager - Data Engineering, AI Research Engineer — xem `OFFICIAL_BRIEF.md` §6)*, đứng đầu là CTO **Thái Trí Hùng** và Head of AI & Data **Hồng Trung Dũng**, cùng 5 Manager/Lead về Research Scientist, Software Engineering, AI Engineering và ITC Hanoi.

Kết hợp các phát ngôn chính thức trên `techday.momo.vn` của CEO **Nguyễn Mạnh Tường**, CTO **Thái Trí Hùng**, Head of AI & Data **Tăng Thị Hà Yên**, và Sr. Lead AI **Lê Ngọc Thạch**:
- *"Hiểu con người để đặt đúng bài toán: việc hiểu người dùng một cách sâu sắc để xác định đúng vấn đề cần giải quyết."* — CEO Nguyễn Mạnh Tường
- *"Dẫn dắt AI, đừng để AI dẫn dắt mình."* — CTO Thái Trí Hùng
- *"Khi ai cũng có AI, lợi thế không còn nằm ở công cụ. Nó thuộc về người đủ nhanh để đi trước và đủ tỉnh để không đi lạc."* — Trần Nhơn Nghĩa (Sr. Manager - Data)
- *"Đừng tin AI. Hãy tin bản thân."* — Tiền Uy Doãn

### 5 "Winning Signals" (Những gì Giám khảo kỹ thuật MoMo thực sự tìm kiếm)
1. **Bài toán thật của người Việt, chạm đúng điểm đau fintech:** Không phải bài toán chung chung kiểu Silicon Valley dịch sang tiếng Việt. Phải hiểu bối cảnh Việt Nam: chuyển khoản nhanh 24/7, QR giả, bill chuyển khoản giả, lừa đảo giả danh công an/ngân hàng/shipper, hộ kinh doanh bán qua Zalo/TikTok/Facebook thiếu công cụ đối soát, hoặc kỹ sư fintech vật lộn với lỗ hổng thanh toán.
2. **AI là LÕI thực sự — Không phải "GPT Wrapper":**  
   Chỉ gọi 1 API prompt -> trả text sẽ bị đánh giá rất thấp bởi Head of AI & Research Scientist. "AI lõi" thể hiện qua ít nhất 2–3 lớp kỹ thuật thực chất:
   - *Multi-step Agentic Workflow / Tool Use có kiểm soát* (ví dụ: thu thập bằng chứng -> suy luận đa bước -> gọi công cụ xác minh -> xuất phán quyết kèm độ tin cậy).
   - *Hybrid Intelligence (AI + Deterministic Guardrails / Policy Engine / Rules / Graph):* Đúng tinh thần **"Dẫn dắt AI, đừng để AI dẫn dắt mình"** — AI đề xuất/phân tích, còn **Policy Engine / Hard Rules / Human-in-the-Loop** chặn sai sót và ảo giác (hallucination), nhất là khi đụng tới **tiền và bảo mật**.
   - *Multimodal thực dụng:* Kết hợp văn bản + ảnh chụp (bill, QR, đoạn chat, hóa đơn) + tín hiệu giao dịch/URL/log.
3. **Đo lường được (Evaluations & Explainability):**  
   Có **tập test / benchmark định lượng** (độ chính xác phát hiện lừa đảo, tỷ lệ false positive, độ trễ phản hồi, chi phí mỗi lượt xử lý) và hiển thị **luồng suy luận / bằng chứng (Audit Trace)** để người dùng hiểu *tại sao AI cảnh báo hoặc hành động như vậy*.
4. **Trải nghiệm "3-Minute Zero-Friction Live Demo":**  
   Mỗi giám khảo vòng sơ loại chấm rất nhiều bài. Nếu mở link mà bắt đăng ký tài khoản, verify OTP, hoặc giao diện trống trơn phải tự gõ dữ liệu từ đầu -> mất điểm ngay. Sản phẩm thắng cuộc phải có **1-Click Demo Personas / Kịch bản mẫu sống động** + cho phép BGK **tự nhập dữ liệu bất kỳ của chính họ** để test độ thật của AI.
5. **Tư duy vận hành thực tế ở quy mô lớn (Scale & Unit Economics):**  
   "Tiềm năng tác động" là 1 trong 3 tiêu chí (Điều 18; trọng số không được công bố). Giám khảo MoMo phục vụ hàng chục triệu người dùng nên họ cực kỳ để ý: chi phí inference có hợp lý không (tầng fast filter giá rẻ trước khi gọi LLM nặng?), độ trễ có chịu nổi real-time không, quyền riêng tư dữ liệu (PII masking) có được xử lý nghiêm túc không?

### 5 "Bẫy loại nhanh" cần tuyệt đối tránh
1. **Bẫy "All-in-one Siêu ứng dụng":** Ôm đồm cả 5 loại Trợ lý + An ninh mạng + Chống lừa đảo trong 8 ngày -> mọi tính năng đều hời hợt, lỗi vặt, UX rối rắm.
2. **Bẫy "Hardcode kịch bản giả":** Nếu BGK nhập một input lạ ngoài kịch bản mẫu mà AI trả kết quả sai bét hoặc đứng hình -> mất toàn bộ niềm tin.
3. **Bẫy "Chạy local / Cold start / Hết quota":** App không deploy public, hoặc deploy trên free tier sleep mất 45s hoặc hết token API giữa tuần chấm `04/12 – 11/12` -> loại oan uổng.
4. **Bẫy "Slide sơ sài ở Vòng Sơ loại":** Quên rằng Slide nộp ngày `03/12` **bị khóa cứng dùng luôn cho Chung kết `11/12`**.
5. **Bẫy "Thiếu khai báo README":** Quên khai báo nguồn dữ liệu mô phỏng, tài sản có sẵn hoặc công cụ AI -> vi phạm Điều 12 & 28.

---

## 3. Phân tích 3 Chủ đề & Chiến lược Giao thoa (Cross-Track)

| Chủ đề | Mức độ cạnh tranh dự kiến | Cơ hội tạo khác biệt đột phá | Rủi ro thường gặp |
| :--- | :--- | :--- | :--- |
| **1. Trợ lý AI** *(Mua sắm, Cá nhân, Thanh toán, Bán hàng, Tài chính)* | **Rất đông** (dễ trùng ý tưởng chatbot tài chính cá nhân / hỏi đáp chi tiêu) | Chuyển từ **"chatbot hỏi đáp thụ động"** sang **"Actionable Agent có Lan can Bảo vệ (Policy-Guarded Agent)"**: tự động làm thay quy trình nhiều bước nhưng có hạn mức, xác nhận minh bạch, kết nối bối cảnh thanh toán/mua sắm/bán hàng thực tế tại VN. | Dễ biến thành ChatGPT bọc giao diện quản lý chi tiêu nhàm chán; thiếu hành động thực tế. |
| **2. An ninh mạng** | **Trung bình – Thấp** (rào cản kỹ thuật cao hơn, ít đội sinh viên làm sâu) | Rất hợp vế *"thay đổi cách đội ngũ fintech làm việc"*. Các công cụ AI DevSecOps cho payment API, hoặc Agentic SOC / Fraud Ops tự động điều tra bất thường, phát hiện lỗ hổng logic thanh toán (race condition, IDOR, webhook replay) kèm sandbox kiểm chứng. | Quá hàn lâm/khó hình dung tác động với người dùng cuối nếu UI toàn log khô khan; khó demo trực quan trong 3 phút. |
| **3. Chống lừa đảo** | **Trung bình – Cao** (nhiều đội làm check link/tin nhắn đơn thuần) | Vượt xa "paste text -> AI bảo lừa đảo": tấn công vào **đa phương thức & thời điểm vàng trước khi mất tiền** — kiểm tra ảnh chụp bill giả, bóc tách mã QR/URL lừa đảo, nhận diện kịch bản thao túng tâm lý qua nhiều lượt hội thoại (pig butchering, giả danh cơ quan chức năng), cơ chế "Cooling-off + Người thân đồng kiểm duyệt" bảo vệ nhóm yếu thế (người lớn tuổi, sinh viên). | Chỉ làm 1 ô input dán text gọi LLM hỏi "đây có phải scam không" -> quá mỏng, không có chiều sâu AI hay dữ liệu. |

**Chiến lược tối ưu từ đề bài:** Đề cho phép **"Một sản phẩm có thể thuộc nhiều chủ đề"**. Không nên ôm cả 3 một cách rời rạc, mà nên chọn **Giao điểm 2 chủ đề có lực cộng hưởng tự nhiên** (ví dụ: *Chống lừa đảo × Trợ lý Thanh toán/Tài chính*, hoặc *An ninh mạng × Chống lừa đảo × Future Workspace*).

---

## 4. Ràng buộc Thực thi trong 8 Ngày (`25/11 -> 03/12/2026`)

- **Thời gian thực chiến:** Chỉ có ~8 ngày đến hạn chót nộp bài (`23:59:59 03/12`), trong đó **ngày 02–03/12** buộc phải dành cho Eval, Video 3 phút, Slide Chung kết 10 trang, Guide 1 trang A4 và đóng gói `.zip`.
- **Do đó thời gian build code thực tế chỉ còn `6 ngày` (`26/11 -> 01/12`).**
- **Nguyên tắc thiết kế bắt buộc:**
  1. **Scope sắc bén (1 lõi cực sâu + 1 luồng demo hoàn hảo > 5 tính năng nửa vời).**
  2. **Kiến trúc "Hybrid Fast-then-Deep":** Tầng rule/heuristic/vector/vision nhẹ chạy trong `< 300ms` kết hợp LLM suy luận chuyên sâu có streaming UI để BGK thấy AI "suy nghĩ và gọi công cụ" trực tiếp, không phải nhìn màn hình xoay vòng 15 giây.
  3. **Zero-Friction Demo Mode + Live Custom Input:** Có sẵn 3–4 kịch bản mẫu sát thực tế Việt Nam để bấm 1 click là chạy ngay, ĐỒNG THỜI cho phép BGK upload ảnh/nhập text/chạy kịch bản tự do để chứng minh AI chạy thật 100%.
  4. **Resilient Deployment:** Có cache/fallback nếu LLM API chậm hoặc rate-limit để đảm bảo uptime tới `11/12/2026`.

---

## 5. Đề xuất 5 Hướng Giải pháp Ứng viên (A – E) để Thảo luận & Chọn lọc

Dưới đây là 5 hướng sản phẩm mạnh nhất khớp trực tiếp với đề bài, bối cảnh Việt Nam, và khẩu vị của 7 giám khảo MoMo:

---

### Hướng A: **MoMo-Style "Lá Chắn Giao Dịch & Trợ lý An toàn Tài chính Thời gian thực"** *(Tạm gọi: **Khiên Số / FinShield Copilot**)*
- **Thuộc chủ đề:** **Chống lừa đảo** × **Trợ lý AI (Thanh toán & Tài chính)**
- **Người dùng mục tiêu:** Cá nhân dùng ví/ngân hàng số (đặc biệt sinh viên, người trẻ mua sắm online, người lớn tuổi) + Đội Risk Ops fintech.
- **Vấn đề giải quyết:** Ở Việt Nam, nạn nhân mất tiền chỉ trong 30 giây vì bị thao túng tâm lý (giả danh công an, shipper, việc nhẹ lương cao, đầu tư), chuyển vào TK/QR lừa đảo, hoặc bị lừa bằng ảnh chụp bill chuyển khoản giả.
- **Cốt lõi AI & Tính năng sát thủ:**
  1. **Pre-Transfer Multi-Modal Scam Shield:** Trước khi bấm xác nhận chuyển tiền hoặc mua hàng, AI phân tích đồng thời: *ảnh chụp đoạn chat/màn hình cuộc gọi + URL/QR thanh toán + nội dung/người nhận* -> phát hiện **giai đoạn thao túng tâm lý** (tạo khẩn cấp, cô lập nạn nhân, hứa hoàn tiền) và chỉ ra bằng chứng cụ thể.
  2. **Fake Receipt / Bill Forensics:** Kiểm tra ảnh chụp biên lai chuyển khoản/ví điện tử (phát hiện dấu hiệu chỉnh sửa, sai lệch font/layout/metadata, mã giao dịch bất thường).
  3. **Human-Centered "Cognitive Cooling-Off & Guardian Co-Sign":** Khi điểm rủi ro cao, thay vì chặn cứng gây ức chế hoặc chỉ hiện popup chữ nhỏ, Trợ lý bật chế độ làm dịu tâm lý 15–30s, đặt 2 câu hỏi kiểm chứng ngắn và tùy chọn gửi **1-tap Co-Sign** tới "Người thân tin cậy" (Family Guardian) để cùng xác nhận trước khi tiền rời ví.
  4. **Workspace View cho Đội Risk-Ops Fintech:** Bảng điều phối chiến dịch lừa đảo theo thời gian thực (gom cụm các kịch bản scam mới nổi từ báo cáo cộng đồng thành rule bảo vệ tức thì).
- **Vì sao hợp BGK MoMo:** Chạm đúng nỗi đau số 1 của ví điện tử & ngân hàng tại Việt Nam; cực kỳ *"Human Centered"*; demo đa phương thức (upload ảnh chat/bill giả/QR) tạo hiệu ứng "wow" ngay lập tức trong video 3 phút.

---

### Hướng B: **Agentic Fintech Fraud & SecOps Investigation Workspace** *(Tạm gọi: **Fintech Aegis Workspace**)*
- **Thuộc chủ đề:** **An ninh mạng** × **Chống lừa đảo** × **Trợ lý AI (Vận hành Fintech)**
- **Người dùng mục tiêu:** Đội ngũ An ninh mạng, Risk & Fraud Operations tại các công ty fintech / ngân hàng số (và gián tiếp bảo vệ hàng triệu người dùng cuối).
- **Vấn đề giải quyết:** Đội ngũ Fraud/SecOps fintech mỗi ngày ngập trong hàng nghìn cảnh báo rời rạc (giao dịch bất thường, tài khoản mule, phishing domain giả thương hiệu, bất thường API). Điều tra thủ công mất 30–60 phút/case, khiến kẻ gian tẩu tán dòng tiền trước khi kịp khóa.
- **Cốt lõi AI & Tính năng sát thủ:**
  1. **Multi-Agent Investigation Pipeline:** Khi một cảnh báo nổ ra, 3 agent phối hợp song song: *Transaction/Graph Pattern Agent* (truy vết vòng tiền/tài khoản liên quan), *Phishing & Threat Intel Agent* (kiểm tra domain/QR/tin nhắn mạo danh), và *Policy/Compliance Agent*.
  2. **Deterministic Policy Gatekeeper (Cảm hứng Cedar / AgentCore Policy):** AI **không được tự ý** khóa tài khoản khách hàng oan (tránh false positive làm gián đoạn thanh toán thật); mọi hành động containment (đóng băng giao dịch, hạ hạn mức, gửi cảnh báo user) đều qua **Policy Engine xác định** + **Human-in-the-Loop 1-Click Approval** kèm bằng chứng trực quan.
  3. **Interactive Attack & Fraud Simulator:** Cho phép BGK tự kích hoạt các kịch bản tấn công/gian lận giả lập (Account Takeover, Money Mule Ring, Brand Phishing Surge, API Credential Stuffing) và xem đội ngũ AI Agents + chuyên viên xử lý từ A->Z trong 20 giây.
- **Vì sao hợp BGK MoMo:** Bám sát chữ **"Future Workspace"** cho đội ngũ fintech lẫn **AWS AgentCore** (nếu dùng) hoặc kiến trúc Multi-Agent + Cedar Policy; rất "ngầu" về kỹ thuật đối với CTO, Head of AI & ITC Lead. *Điểm cần lưu ý:* Phải làm UX cực kỳ trực quan để không bị "khô" với góc nhìn người dùng cuối.

---

### Hướng C: **Trợ lý Mua sắm & Thanh toán Tự chủ có Lan can Bảo vệ** *(Tạm gọi: **TrustCart / SafePay Agent**)*
- **Thuộc chủ đề:** **Trợ lý AI (Mua sắm + Thanh toán + Tài chính)** × **Chống lừa đảo**
- **Người dùng mục tiêu:** Người tiêu dùng mua sắm & thanh toán trực tuyến hằng ngày.
- **Vấn đề giải quyết:** Người dùng mất hàng giờ so sánh giá, đọc review ảo/seeding, lo sợ link shop giả/lừa đảo chuyển cọc, hoặc tiêu quá ngân sách khi mua sắm online và trả các hóa đơn định kỳ.
- **Cốt lõi AI & Tính năng sát thủ:**
  1. **Autonomous Shopping & Review-Truth Agent:** Tìm & so sánh sản phẩm, lọc review giả/seeding bằng AI, tóm tắt ưu/nhược điểm thật từ dữ liệu mô phỏng sàn TMĐT/shop.
  2. **Merchant & Link Trust Verification:** Tự động kiểm tra độ uy tín người bán, phát hiện dấu hiệu shop giả mạo / dụ chuyển khoản ngoài sàn trước khi thanh toán.
  3. **Policy-Guarded Payment Execution (Human-Centered Budget Rails):** Người dùng cài đặt quy tắc tài chính cá nhân (vd: *"Không vượt 2 triệu/tuần cho mua sắm, luôn hỏi lại nếu shop mới < 3 tháng tuổi"*). Agent tự lên giỏ hàng tối ưu mã giảm giá/ngân sách, dừng lại xin **xác nhận sinh trắc/PIN mô phỏng** tại điểm thanh toán và ghi nhận ngay vào sổ chi tiêu.
- **Vì sao hợp BGK MoMo:** Bám sát trực diện 3 nhánh trong đề (*mua sắm, thanh toán, quản lý tài chính* + *tự bảo vệ*), rất gần với hệ sinh thái siêu ứng dụng MoMo (Thanh toán + Tài chính cá nhân + Mini Apps). *Điểm cần lưu ý:* Dễ đụng hàng với các đội làm trợ lý mua sắm nếu không làm thật sắc phần **Policy-Guarded Checkout & Anti-Scam Merchant Audit**.

---

### Hướng D: **Trợ lý Vận hành & Chống Bill Giả cho Tiểu thương / Hộ kinh doanh Việt** *(Tạm gọi: **Sổ An Tâm / MerchantGuard AI**)*
- **Thuộc chủ đề:** **Trợ lý AI (Bán hàng + Tài chính)** × **Chống lừa đảo**
- **Người dùng mục tiêu:** Hàng triệu tiểu thương, shop online, chủ quán ăn/cửa hàng vừa và nhỏ tại Việt Nam (nhóm người dùng cốt lõi của MoMo Merchant / QR).
- **Vấn đề giải quyết:** Tiểu thương bán qua chat/tại quầy liên tục bị khách đưa **ảnh bill chuyển khoản giả** lúc đông khách, bị bùng hàng COD từ tài khoản ảo, và tốn 1–2 tiếng mỗi đêm đối soát đơn hàng – doanh thu – công nợ.
- **Cốt lõi AI & Tính năng sát thủ:**
  1. **Instant Fake-Transfer Receipt & Audio/Image Verification:** Chụp ảnh biên lai khách đưa (hoặc tải ảnh chat chốt đơn) -> AI soi pixel/bố cục/thông tin giao dịch so với đối soát giả lập -> cảnh báo ngay trong 2 giây nếu có dấu hiệu chỉnh sửa hoặc chưa khớp biến động số dư.
  2. **AI Sales & Cashflow Workspace:** Tự động bóc tách đơn hàng từ tin nhắn chat tiếng Việt lộn xộn ("lấy 2 ly trà đào ít ngọt giao 12 Nguyễn Huệ nha shop"), kiểm tra lịch sử rủi ro bom hàng, tính lãi/lỗ trong ngày và nhắc tái nhập hàng bằng ngôn ngữ tự nhiên.
- **Vì sao hợp BGK MoMo:** Tính thực tiễn và "Tiềm năng tác động" tại Việt Nam cực cao; gắn trực tiếp với hệ sinh thái hộ kinh doanh/QR thanh toán. *Điểm cần lưu ý:* Cần làm bài toán Fake Bill Detection có thuật toán/forensics thực sự (chứ không chỉ hỏi LLM thuần túy vì LLM hay đoán mò lỗi chỉnh sửa ảnh).

---

### Hướng E: **Fintech AI AppSec & Payment-Flow Threat-Modeling Copilot** *(Tạm gọi: **PaySec AI / CodeGuard Fintech**)*
- **Thuộc chủ đề:** **An ninh mạng** × **Trợ lý AI (Fintech Engineering Workspace)**
- **Người dùng mục tiêu:** Đội ngũ kỹ sư phần mềm, AppSec, Tech Lead xây dựng hệ thống thanh toán, ví điện tử và AI Agent tài chính.
- **Vấn đề giải quyết:** Khi lập trình viên fintech dùng AI viết code ngày càng nhanh, lỗ hổng logic nghiệp vụ thanh toán (race condition rút/chuyển tiền 2 lần, IDOR xem giao dịch người khác, webhook replay, lộ PII trong prompt/log AI) tăng vọt mà SAST truyền thống bỏ sót.
- **Cốt lõi AI & Tính năng sát thủ:**
  1. **Fintech Logic & Threat-Model Analyzer:** Phân tích code/API spec/PR chuyên biệt cho luồng thanh toán & ví (vượt xa linter thông thường).
  2. **Sandboxed PoC Verifier & Auto-Remediation:** Tự động sinh test/PoC chạy trong sandbox cô lập để **chứng minh lỗ hổng khai thác được thật** (vd: bắn concurrent requests chứng minh lỗi race condition trừ tiền âm) rồi đề xuất bản vá kèm unit test chống hồi quy.
- **Vì sao hợp BGK MoMo:** Đánh trúng tim đen các kỹ sư/manager MoMo (Sr. Manager SWE, Head of ITC); độ sâu kỹ thuật rất cao và ít đội sinh viên đụng tới. *Điểm cần lưu ý:* Kén người xem nếu video/slide quá nặng code, cần liên kết rõ "bảo vệ ví người dùng cuối như thế nào".

---

## 6. Ma trận So sánh & Chấm điểm Sơ bộ (Thang 10)

> Tiêu chí bám sát **Điều 18 Thể lệ** (*Sáng tạo*, *Chất lượng & Hoàn thiện*, *Tiềm năng tác động*) + tính khả thi **6 ngày build thực tế**.

| Tiêu chí | Hướng A *(Lá chắn Giao dịch & An toàn Tài chính)* | Hướng B *(Agentic Fraud & SecOps Workspace)* | Hướng C *(Policy-Guarded Shopping & Pay Agent)* | Hướng D *(Trợ lý Tiểu thương & Chống Bill Giả)* | Hướng E *(Fintech AppSec Copilot)* |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. Sáng tạo & Khác biệt** | **9.0** | **9.0** | 8.0 | 8.5 | **9.5** |
| **2. Chiều sâu AI Lõi (Không Wrapper)** | **9.0** | **9.5** | 8.5 | 8.0 | **9.0** |
| **3. Sức thuyết phục Demo 3 phút** | **9.5** | **9.0** | 8.5 | **9.0** | 8.0 |
| **4. Tính "Human Centered" & Tác động tại VN** | **9.5** | 8.5 | **9.0** | **9.5** | 7.5 |
| **5. Khớp hệ sinh thái & BGK MoMo** | **9.5** | **9.5** | **9.0** | **9.0** | 8.5 |
| **6. Khả thi hoàn thiện xuất sắc trong 6 ngày** | **9.0** | 8.0 | 8.0 | **9.0** | 7.5 |
| **Tổng điểm tham khảo (/60)** | **55.5** | **53.5** | **51.0** | **53.0** | **50.0** |

### Nhận định & Khuyến nghị của Acting Orchestrator
- **Top 2 ứng viên mạnh nhất để cân nhắc đi sâu ngay ở Phase 1:**
  1. **Hướng A (hoặc A + phần Risk-Ops Workspace của B):** Tạo thành **"Hệ sinh thái An toàn Số 2 chiều"**: phía *Người dùng cuối* có **Lá chắn Giao dịch Đa phương thức + Cooling-off + Người thân đồng kiểm duyệt**, phía *Đội ngũ Fintech Workspace* có **Agentic Fraud Ops Dashboard** tự động điều tra & cập nhật lá chắn thời gian thực. Sự kết hợp này **đánh trúng cả 2 vế của đề bài** (*thay đổi cách đội ngũ fintech làm việc* VÀ *thay đổi cách con người thanh toán & tự bảo vệ mình*) và chạm đủ cả **3 chủ đề** (hoặc 2 chủ đề cốt lõi *Chống lừa đảo + Trợ lý AI* kèm lớp *An ninh mạng*).
  2. **Hướng B (thuần Future Workspace An ninh mạng + Chống lừa đảo)** hoặc **Hướng D (Tiểu thương + Chống bill giả)** nếu đội muốn đánh vào phân khúc ít đụng hàng hoặc thiên về kỹ thuật hệ thống / SME.

---

## 7. Kế hoạch Triển khai Nghiên cứu Giai đoạn 1 (Ngay sau khi User chọn hướng)

Ngay khi bạn (Human Team) chọn **1–2 hướng ưu tiên**, **Antigravity (Acting Orchestrator)** sẽ điều phối ngay:
- **Gemini 4 Hydrogen (`Researcher`):**
  - Thu thập số liệu thực tế & hành vi lừa đảo/thanh toán tại Việt Nam (cho Slide & thiết kế kịch bản).
  - Khảo sát bộ dữ liệu công khai hợp pháp + đề xuất schema dữ liệu mô phỏng (tuân thủ Điều 12.4).
  - Đánh giá chi tiết các giải pháp/đối thủ hiện có để làm rõ điểm đột phá cho tiêu chí *Sáng tạo*.
- **Codex (`Lead Engineer`):**
  - Thiết kế kiến trúc AI Core đa tầng (Rule/Forensics/Graph + LLM Agent + Deterministic Policy Guardrail), chọn model & ước lượng chi phí/latency.
  - Đề xuất bộ Eval Benchmark định lượng (Precision/Recall/False-Positive/Latency) và phương án deploy HTTPS ổn định đến `11/12/2026`.
- **Antigravity (`Acting Orchestrator + Lead Developer`):**
  - Tổng hợp thành `ADR-001` & `ADR-002`, khóa phạm vi MVP sắc bén cho 6 ngày build, và khởi tạo vertical slice đầu tiên trong `src/`.
