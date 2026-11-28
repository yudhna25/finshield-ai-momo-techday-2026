# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Người dùng ví/ngân hàng tại Việt Nam**, kể cả người lớn tuổi, đúng khoảnh khắc sắp chuyển tiền. Thường đang bị ép qua điện thoại (giả danh tổng đài, công an, shipper), đang hoảng hoặc vội. Việc cần làm: dán tin nhắn/link, tải ảnh chat, bill chuyển khoản hoặc mã VietQR và biết có nên chuyển hay không.
- **Người thân** nhận link `/guardian/[token]`: đọc nhanh tình huống và bấm đồng ý hoặc chặn. Có thể là người lớn tuổi, đọc trên điện thoại.
- **Chuyên viên Fraud Ops** (`/ops`): điều tra cảnh báo với 3 AI agent, duyệt luật trước khi luật được áp dụng.
- **Lập trình viên đối tác** (`/developers`): gọi `POST /api/v1/shield/check` để nhúng lá chắn vào ví hoặc ngân hàng của họ.
- **Người đánh giá:** 11 lãnh đạo kỹ thuật/AI/Data của MoMo theo trang web ngày `28/11` (Thể lệ ghi 7) (MoMo Tech Contest 2026), chấm theo Sáng tạo · Chất lượng & hoàn thiện · Tiềm năng tác động. Họ xem tour 3 phút gồm 4 bước: kiểm tra trên `/` → nhờ người thân hoặc phanh 15 giây → `/ops` điều tra và duyệt luật → `/developers` gọi API v1.

## Product Purpose

FinShield AI kiểm tra nội dung **trước khi tiền rời ví**: tin nhắn, đường link, ảnh chụp chat, bill chuyển khoản, mã VietQR. Hệ thống trả về mức rủi ro kèm bằng chứng từng tầng, rồi đưa con người vào đúng lúc: phanh nhận thức 15 giây khi bấm "Tiếp tục chuyển", người thân đồng duyệt, khoá chuyển tiền 30 phút (mô phỏng) khi rủi ro nghiêm trọng và đang nghe máy lạ. Thành công nghĩa là người dùng dừng lại trước giao dịch lừa đảo mà không bị làm phiền ở giao dịch sạch.

## Positioning

- **Bằng chứng là nhân vật chính:** không chỉ báo một điểm số hộp đen mà chỉ ra *vì sao* — heatmap ELA trên vùng số tiền bị sửa, chuỗi Kill-Chain 4 pha, bằng chứng của từng tầng (bộ lọc xác định 0 đồng → kho mối đe doạ → Vision AI giải thích).
- **Con người là trung tâm:** phanh nhận thức, người thân đồng duyệt, chế độ Dễ đọc.
- **Vòng lặp khép kín có người duyệt:** cảnh báo từ người dùng đi vào `/ops`, AI đề xuất luật, chuyên viên duyệt, luật áp dụng ngay cho cả ứng dụng lẫn API đối tác mà không cần deploy lại.

## Operating Context

- Người dùng thường đang cầm điện thoại, có khi đang nghe cuộc gọi; màn hình nhỏ, ánh sáng bất kỳ.
- BGK xem trên laptop hoặc màn chiếu khi demo, đồng thời Slide/Video chụp lại giao diện.
- Ảnh tải lên chỉ dùng cho lượt phân tích đó (soi EXIF/ELA/QR tại server và gửi tới mô hình AI); FinShield không lưu ảnh. Heatmap ELA hiển thị phía client; che PII trước khi gửi tín hiệu ẩn danh. Không hứa "ảnh không rời máy".

## Capabilities and Constraints

- Next.js 15 App Router, React 19, Tailwind v4, deploy Vercel Hobby (`sin1`), Supabase, DeepSeek (`deepseek-flash`, có Vision).
- Bề mặt: `/` (kiểm tra), màn kết quả, `/story` (câu chuyện 5 chương), `/guardian/[token]`, `/ops` (sau passcode, cookie HttpOnly), `/developers`, `/trust`, `/status`.
- Giao diện hoàn toàn tiếng Việt.
- Hành vi bất biến: phanh 15 giây chỉ bật khi bấm "Tiếp tục chuyển" và không che bằng chứng; khoá 30 phút chỉ khi CRITICAL **và** đang nghe máy lạ, luôn ghi "Mô phỏng"; SIMO-ready ghi rõ "định dạng đề xuất, chưa tích hợp".

## Brand Commitments

- Tên sản phẩm: **FinShield AI**. Đội: HooCsGang.
- **Không dùng thương hiệu MoMo** và không tuyên bố đã tích hợp thật với MoMo, ngân hàng hay SIMO.
- Mọi phần mô phỏng phải được ghi "Mô phỏng"; ảnh mẫu trong `public/samples/` là hư cấu và mang nhãn Demo.

## Evidence on Hand

- **Live holdout (số chính thức):** CRITICAL 6/6 · FPR 0/17 · HIGH 15/20 (75%) · prompt injection 4/4 · Ops drafts 6/6 · khoảng 11 VND/ca.
- Số liệu ngành có nguồn (NCA 2024, BioCatch) dùng trong `/story`.
- Ảnh mẫu hư cấu: `public/samples/` (bill giả, QR, chat).
- Không có khách hàng, đối tác hay lời chứng thực thật — không được bịa.

## Product Principles

1. Cho thấy vì sao, không chỉ nói kết quả.
2. Can thiệp đúng lúc định chuyển tiền, không làm phiền giao dịch sạch.
3. Đưa người thân và chuyên viên vào vòng quyết định; AI đề xuất, con người duyệt.
4. Trung thực tuyệt đối về số liệu và phần mô phỏng.

## Accessibility & Inclusion

- Người lớn tuổi là người dùng thật: chế độ **Dễ đọc** (`.fs-easy-read`), vùng bấm lớn, tương phản cao; `/guardian/*` luôn nền sáng tương phản cao.
- Tôn trọng `prefers-reduced-motion`.
- Giữ nhãn ARIA, focus trap của dialog.
