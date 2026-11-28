# Report — T-042 finish review, sửa theo review, DESIGN.md, deploy lại (`28/11 13:45`)

**Vai trò:** Claude (Opus 5.5) — Orchestrator. Thay cho report [ui-redesign-shipped](./20261128-0035_orchestrator_ui-redesign-shipped.md).

## 1. Kết quả
- **Production:** https://finshield-ai-phi.vercel.app @ `d3e3c57` — `dpl_8VUsWcHRGccfT389KFvwSsJQLnWB` (READY, `sin1`). Bản trước: `dpl_7yW7f1bjqs5QDk1KrZFm5U3xrrFt` (`9c1f495`).
- **Commit:** `e7606b3` (sửa theo finish review) · `d3e3c57` (DESIGN.md + `.impeccable/design.json`).
- **Finish review (Impeccable, reviewer độc lập):** vòng 1 `recapture` (ảnh desktop chụp trước khi sửa) → vòng 2 `fix` (8 mục) → vòng chấm 1 `fix` → vòng chấm 2 `fix` → **vòng cuối `ship`**. Hai mục do Team Lead quyết: giữ nút "Bỏ qua đếm ngược" sau 3 giây (ADR-007/008); giữ Shield Pulse nhưng bỏ số "s/nhịp" + đường sóng.

## 2. Đã sửa
| # | Vấn đề | Sửa |
|---|---|---|
| — | Khung bàn soi trên di động chỉ cao bằng canvas, để trống ~150px | `.fs-stage` chuyển vào `@layer components` (tiện ích Tailwind `absolute inset-0` thắng) |
| 4 | Nút "Soi nổi khối" bị cắt dưới mép 900px | Bỏ thẻ bao ngoài, công tắc "đang nghe máy" 1 hàng viền hổ phách 1px, nhãn ô nhập `sr-only`; bàn soi `lg:h-[min(680px,…)]`. Đo lại: nút kết thúc ở 797/900 (desktop), 785/812 (375) |
| 1 | Màn kết quả không có hành động trong màn đầu | Thanh hành động dính đáy: chanh "Dừng chuyển · cúp máy", "Nhờ người thân xem giúp", "Báo cho chuyên viên Ops", chữ "Tiếp tục chuyển" (vẫn là cách DUY NHẤT bật phanh 15 giây); ẩn khi phanh đang mở |
| 7 | Cột phải 6 thẻ tô màu khác nhau | Thẻ trung tính `--fs-surface` + viền 1px; màu rủi ro chỉ ở chip; khoá 30 phút viền hổ phách + "Mô phỏng", nút viền |
| 2 | Phanh: chip eyebrow, vòng tròn nhỏ, nút dừng 12px | Tiêu đề Tektur, số đếm mono tím UV 112px (72px di động), "Dừng chuyển" chanh luôn hiện, "Tôi vẫn muốn chuyển · mở sau N giây" khoá tới 0 |
| 3 | Shield Pulse hiển thị số đo bịa | Giữ thẻ trạng thái, bỏ "x.xx s/nhịp" + sparkline (Team Lead) |
| 5 | Sổ vật chứng thiếu cột độ nổi | 8 cột theo mockup (`lg:`), aria-hidden |
| 6 | Nhãn bằng chứng bị cắt "…", đè HUD, che đỉnh khối | Ngắt 2 dòng ≤70% bề ngang, hộp đặc vẽ sau đường dẫn, dải nhãn dưới HUD (`labelTop`), khung hẹp dời gốc khối xuống; khung di động 400px; HUD di động rút gọn để nhãn "Minh hoạ · hư cấu" luôn hiện đủ |
| 8 | `/ops` có 2 nút chính khi chưa đăng nhập | Bỏ nút trên thanh đầu; thêm tiêu đề tab `/ops` |

## 3. Xác minh
- `tsc --noEmit` 0 lỗi · Vitest **53/53 file, 369/369 test** (chạy tuần tự `--no-file-parallelism`; khi chạy song song lúc máy bận, `package-audit` và `dev-route-isolation` hay hết giờ — chạy riêng đều đạt) · `next build` PASS, `/` First Load **190 kB**.
- Vùng đóng băng (`src/shared`, `src/lib`, `src/app/api`, migrations) không đổi.
- Production: `/api/health` ok/supabase/4 luật/0 cảnh báo; 6 trang 200 với tiêu đề đúng (kể cả `/ops`); chụp headless 1366×900 và 375×812 khớp bản đã chấm (nút chính trong màn đầu, thanh hành động dính đáy). Ảnh: `docs/design/after-20261128/10..15-prod-*.png`.
- Ảnh chụp kiểm tra dùng Chromium headless qua CDP (script tạm, không commit) vì khung trình duyệt của app bị ẩn và trả ảnh cắt.

## 4. DESIGN.md
Tạo bởi `impeccable-documenter` từ code đã ship: frontmatter 41 màu · 14 kiểu chữ · 8 bo góc · 10 khoảng cách · 19 component; 8 mục chuẩn; sidecar `.impeccable/design.json` (schemaVersion 2). Luật đặt tên: One Lime · Risk Lives On Labels · Lime Is Not Safe · Measured-Only Mono · Tektur Heads Everything · Caption Belongs To A Reading · Flat Bench. Cần Team Lead xác nhận tên gọi "The UV Evidence Bench" và tên hiển thị màu (do documenter đặt).

## 5. Còn lại (không chặn nộp bài)
- Bước tour 4 `/ops` sau đăng nhập — Team Lead tự chạy (Claude không nhập passcode). `/guardian` và bảng `/ops` sau đăng nhập chưa nằm trong phạm vi chấm của reviewer.
- Lệch nhỏ documenter ghi nhận, chưa sửa: nhãn chữ hoa kiểu eyebrow ở JudgeTourPopover / ScamKillChainBar / GuardianCoSignDrawer / SimoInterbankCard; ScamKillChainBar + ActiveSafetyLockBanner còn viền/nền đỏ + bóng; đầu mục "AI giải thích", "Bằng chứng theo tầng" chưa dùng Tektur; nút "Xóa hết" dạng viên thuốc.
- Nit reviewer: thẻ Shield Pulse ở màn chờ 375 hơi chạm đáy tấm bill.
- Dữ liệu thử phát sinh khi chụp trên production (3 lượt phân tích, 2 quyết định) → `T-021`.

## 6. Cập nhật tài liệu sau khi Team Lead nhắc (`28/11`)
- `README.md`: trạng thái từ "Phase 3" → hiện trạng `28/11` (production, live eval, UI `ADR-009`, 369 test); thêm bảng các trang, số liệu holdout, ngôn ngữ thiết kế + link `PRODUCT.md`/`DESIGN.md`; quy tắc deploy chủ động; dòng ZEN Kaiz ghi rõ chỉ còn là tham khảo lịch sử; mô tả Tailwind; khai báo Impeccable ở mục công cụ AI; bộ eval **116 ca (73 dev / 43 holdout)** thay "82".
- `.ai/STATE.md`: Current Phase → `Phase 5 — Feature Freeze & Deliverables`, Next Gate theo backlog còn lại.
- `AGENTS.md`: thêm `PRODUCT.md`, `DESIGN.md`, `docs/design/` vào sơ đồ thư mục + quy tắc "giao diện theo DESIGN.md".
- `design-system/finshield-ai/MASTER.md`: gắn nhãn LỖI THỜI, trỏ sang `DESIGN.md`.
- `/trust`: "108 ca" → "116 ca: 73 dev, 43 holdout" (đúng với `data/eval-cases.json`; số liệu holdout công bố không đổi).
- Deploy lại sau khi sửa `/trust`: **`dpl_4nd2uqHQwTxXyqa5A9ZSY69KTK7i`** @ `341a014` (READY, `sin1`); production kiểm: health ok/supabase, `/trust` hiện "116 ca: 73 dev…, 43 holdout…", các trang chính 200.
