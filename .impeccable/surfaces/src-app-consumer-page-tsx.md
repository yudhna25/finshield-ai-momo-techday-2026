---
version: 2
slug: "src-app-consumer-page-tsx"
primary_target: "src/app/(consumer)/page.tsx"
related_targets: ["src/app/(consumer)/kiem-tra/page.tsx","src/app/(consumer)/bai/[id]/page.tsx","src/app/(consumer)/story/page.tsx","src/app/(consumer)/guardian/[token]/page.tsx","src/app/(ops)/ops/page.tsx","src/app/(developers)/developers/page.tsx","src/app/(developers)/trust/page.tsx","src/app/(developers)/status/page.tsx"]
---

## Scope

Toàn bộ lớp trình bày FinShield AI sau redesign 30/11/2026 (spec `docs/design/REDESIGN_STEP1_2_SPEC.md`, commit `f9642cf`, `14aa9e9`): khung app kiểu Threads (thanh trên, ngăn kéo, thanh bên, thanh đáy "Nếp lật" + nút camera màn trập), bảng tin `/`, `/kiem-tra` + màn kết quả, `/bai/[id]`, `/tu-ve`, `/toi`, `/guardian/[token]` (luôn nền sáng), `/ops/*` (chế độ Chuyên viên), `/story`, `/developers`, `/trust`, `/status`. Brief v1 ("Bằng chứng nổi khối", chanh + UV, Tektur) đã bị thay.

## Audience and job

Người Việt sắp chuyển tiền (kể cả người lớn tuổi, có khi đang nghe máy lạ): đọc cảnh báo cộng đồng, dán tin nhắn/ảnh để biết có nên chuyển. Chuyên viên điều tra và duyệt luật ở `/ops`. BGK xem tour 3 phút: `/` + `/kiem-tra` → phanh/người thân → `/ops` → `/developers`.

## Constraints

Bất biến: phanh 15 giây chỉ khi bấm "Tiếp tục chuyển", không che bằng chứng; khoá 30 phút chỉ CRITICAL + nghe máy lạ, ghi "Mô phỏng"; SIMO "định dạng đề xuất, chưa tích hợp"; không thương hiệu MoMo; số liệu chỉ từ live holdout có ngày; `/guardian` nền sáng; Dễ đọc + reduced-motion; vùng chạm 48px; chữ thường dân, không em dash.

## Direction contract

THESIS: Tờ giấy lật. Đen trắng như mực in; chỉ rủi ro có màu. Mọi chuyển động là lật/gập giấy, lấy từ logo "Nếp lật".

OWN-WORLD: xem DESIGN.md (đen #0a0a0a, đen tuyệt đối #000 cho Chuyên viên, trắng #f5f5f5, Be Vietnam Pro + JetBrains Mono, an toàn băng / cảnh giác hổ phách / nguy hiểm đỏ).

FORM: Operate cho `/`, `/kiem-tra`, `/bai`, `/tu-ve`, `/toi`, `/ops`, `/guardian`; Read cho `/story`, `/trust`, `/developers`, `/status`.

## Unresolved

Thanh tìm kiếm (hoãn). Chưa thử trên điện thoại thật.
