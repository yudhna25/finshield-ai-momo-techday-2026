# FinShield — Logo "Nếp lật" (chốt 30/11/2026)

**Ý tưởng:** thanh trên của chữ F bị lật gập xuống như góc tờ giấy được lật lên để soi mặt sau của bằng chứng. Cả logo chỉ gồm hai mảnh chạm nhau ở một đỉnh. Chữ F không vẽ ra trực tiếp mà hiện ra qua nếp gấp. Dáng cuối do Team Lead chỉnh từ bản Nếp lật v1: cắt chéo góc trên phải.

## Cấu trúc
- Lưới 3×3 ô vuông, chỉ dùng đường thẳng và đường chéo 45°.
- Mảnh 1: hình bình hành (thanh trên) và tam giác lật treo bên dưới.
- Mảnh 2: khối thân trái và mũi chân.
- Hai mảnh chạm nhau đúng một điểm, ở tâm ô (1,1).
- Hình học gốc nằm trong `build_logo.py` (`PIECE_A`, `PIECE_B`).

## Màu (đen trắng, kiểu X / Grok)
| Dùng | Màu |
|---|---|
| Logo trên nền sáng | `#000000` |
| Logo trên nền tối | `#FFFFFF` |
| Ô icon app / favicon | nền `#000000`, logo `#FFFFFF` |

Logo không dùng màu nhấn, không dùng gradient. Trong app, logo lấy `currentColor` nên tự đổi màu theo nền sáng/tối.

## Chữ
"FinShield" dùng font Manrope Bold (giấy phép OFL), tạo khoảng cách chữ −3% và đã chuyển thành đường vẽ. File font đặt cạnh tài liệu này: `Manrope-OFL-variable.ttf`.

## Biến thể
| File | Dùng khi |
|---|---|
| `finshield-horizontal.svg`, `horizontal/` (đen, trắng, PNG 1200) | Header, slide, tài liệu |
| `finshield-stacked.svg`, `stacked/` | Bìa, màn hình chờ, ô vuông |
| `finshield-symbol.svg`, `symbol/` (đen, trắng, vuông) | Avatar, chỗ hẹp |
| `finshield-icon-tile.svg` | Icon app bo góc |
| `finshield-icon-bleed.svg` | Nguồn của apple-touch và maskable (iOS/Android tự bo góc) |
| `web/` | `favicon.ico`, `favicon.svg`, PNG 16/32/48/180/192/512, `site.webmanifest`, `head-snippet.html` |

## Quy tắc dùng
- **Khoảng trống quanh logo:** tối thiểu bằng 1 ô lưới, tức 1/3 chiều cao biểu tượng.
- **Cỡ nhỏ nhất:** biểu tượng 16px; logo ngang cao 20px trên màn hình.
- **Không được:** đổi màu từng mảnh, thêm viền hoặc bóng, xoay, kéo méo, đặt trên ảnh rối mà không có nền đặc, hay đổi font của chữ.

## Còn mở
- Chưa tra trùng nhãn hiệu. Logo này cùng "ngữ pháp" với logo Framer (lưới ô và tam giác 45°): khi đặt cạnh nhau ở cỡ nhỏ thì khác nhau, nhưng nên tra nhãn hiệu trước khi dùng thương mại.
- `brand-board.png` là bảng trình bày tổng hợp.
