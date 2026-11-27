# Report — T-042 UI Redesign, chặng 1: quyết định → mockup → lớp nền (27/11, 17:05–21:15)

**Phạm vi:** phiên UI riêng do Team Lead mở. Handoff đi kèm: [`20261127-2115_orchestrator_ui-redesign-foundation`](../handoffs/20261127-2115_orchestrator_ui-redesign-foundation.md).

## Tóm tắt
- Hỏi đủ 5 quyết định Brief §5; Team Lead chọn **đổi hẳn ngôn ngữ thiết kế**, thứ tự theo brief, màu chọn sau khi tham khảo (Awwwards/Behance/Dribbble), mockup tất cả trước, GSAP + anime.js.
- Quy trình Impeccable: `PRODUCT.md` → 3 vòng bốc hướng (Team Lead bốc lại 2 lần theo hướng táo bạo) → 3 hướng "công nghệ AI" Claude tự dựng → chọn **Bằng chứng nổi khối**, đổi sang nền tối → so 4 cặp màu nền tối → **C · Đèn UV pháp y** → so 6 font có dấu tiếng Việt → **Tektur**.
- Mockup HTML đủ 7 trang + màn kết quả + phanh 15 giây, kiểm tràn ngang ở 375/768/1366, xử lý toàn bộ phát hiện của design hook (eyebrow, chữ < 11px, tương phản 4.3:1, thứ tự heading, glow trang trí).
- Lớp nền code (`29d7138`): token, font, theme mặc định tối, Navbar một hàng, thư viện chuyển động.

## Kết quả đo
| Kiểm tra | Kết quả |
| :--- | :--- |
| `npm test` | 369/369 (package-audit chập chờn khi chạy song song; chạy riêng 3/3) |
| `tsc --noEmit` | 0 lỗi |
| `next build` | OK — `/` 147 kB · `/story` 117 kB · `/ops` 291 kB · `/developers` 120 kB |
| Navbar 375px | 61px, một hàng (trước ~170px, 3 hàng) |

## Phát hiện cần Team Lead biết
1. Câu "ảnh không rời máy" (có trong Brief §3 và đã lỡ đưa vào `PRODUCT.md`/mockup) **không đúng**: ảnh được gửi lên server để soi EXIF/ELA/QR và gọi AI, chỉ không lưu. Đã sửa thành "không lưu ảnh cá nhân" (khớp trang `/trust`).
2. Khoá sandbox hiện trên `/developers` chứa "momo" → sẽ che hiển thị; đổi khoá thật cần quyết định riêng.
3. `tests/workspace/package-audit.test.ts` có ngưỡng 5s dễ vượt khi chạy toàn bộ trên máy Windows — nên tăng timeout (ngoài phạm vi UI).

## Còn lại
`/` + kết quả → `/story` → `/guardian` → `/ops` → `/developers` `/trust` `/status` → merge + deploy (hạn 01/12 18:00) → `DESIGN.md` + finish review.
