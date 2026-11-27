---
version: 1
slug: "src-app-consumer-page-tsx"
primary_target: "src/app/(consumer)/page.tsx"
related_targets: ["src/app/(consumer)/story/page.tsx","src/app/(consumer)/guardian/[token]/page.tsx","src/app/(ops)/ops/page.tsx","src/app/(developers)/developers/page.tsx","src/app/(developers)/trust/page.tsx","src/app/(developers)/status/page.tsx"]
---

## Scope

Toàn bộ lớp trình bày FinShield AI (T-042, ADR-009): `/` + màn kết quả (Persuade/Operate lai — BGK xem lâu nhất), Navbar, `/story` (Read), `/guardian/[token]` (Operate, luôn nền sáng), `/ops` (Operate), `/developers` `/trust` `/status` (Read/Operate). Code-led (không có công cụ tạo ảnh); mockup HTML tất cả trang trước khi code.

## Audience and job

Người Việt sắp chuyển tiền (kể cả người lớn tuổi, có khi đang nghe máy lạ) dán tin nhắn/thả ảnh để biết có nên chuyển. BGK 7 lãnh đạo kỹ thuật/AI xem tour 3 phút. Hành động chính: "Soi nổi khối" (gửi kiểm tra) — luôn thấy ở màn đầu.

## Constraints

Bất biến Brief §3: phanh 15 giây chỉ khi bấm "Tiếp tục chuyển", không che bằng chứng; khoá 30 phút chỉ CRITICAL + nghe máy lạ, ghi "Mô phỏng"; SIMO "định dạng đề xuất, chưa tích hợp"; không thương hiệu MoMo; số liệu chỉ live holdout; `/guardian` nền sáng tương phản cao; Dễ đọc + reduced-motion; giữ 4 bước tour, passcode `/ops`, focus trap, ARIA. Không sửa `src/shared`, `src/lib`, `src/app/api`, migrations, module logic `.ts`. `/` First Load JS ≤ ~200 kB → three.js tải trễ.

## Direction contract

THESIS: Chỗ bị sửa tự nổi lên. Mỗi bằng chứng (bill, ảnh chat, tin nhắn) nằm trên bàn soi tối; đèn UV quét qua, vùng có dấu hiệu lừa đảo phát quang và dựng thành khối 3D — càng cao càng nguy hiểm. Từ chối bố cục mặc định của ngành: form SaaS một cột, hero chia đôi navy/cobalt, khiên phát sáng, điểm số hộp đen.

OWN-WORLD: Phòng soi pháp y số dưới đèn UV. Nền carbon #0A0A0B, bề mặt than #141416/#1C1C1F, chữ xương #F2F3EE. Đèn soi tím UV #7B5CFF (tia quét, viền tiêu điểm, vết chưa xác định); phát quang chanh axit #C6FF3D (hành động chính, vết bị lộ); rủi ro: an toàn xanh băng #9BE7FF, cảnh giác hổ phách #FFB23F, nguy hiểm đỏ #FF4040. Tektur (tiêu đề, góc vát kiểu thiết bị đo — Team Lead chọn thay Bricolage 27/11), Be Vietnam Pro (thân), JetBrains Mono (chỉ số đo). Khối voxel isometric, thước đo có vạch, viền 1px, bo 10–14px; không kính mờ trang trí, không gradient chữ.

STORY: Khách hiểu trong vài giây: "dán vào → thấy chỗ bị sửa nổi lên → biết dừng". Tin vì bằng chứng hiện ra từng tầng (Lọc nhanh 0đ → Kho mối đe doạ → Vision AI → Luật), có số đo thật. Hành động: soi, rồi dừng / nhờ người thân / báo Ops.

FIRST VIEWPORT: Desktop 1440: trái 5/12 — tiêu đề lớn "Chỗ bị sửa sẽ tự nổi lên." + bàn nhập (ô dán, ô thả ảnh, công tắc "Đang nghe máy người lạ?", nút chanh "Soi nổi khối"); phải 7/12 — bàn soi three.js: bill mẫu dạng lưới voxel, tia UV quét, vùng số tiền nổi khối, nhãn gắn "ELA 75/100 · vùng số tiền"; dưới: 5 vật chứng mẫu có độ nổi. Mobile 375: bàn nhập trước, bàn soi thu nhỏ ngay dưới, navbar 1 dòng.

FORM: Bằng chứng nổi khối — hướng #1 trong danh sách Claude tự dựng ở vòng do người dùng lái (sau 3 lần bốc), người dùng ghim thêm: nền tối, bối cảnh công nghệ, cặp màu C "Đèn UV pháp y". seed:cc54587476e47ef2. Tương tác chữ ký: quét UV → khối nổi → camera dừng ở khối cao nhất → nhãn bằng chứng; phanh 15 giây = khối "nguội" dần (Cooling-Off). Chuyển động: anime.js v4 (đếm số, nhịp tầng, chuỗi chữ) + three.js tải trễ; reduced-motion → khung tĩnh đã nổi sẵn.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

Phiên bản anime.js/three.js chốt khi cài (ghi ADR-009 + README). Cách nổi khối cho tin nhắn chỉ có chữ (theo cụm từ) cần thử trên dữ liệu thật.
