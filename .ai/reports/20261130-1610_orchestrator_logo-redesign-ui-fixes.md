# REPORT — Logo concept, hướng redesign, sửa 3 lỗi UI mobile

- Thời gian (GMT+7): 30/11/2026 16:10. Người làm: Claude (Opus 5.5), vai PM + UX/UI Designer theo yêu cầu Team Lead (vẫn giữ Orchestrator).
- Trạng thái: **sửa UI xong trên cây làm việc, CHƯA commit/deploy** (chờ Team Lead OK).

## 1. Chuẩn bị kỹ năng (claude-code-setup)
Đã có sẵn đủ: `logo-design`, `impeccable`, `ui-ux-pro-max`, `design-taste-frontend`, Playwright/Chrome DevTools MCP, trình duyệt tích hợp. Không cài thêm.

## 2. Logo — 3 concept (dừng ở checkpoint, chưa làm full kit)
Thư mục `deliverables/brand/logo/concepts/` (bản đen trắng, `concepts.png` là bảng tổng quan; lockup đang dùng `<text>` tạm, cần dựng chữ thành path khi chốt).
- **A · Cột nổi (khuyến nghị):** khiên ghép từ 5 cột bằng chứng, một cột "bị sửa" nhô lên — trùng khẩu hiệu "Chỗ bị sửa sẽ tự nổi lên". Rủi ro: có thể bị đọc như sóng âm/mã vạch.
- **B · Khối lạ:** 6 khối ghép chữ F, khối thứ 7 xoay lệch = chiêu lừa. Giữ được tinh thần lưới voxel hiện tại.
- **C · Khung soi:** khung quét QR khép thành khiên, giữ một khối ở giữa. Rủi ro: dễ đọc thành "mặt robot".
Đã render và tự xem ở 64/32/16 px; chưa kiểm tra nhãn hiệu.

## 3. Hướng redesign
`docs/design/REDESIGN_DIRECTIONS_20261130.md`: chẩn đoán 5 vấn đề, 3 hướng (Tinh gọn / Phòng soi UV / Ngân hàng điềm tĩnh), khuyến nghị Hướng 1 trước 03/12 + mượn khoảnh khắc của Hướng 2 cho màn kết quả/loader. Có nguồn tham khảo.

## 4. Sửa lỗi UI (ảnh điện thoại thật)
| Ảnh | Nguyên nhân gốc | Sửa |
|---|---|---|
| 2 — thêm ảnh ở Kiểm tra làm trang "nhảy sang desktop" | `<form class="grid">` không khai báo cột → cột `auto` rộng theo chuỗi QR `nowrap` (~390px) → layout 540px → iOS thu nhỏ cả trang | `grid-cols-1` (`minmax(0,1fr)`) ở `UniversalShieldBox`; cùng mẫu ở `FeedList`, `CommentList` |
| 1 — tràn viền thẻ ở Tự vệ | email dài `tiepnhantogiactoipham@mps.gov.vn` không có điểm ngắt | `body { overflow-wrap: break-word }` trong `globals.css` |
| 3 — nút chế độ & Trợ lý AI quá to | pill 48px; FAB 56px có chữ (~170px rộng) | ModeSwitch: rãnh nhìn thấy 34px, vùng chạm vẫn 48px (giữ quy tắc I8). FAB: tròn 48×48 chỉ biểu tượng dưới `lg`, có chữ từ `lg` |

Kiểm chứng trên trình duyệt 375px: nạp 3 ảnh mẫu (QR, bill, chat) → `innerWidth` giữ 375 (trước: 540). Email: không sửa tràn 68px, có sửa vừa khít. FAB 48×48 mobile / 123×48 desktop; vùng chạm công tắc 94×48 và 98×48. Test: **89 file / 1092 test** (thêm `tests/shared/mobile-overflow.test.ts`), typecheck, build đạt; bộ đầy đủ 88 file/1088 test chạy tuần tự trước khi thêm file mới đều đạt.

## 5. Chưa làm / chú ý
- Chưa kiểm tra trên iPhone thật; chưa deploy.
- Nút "Hướng dẫn 1/4" ở 375px chữ sát mép — chưa sửa (nằm trong Hướng 1).
- Hàng nút thứ 2 (Dễ đọc/Hướng dẫn/Sáng-Tối) vẫn 48px theo QA-M1 — đề xuất gom vào menu ở Hướng 1.

## 6. Logo vòng 2 (Team Lead: "tất cả đều tệ")
Lý do vòng 1 hỏng: chỉ là khối chữ nhật ghép lại, không có đường cong hay chi tiết riêng, chữ phải dùng Arial Black thay font.
Vòng 2 ở `deliverables/brand/logo/concepts/round2/` (`round2-board.png`): chữ Tektur 700/wdth 92 dựng thành path bằng fontTools (font OFL của app), có màu, nền tối/sáng, header điện thoại, favicon 16px.
- **A · Khiên lệch:** khiên tách đôi, nửa phải lệch lên (đường nối bị sửa lộ ra).
- **B · Khiên chữ F:** F khoét trong khiên, thanh giữa cắt rời và nhích lên.
- **C · Dấu chấm nổi:** wordmark, dấu chấm chữ i thứ hai đổi màu và nổi lên; icon F + ô vuông.
svg_audit 99–100/100. Vẫn chờ Team Lead chọn hoặc góp ý.

## 7. Logo vòng 3 (Team Lead: "đại trà, AI slop, không có chất nghệ thuật")
Nghiên cứu: Dribbble (`security logo mark` cũng toàn khiên/ổ khoá — vùng cần tránh; `guilloche logo`), Behance (nhận diện thương hiệu Việt: Bảo tàng Gốm cổ Sông Hương — mảnh gốm dựng từ nhịp nét song song + lớp nhiễu hạt; LOGOFOLIO dùng dấu tiếng Việt làm chi tiết), Pinterest (bắt đăng nhập, chỉ xem được lưới hoa văn guilloche phía sau). Rút ra: mẫu có nghệ thuật = chủ đề cụ thể có thật + nhịp nét lặp + dấu vết kỹ thuật thủ công + nhiều cách đọc.
Hướng mới "Ngôn ngữ chống làm giả" — `deliverables/brand/logo/concepts/round3/` (`round3-board.png`, script tái tạo `gen_r3.py`):
- **A · Ấn triện:** F và S gấp khúc theo lối cửu điệp triện trong khung dấu; tiến hoá từ lưới voxel 3×3. Rủi ro: chữ F nửa dưới gần giống P.
- **B · Guilloche lệch nhịp:** hoa văn khắc trên tiền, một cung bị lệch. Rủi ro: bản 16px trông như bánh răng; bản lớn dùng nét (stroke) cần chuyển thành viền khi chốt.
- **C · Ảnh ẩn:** chữ F chỉ hiện ra vì vạch lệch nửa nhịp (ảnh chìm trên tiền polymer). Dùng clipPath ở bản concept, cần làm phẳng khi chốt.
Chữ đi kèm đổi sang Be Vietnam Pro SemiBold (dựng thành path). Chưa kiểm tra nhãn hiệu.

## 8. Logo vòng 4 (sau khi hỏi gu Team Lead)
Team Lead loại vòng 3 ("nghệ thuật nhưng xấu"). Đã hỏi lại: phong cách **tối giản, sang**; điểm xấu = hình cứng/thô, màu lime+đen, ý tưởng khó hiểu, chữ; **được đổi màu**; moodboard (`deliverables/brand/logo/moodboard/`) gần đúng → **kiểu Framer: nhìn ra chữ F, góc cạnh, nghệ thuật, độc đáo**; cho phép tải font (đã tải Inter + Manrope OFL từ github.com/google/fonts vào scratchpad).
Vòng 4 ở `deliverables/brand/logo/concepts/round4/` (`round4-board.png`, tái tạo bằng `gen_r4.py <thư mục có Manrope-600.ttf>`), chữ Manrope SemiBold dựng thành path, thử 3 bảng màu (Mực đêm+Ngọc, Rêu sâu+Bạc hà, Chàm+Tím nhạt; có sắc đậm riêng cho nền sáng):
- **A · Cờ F:** chữ F là lá cờ đuôi én; lá dưới màu nhấn = "gắn cờ" chiêu lừa.
- **B · F khiên gấp:** ba mảng cắt 45°, thân nhọn như mũi khiên.
- **C · F cắt ghép:** F đặc, một nhát cắt 30°, nửa trên trượt lệch.
Đã loại ở bước phác: F nổi khối (giống cái hộp), F khung quét (góc khung đọc như khối lạc). svg_audit 99–100/100.

## 9. Logo vòng 5 (Team Lead: vòng 4 "lộ chữ F quá, quay lại AI slop, muốn đúng kiểu Framer")
Phân tích Framer (library `framer.svg`): lưới 2×3 ô 128, chỉ ô vuông + nửa ô 45°, mảng chung đỉnh, không khe → một dải gấp; F là cách đọc thứ hai. Dựng `round5/grid_mark.py` theo cùng ngữ pháp, phác 12 biến thể (`explore.png`), loại các mẫu lộ F/T, quá giống Framer hoặc rối.
Vòng 5 ở `deliverables/brand/logo/concepts/round5/` (`round5-board.png`): **Nếp lật** `["b##","#B.","b.."]`, **Băng gấp** `["###","#A.","b.."]`, **Cánh gấp** `["d##","#C.","b.."]` (chữ hoa = mảng màu nhấn). Rủi ro: cùng ngữ pháp với Framer nên cần shelf test và tra nhãn hiệu trước khi chốt.

## 10. Nếp lật v2 (Team Lead: "đúng ý hơn nhưng giống Framer, rủi ro có thật")
Shelf test (`round5/refine/shelf.png`): Nếp lật v1 khi làm mờ gần trùng Framer. Nguyên nhân: toàn đường chéo "\\", vát trái thanh trên và đuôi tam giác dưới trái giống hai chữ ký của Framer, cùng phẳng một màu.
Sửa (`round5/refine/shelf2.png` → `round5/nep-lat-v2/`, bảng `nep-lat-v2-board.png`): lưới 3×4, thân `(0,0)(3,0)(2,1)(1,1)(1,3)(0,4)`, mảng lật `(1,1)(2,1)(1,2)` tách bằng khe gấp 0,08 ô; ba đường chéo "/" song song; mảng lật màu nhấn = mặt sau tờ giấy. Bản 16–24px bỏ khe (`symbol-small.svg`). svg_audit 100/100. Khi làm mờ khác rõ Framer. Chưa tra nhãn hiệu; mảng lật hơi nhỏ trong lockup ngang.

## 11. Nếp lật v3 (Team Lead: "mảng lật to, rõ hơn" + "thêm chất riêng")
`round5/nep-lat-v3/` (bảng `nep-lat-v3-board.png`, so sánh phương án `v3-compare.png`): mảng lật phóng lên 2×2 ô `(1,1)(3,1)(1,3)`, cạnh huyền thẳng hàng với mũi chân thành một đường chéo liền; chỗ khuyết ở đầu thanh trên cho thấy góc giấy vừa lật. Bản màu: mảng lật chia hai sắc theo đường trung tuyến (origami); bản một màu: khe gấp 0,07 ô; bản 16–24px bỏ khe (`final-small.svg`). Loại phương án "nhấc lên" (làm gãy đường chéo liền). svg_audit 100/100; làm mờ vẫn khác Framer. Chờ Team Lead chốt để làm full kit.

## 12. Vòng 6 (Team Lead: v3 "quá đơn điệu, đang gò bó vào chữ F"; muốn cách Framer cách điệu chữ, không phải chữ F giống Framer)
Đã lấy ý kiến qua bảng 8 biến thể (`round5/v3-matrix.png`): giữ độ dày v3, sắc và cao, origami đảo sắc; nhưng điều cốt lõi là mở hướng. Phân tích logo chữ cái mẫu mực trong thư viện (Zendesk, Dashlane, Gatsby, Kotlin): ghép 2–4 hình khác loại trên lưới, có đối lập cong–sắc.
`round6/` (`prim.py` = DSL ô vuông/tam giác/cung phần tư/bán nguyệt; khám phá 16 mẫu `explore.png`; bảng `round6-board.png`): **Chim canh gác** (đầu chim nhìn phải + mắt, F ẩn), **S hai cánh** (S từ hai cung), **Khiên buồm** (nửa khiên + buồm cong), **F cong**. Bản một màu còn đường nối mảnh giữa các ô — sẽ gộp đa giác khi chốt.

## 13. Vòng 7 — khiên làm từ chữ F (ý tưởng của Team Lead: "khiên từ chữ F như Khiên buồm nhưng không có buồm, có chất Framer")
`round7/` (`shield_f.py`, khám phá `explore.png`, bảng `round7-board.png`): nửa trái = thân F chạy xuống mũi khiên; nửa phải = hai thanh F, đầu thanh theo đường viền khiên; khe + khoảng khuyết = phần rỗng của F, mắt tự nối thành khiên (closure). Giữ 4: **Khe xiên**, **Sống khiên** (nửa trái hai mặt), **Đáy cong**, **Đáy cong + sống**. Loại v4 (lỗi hình mảnh), v6 (mất mũi khiên), v1 (trơn). Làm mờ khác Framer. Bản một màu của các bản "sống" còn đường nối mảnh giữa hai mặt — gộp khi chốt.

## 14. Khiên chữ F · 2 mảnh (Team Lead chọn Khe xiên + Sống khiên, muốn tách 2 phần như Framer)
`round7/two/` (`two_part.py`, khám phá `two-explore.png`, bảng `two-board.png`): **Khe xiên · 2 mảnh** (`x2-khe-mo`: khe mở dần sang phải, hai mảnh chỉ chạm ở mép trái) và **Sống khiên · 2 mảnh** (`s2-song-mo`: mặt sáng gồm hai thanh F + mặt tối, chạm ở đỉnh, khe gấp mở về mũi khiên). Mỗi bản có phối Ngọc và Xanh thép, icon 72/32/16, logo ngang nền tối/sáng. Loại x1 (khe song song, tĩnh) và s1 (khe đều). Làm mờ vẫn khác Framer.

## 15. Trên–dưới như Framer (Team Lead: bản 2 mảnh ở mục 14 "siêu tệ"; ý đúng = Framer chia trên/dưới, mình đang 3 mảnh trái + 2 phải; muốn trên–dưới nhưng vẫn có trái–phải, tối đa 2–3 mảnh)
Bỏ `round7/two/`. Lần 1 (`tb-explore.png`): nắp trên dày dạng nêm làm thân ngắn, mất dáng khiên → loại. Lần 2 (`tb-explore2.png` → `tb-board.png`, hình học trong `tb/variants-v.json`): nắp trên mỏng, mặt dưới gãy chữ V (trái nghiêng xuống, phải là khe xiên cũ), thân trái gần cao như gốc. Ba bản: **Khe xiên · 3 mảnh** (nắp / thân / thanh giữa), **Khe xiên · 2 mảnh** (nắp / thân + thanh giữa liền), **Sống khiên · 3 mảnh** (nắp / mặt sáng / mặt tối). Làm mờ khác Framer.

## 16. CHỐT logo "Nếp lật" (Team Lead tự chỉnh từ Nếp lật v1: cắt chéo góc trên phải) — kit + thay trong app
- Chọn: bản A (cắt góc, không viền); màu **đen trắng kiểu X/Grok**; làm kit + thay logo trong app.
- Hình học: 2 mảnh trên lưới 3×3 chạm nhau ở (1,1): `PIECE_A=(0,0)(2,0)(3,1)(2,1)(2,2)(1,1)`, `PIECE_B=(0,1)(1,1)(1,3)(0,2)`. Chữ Manrope Bold (OFL) −3% tracking, dựng path.
- Kit `deliverables/brand/logo/final/`: `build_logo.py` (tái tạo), masters `finshield-symbol/horizontal/stacked.svg`, `finshield-icon-tile.svg`, `finshield-icon-bleed.svg`; biến thể `symbol/`, `horizontal/`, `stacked/`; bộ web `web/` (favicon.ico/svg, 16/32/48/180/192/512, maskable, webmanifest, head-snippet); `brand-board.png`; `README.md` (quy tắc dùng). Lưu ý: `export_variants.py` ép màu nguồn favicon thành trắng nên apple-touch/icon/maskable được render riêng từ `finshield-icon-bleed.svg`.
- App: `src/components/shared/BrandLogo.tsx` viết lại (SVG một màu `currentColor`, 22px), `AppShell.tsx` dùng `BrandLogo` (xoá `ShellBrandMark`/lưới voxel trùng); thêm `src/app/favicon.ico`, `src/app/icon.svg`, `src/app/apple-icon.png`; `DESIGN.md` cập nhật mô tả brand mark.
- Kiểm chứng: typecheck PASS; Vitest tuần tự 89 file/1092 test PASS; `npm run build` PASS (route `/icon.svg`, `/apple-icon.png`); trình duyệt 375px: `/favicon.ico` 200, 3 link icon trong `<head>`, logo 112×22px, đổi màu đúng nền sáng (#0a0a0b) và tối (#f2f3ee).
- Chưa: commit/deploy; tra nhãn hiệu (cùng "ngữ pháp" Framer).

## 17. Redesign bước 1 + 2 (spec `docs/design/REDESIGN_STEP1_2_SPEC.md`, grill 3 vòng Q1–Q26) — MỐC XEM 2, chưa commit
- **Nền tảng:** token đen trắng (`globals.css`): mặc định tối mọi chế độ (`surface-theme.ts`, script `<head>`), Chuyên viên đen tuyệt đối, bỏ lime/UV, bỏ Tektur (`layout.tsx`); `ReliefStage`/`VerdictHeroCard` thang xám + đỏ.
- **Khung app kiểu Threads:** `AppShell` (thanh trên ☰·logo·Trợ lý AI 48px, ẩn khi cuộn; ngăn kéo đẩy+thu nhỏ+bo góc, khoá cuộn bằng lớp cố định), `NavPanel` (dùng chung ngăn kéo/thanh bên: Đăng, Dễ đọc, Sáng/Tối vòng tròn lan qua View Transitions, bộ lọc `?bang-tin=`, Hướng dẫn, công tắc chế độ), `SideRail` (≥lg), `BottomNav` (liền mép, theo giao diện, icon đậm+nảy, QR tròn đảo màu, chữ chỉ khi Dễ đọc).
- **Trang chủ:** "Có gì mới?", bảng tin liền mạch, lọc phía máy, kéo để làm mới (logo `BrandLogo` mờ/gập theo độ kéo → quét sáng trái→phải, tối thiểu 0,9 s), nút Tải lại (máy tính). `PostCard` mới (avatar ẩn danh, ✓, Đồng tình nổ hạt + lật số + rung, Chia sẻ, Lưu `localStorage finshield.savedPosts.v1`).
- **Chuyên viên:** lưới chấm + hạt nhiễu, viền thẻ tự vẽ, quầng sáng theo con trỏ + đếm số (`SpecialistFx`), dòng terminal + chấm trực (`SpecialistStatus`), chuyển chế độ có lớp phủ logo lật (`ModeSwitch`).
- **Micro-interaction:** CSS chung (sheet trượt nảy, viền sáng ô nhập, nút lún, lỗi rung, ô tick nảy, công tắc lò xo, nút gọi sóng lan), `Toaster`; đăng bài (tiến trình → ✓ → toast), bình luận/trả lời nhanh (toast), QR (khung thở + tia quét, khoá xanh + rung + loé), trợ lý (bỏ FAB điện thoại, mở từ thanh trên, phóng ra, bong bóng, 3 chấm, chữ hiện dần), Kiểm tra (bỏ minh hoạ voxel, bố cục 1 cột, tia quét khi soi, dán loé viền, kết quả mở lần lượt), sao chép (toast).
- **Bước 2:** `Preloader` (render sẵn từ máy chủ, ẩn bằng `fs-preloaded` nếu phiên đã xem; lắp ráp logo 0,9–1,6 s; chạm bỏ qua), `RouteLoading` + `loading.tsx` cho `(consumer)` và `/ops` (thanh tiến trình mép trên, logo gập lặp, khung xương).
- **Kiểm chứng:** typecheck PASS; Vitest tuần tự 89 file/1092 test PASS (đã cập nhật 7 test khoá thiết kế cũ); `npm run build` PASS (trang vẫn tĩnh ○); trình duyệt 375/1366 sáng/tối: trang chủ, ngăn kéo, kéo-làm-mới, Kiểm tra, Chuyên viên (lưới chấm), chuyển chế độ, trình soạn bài, preloader. Tab xem thử bị ẩn nên hiệu ứng CSS/rAF chạy chậm khi kiểm tra — chưa thử trên điện thoại thật (rung, kéo thật).
- **Để sau:** tìm kiếm (Q8); bước 3 hiệu năng + review UX/UI (chất vấn riêng).

## 18. Sửa 2 lỗi console + icon Đồng tình (Team Lead báo)
- **500 khi Đồng tình bài đã đồng tình (lỗi production tiềm ẩn):** repo cache trên `globalThis` (tạo bởi route chạy đầu) ném `DuplicateReportError` bằng bản lớp của bundle khác; route `/report` so `instanceof` với bản lớp của nó → không khớp → 500 thay vì 409, giao diện báo "Chưa ghi nhận…". Sửa gốc ở `src/shared/db-interfaces.ts`: mọi lớp lỗi miền dùng `static [Symbol.hasInstance]` nhận diện theo `name` (+ đặt `name` cho `DuplicateReportError`). Test mới trong `tests/shared/community-repo.test.ts`. Dev server phải khởi động lại để bỏ repo cũ trong cache; kiểm lại: 409 → "Bạn đã đồng tình — 743", không báo lỗi.
- **Hydration mismatch** ở `SpecialistStatus` (máy chủ "…", trình duyệt "5 quy tắc"): bắt đầu rỗng ở cả hai phía, gõ sau khi gắn.
- **`navigator.vibrate` bị chặn trước khi người dùng chạm:** `haptic()` kiểm `navigator.userActivation.hasBeenActive`.
- **Icon Đồng tình thành "nắm đấm":** icon `Hand` (lucide) vẽ bằng nét, tô đặc lấp khe ngón. Bỏ `fill`; đã đồng tình = nét đậm 2.6 trong vòng tròn sáng nhẹ.
- Lưu ý: dev local đang nối Supabase thật — các lượt Đồng tình bấm khi xem thử (bài …002) đã được ghi thật.

## 19. Vòng góp ý sau review UI (Team Lead: huỷ đồng tình, đăng lại, bỏ em dash, Navbar táo bạo, hiệu ứng mạnh hơn)
- **Huỷ đồng tình:** migration `supabase/migrations/005_community_unagree.sql` (hàm `community_remove_report`, chỉ xoá dòng `kind='AGREE'` của máy, số đếm không âm, idempotent). **Đã apply lên Supabase `finshield-ai`** (Team Lead chọn "Apply ngay"); kiểm quyền: service_role DELETE/EXECUTE có, anon không. API `DELETE /api/community/posts/[id]/report`, repo Supabase + in-memory `removeReport`, client `unreportPost`, test handler mới.
- **Đăng lại:** cùng một lượt với Đồng tình (mỗi máy tối đa 1 lượt/bài). Chưa có lượt thì cộng 1, bài hiện "Bạn đã đăng lại"; bấm lại thì huỷ và trừ. Trạng thái nhớ trên máy (`finshield.reactions.v1`). Logic gom vào `src/components/community/post-reaction.ts`; FeedList và trang `/bai/[id]` bỏ phần đồng tình riêng.
- **Em dash:** bỏ khỏi mọi nội dung trong `src/` (93 dòng; giữ trong regex nhận dạng số tài khoản). Tiêu đề trang dùng " | ".
- **Tab Kiểm tra gọn:** bỏ khối 4 bước, bảng kết quả thử nghiệm, 3 thẻ giới thiệu (đã có ở /story, /trust); rút câu chữ ô nhập, tình huống mẫu, khoá 30 phút, bước phân tích, kết quả bill/QR, phanh 15 giây.
- **Navbar "Nếp lật":** ô trắng góc cắt chéo như logo; đổi tab ô lật 3D theo hướng đi, góc gập lại khi tới, vệt mờ ở chỗ cũ; ô chạy ngay khi chạm. Nút Quét QR viền cùng dáng, bấm thì góc bật lên. Chuyên viên: tia quét trên mép thanh + vệt sáng lướt ô.
- **Hiệu ứng mạnh hơn:** nhấn nút lún sâu hơn và nảy lò xo; toast bật lên có nhoè; đồng tình vẫy tay + vòng sóng, đăng lại xoay, lưu rơi xuống; vào trang mới hiện lên có nhoè. Chuyên viên: thẻ nghiêng 3D theo con trỏ + viền sáng theo con trỏ, tia quét khi vào trang, nội dung mở từ trên xuống, tiêu đề giải mã kiểu terminal, chuyển chế độ "bóc" từ góc trên phải.
- **Kiểm chứng:** typecheck, 89 file / 1094 test, `npm run build` PASS. Trình duyệt (dev, Supabase thật): đồng tình → huỷ → đăng lại → huỷ chạy đúng số (409 khi máy đã có lượt cũ được xử lý), ô Navbar lật/gập/vệt mờ, hiệu ứng Chuyên viên có mặt. Pane bị ẩn nên chưa có ảnh chụp chuyển động; chưa thử điện thoại thật. Lượt đồng tình thử nghiệm cũ trên bài mẫu `ad048000…0001` đã được huỷ (1242 → 1241).
- **Chưa commit / chưa deploy.** Production vẫn chạy code cũ; hàm SQL mới không ảnh hưởng code cũ.

## 20. Navbar vòng 3 (Team Lead: "ấn tượng, độc đáo hơn"; Nếp lật chỉ cho 4 tab, Camera QR hiệu ứng riêng)
- **4 tab, Nếp lật:** ô trắng tách thành tờ giấy 2 mặt (mặt sau xám, góc cắt ngược), bay vòng cung sang tab mới và lật trọn 360°, có nếp uốn tối lướt qua và bóng đổ chạy dưới; icon trên đường bay lật domino theo thứ tự; icon rời đi co lại; tới nơi ô nảy (bẹp rồi bật) và góc gập xuống. Chạm lại tab đang mở: góc gập rung và cuộn về đầu trang.
- **Camera QR (`NavCameraButton.tsx`):** nút tròn nổi khỏi thanh, viền cách nền, 4 góc ngắm "dò nét" liên tục, tia quét lướt trong nút. Bấm: góc ngắm khoá vào, màn trập 6 lá trong nút đóng rồi mở, chớp sáng; màn trập khổng lồ phủ màn hình từ vị trí nút, **giữ đóng tới khi khung quét đã hiện** rồi xoay mở để lộ khung quét. AppShell tải sẵn khung quét sau 2,5 giây.
- **Kiểm chứng:** typecheck, 89 file / 1094 test, build PASS. Trình duyệt (script, pane bị ẩn nên không có ảnh chuyển động): tờ giấy chạy từ tab 1 sang tab 5, 2 icon domino, ô đáp đúng tâm tab; nút camera nhô 6px trên mép thanh; màn trập mở ngay sau khi khung quét hiện, gỡ sau ~0,6 giây; không lỗi console. Chưa thử điện thoại thật.

## 21. Bước 3: hiệu năng + review UX/UI bằng /impeccable (01/12)
- **Chuẩn thiết kế cập nhật trước khi review (Team Lead chọn):** DESIGN.md viết lại theo bản đen trắng "Tờ giấy lật" (North Star do Team Lead chọn), `.impeccable/design.json`, brief `.impeccable/surfaces/…` v2, PRODUCT.md (cả 2 chế độ mặc định tối).
- **Hiệu năng (build production, 4x CPU, Fast 4G):** LCP `/` 1,25s, `/kiem-tra` 0,46s, `/story` 2,12s (render delay do hiệu ứng vào trang); CLS ≤ 0,03; First Load JS ≤ 172 kB. Lighthouse a11y/best-practices 98–100 trên 8 trang.
- **Review:** critique 2 sub-agent độc lập 28/40 (Khá), audit 15/20 (Khá); bộ dò impeccable 209 advisory (174 cỡ chữ lệch chuẩn, 13 màu ngoài hệ, 14 bounce-easing báo sai). Lưu `.impeccable/critique/` và `.impeccable/audit/`.
- **Đã sửa (P1 + P2 theo Team Lead):**
  - Flow lần đầu (Team Lead chốt): preloader → hỏi nhóm → "Bạn đang cần giúp gấp?" Có → `/kiem-tra`, Không → bảng tin. Hộp thoại không còn tự focus nút đầu (trông như đã chọn sẵn).
  - Màn kết quả: điện thoại hiện lý do trước bàn soi; chỉ 3 lý do đầu + "Xem thêm"; thanh dính đáy còn 2 lựa chọn (Dừng / Tiếp tục), bỏ nút lặp; sau Dừng có "Làm tiếp" + gọi 113 (từ danh bạ có nguồn) + "Tôi lỡ chuyển rồi" → `/tu-ve`; bỏ dải mẫu dưới kết quả; câu báo chuyên viên đúng sự thật, bỏ link sang cổng `/ops`.
  - Dễ đọc + nhận diện: navbar luôn có nhãn chữ 13px rem (14,8px khi Dễ đọc), ô Nếp lật rộng đủ nhãn; phanh 15 giây dùng rem, nút Có/Không 48px; Dễ đọc đang bật = ô tô đặc; công tắc "đang nghe máy" có chữ Đang bật/Đang tắt, núm tắt nhạt.
  - Số liệu: bài mẫu ghi "số liệu mô phỏng"; bỏ sparkline tự sinh ở ops; "Khoá dùng thử (demo)" ở `/developers`.
  - P2: camera chỉ dò nét 2 nhịp rồi đứng yên, nổi ít hơn, không đè nhãn; post actions ≥44×44; tab/nút `/developers` 44px; 106 chỗ chữ 10–12px → 13px rem (sơ đồ ops 12px); màu ngoài hệ ở ops/soi bill → token rủi ro/xám; h2 ẩn cho bảng tin; tiêu đề trang `/toi`; mono chỉ cho số; "khoá" thống nhất; cổng ops bỏ thuật ngữ kỹ thuật; hiệu ứng vào trang không chạy ở lần tải đầu và bỏ blur (LCP); shimmer + vệt sáng navbar chạy bằng transform; reduced-motion reset animation-delay và cuộn `/kiem-tra` không smooth.
- **Kiểm chứng:** typecheck, 90 file / 1097 test (thêm `tests/shared/review-step3.test.ts`), build PASS; trình duyệt 390×844 (dev): flow lần đầu Có → `/kiem-tra`, nhãn navbar trong ô, góc ngắm không đè nhãn, Dễ đọc không cắt "Quét QR". Ảnh: `deliverables/review-step3/`.

## 22. Commit, push, deploy và kiểm bản production (01/12, Team Lead giao trước khi đi ngủ)
- **Commit/push:** `2b6d72f` (sửa bước 3) và `f68a7b3` (2 lỗi nhỏ tìm thấy khi kiểm production) fast-forward vào `main`, push `origin/main` + nhánh `claude/brand-logo-ui-fixes-20261130`. Bản auto-deploy từ Git vẫn bị Vercel BLOCKED như trước, nên tạo deployment production bằng Vercel `create_deployment` từ `main`.
- **Production hiện tại:** **`dpl_52fULJ2zzuRzg3LZueSDaySbLkvV`** @ `f68a7b3`, READY, alias `finshield-ai-phi.vercel.app`. Bản trước trong phiên: `dpl_8Fg3FZXPxQvgrmr1Jb7GtA2GqHrW` @ `2b6d72f`. Rollback an toàn: `dpl_9tWZx9cM5ZdiA57S4aChVzs8snse` @ `f2d55eb`.
- **Kiểm bản production (`dpl_8Fg3…`, 390×844 và 1366×900):**
  - `/api/health` ok (supabase, 4 luật, không cảnh báo); 13 trang trả 200 kèm tiêu đề đúng (có `/toi` mới).
  - Flow lần đầu: hỏi nhóm → "Bạn đang cần giúp gấp?"; Không → bảng tin 12 bài; Có → `/kiem-tra`. Hộp thoại focus vào chính nó.
  - Bảng tin: "Bài mẫu, số liệu mô phỏng", navbar 5 nhãn, không tràn ngang; đồng tình → huỷ → đăng lại → huỷ: 743→744→743→744→743, POST/DELETE đều 200, nút ≥44×44.
  - Kiểm tra mẫu "Giả tổng đài" (AI thật, 100/100 "Dừng lại."): điện thoại hiện lý do trước bàn soi, 3 lý do + "Xem thêm 2 lý do", thanh đáy chỉ Dừng/Tiếp tục, câu báo chuyên viên mới; bấm Dừng → "Làm tiếp" + `tel:113` + "Tôi lỡ chuyển rồi" → `/tu-ve`.
  - Navbar: tờ giấy lật bay sang "Tôi", 2 icon domino, ô đáp đúng tâm; camera: màn trập mở ngay sau khi khung quét hiện rồi tự gỡ.
  - `/ops`: cổng không còn thuật ngữ kỹ thuật, tia quét + laser, `/api/ops/alerts` 401 khi chưa đăng nhập.
  - Máy tính nền sáng: bảng tin, thanh bên, Dễ đọc ổn.
  - Hiệu năng (4x CPU, Fast 4G): LCP `/story` 1,57s (trước 2,12s), `/` 1,88s (bảng tin tải từ Supabase), CLS ≤ 0,03.
  - Vercel runtime errors 1 giờ: không có. Console: chỉ 2 cảnh báo CSS preload của Next.
  - Tìm thấy và sửa ngay (`f68a7b3`): nút "Dừng chuyển · cúp máy" xuống 2 dòng ở 390px; avatar "Có gì mới?" mất nền ở nền sáng.
- **Giới hạn:** sau khoảng 40 phút kiểm tự động, Vercel bật Security Checkpoint (403) cho IP máy này (không có bất thường cấp project, tường lửa mặc định). Fetch từ phía Vercel vẫn 200, nên người dùng khác không bị ảnh hưởng. Vì vậy bản `dpl_52fUL…` (chỉ đổi 2 class CSS) mới được kiểm bằng build + test ở máy và trạng thái READY, chưa xem lại bằng trình duyệt. Mỗi lần chạy mẫu tạo 1 cảnh báo demo trong hàng đợi ops (2 lần trong phiên kiểm). Chưa thử điện thoại thật.

## 23. Sửa lỗi từ 2 video quay màn hình iPhone của Team Lead (01/12 sáng)
- **Ngăn kéo nháy khi đóng (cả 2 chế độ):** sau khi app trượt về, ngăn kéo còn mờ dần 0,3 s và vẽ đè lên bảng tin vì app đã hết là lớp cố định. Nay ẩn ngay (`invisible`) khi đóng, chỉ mờ dần lúc mở. Chuyên viên: nền app trong suốt nên ngăn kéo lộ xuyên qua lúc trượt; nay nền đặc (kèm lưới chấm) khi đang khoá. Chỗ cuộn trả lại trong `useLayoutEffect` (trước khi vẽ), không còn nháy lên đầu trang 1 khung hình.
- **Nút Quét QR hỏng sau khi quét + mở camera giật:** màn trập SVG kẹt nửa chừng sau hộp xin quyền camera của iOS. Bỏ hẳn màn trập (trong nút và toàn màn hình). Nút mới: tròn 56px, nhấn lún + 1 vòng sóng rồi tự gỡ, khung quét mở ngay bằng hiệu ứng trượt lên sẵn có (`fs-sheet-in`).
- **Navbar theo dáng ảnh mẫu:** thanh nổi (nền surface, bo góc trên 22px, bóng hắt lên), gờ cong giữa ôm nút Quét QR, nhãn "Quét QR" trong viên thuốc; tab đang chọn có vạch đậm ở mép trên trượt tới (giãn ra khi chạy), icon lật một vòng khi tới (giữ tinh thần "tờ giấy lật"); chạm lại thì nảy + cuộn lên đầu. Chuyên viên: 5 tab phẳng, vạch có quầng sáng. Bỏ ô giấy lật, domino, tia quét cũ.
- **Preloader rút khi trang chủ chưa có bài:** trước đây rút tối đa sau 1,6 s, trong khi bảng tin (tải từ Supabase) có ở ~1,85 s. Nay trang chủ gọi `markPageReady()` khi bảng tin đầu tiên có (hoặc báo lỗi); preloader chờ tín hiệu đó, tối đa 6 s. Đo ở dev: bình thường bảng tin 1,85 s → preloader rút 2,01 s; giả lập chậm 3 s → rút đúng lúc có bài (4,25 s).
- **Thêm:** lỗi hydration có sẵn ở bộ đếm "Hướng dẫn N/4" (thanh bên trong Suspense hydrate sau khi ThemeProvider đọc tiến độ) làm React dựng lại cây; nay hiện 0 tới khi gắn xong.
- **Kiểm chứng:** typecheck, 91 file / 1100 test (thêm `tests/shared/review-0112-video-fixes.test.ts`), production build PASS; kiểm trên dev 375×812: nền tối, nền sáng, Dễ đọc, Chuyên viên, mở/đóng ngăn kéo khi đang cuộn, đổi tab, mở/đóng khung quét. Chưa thử trên iPhone thật.
- **Commit/deploy (Team Lead đồng ý):** `79a3676` push `main` + nhánh `claude/brand-logo-ui-fixes-20261130`; production **`dpl_AHMupQnTruyd74iGzQT7uQQEcGBB` @ `79a3676`**, READY, alias `finshield-ai-phi.vercel.app`. Kiểm production 375×812: gờ cong + nhãn "Quét QR", không còn `.fs-iris`; ngăn kéo ẩn ngay khi đóng, giữ chỗ cuộn 900; Chuyên viên nền app đặc khi trượt, không có gờ, 5 tab; khung quét mở/đóng, nút không sót lớp; phiên mới: bảng tin 12 bài ở 0,58 s, preloader rút sau đó; console 0 lỗi, Vercel runtime errors 0. IP máy dev đã hết bị checkpoint.

## 24. Sửa 4 lỗi UI từ ảnh chụp màn hình của Team Lead (01/12 chiều)
- **Hộp "Hướng dẫn 1/4" lỗi (desktop + mobile, cả 2 chế độ):** hộp neo `absolute right-0` vào nút trong thanh bên nên tràn ra trái màn hình (desktop); trên mobile nằm trong ngăn kéo có `transform` nên bị cắt. Nay `createPortal` ra `body`, toạ độ `fixed` tính từ nút, kẹp lề 12px, lật lên trên khi bên dưới thiếu chỗ, `max-height` + cuộn; bấm ngoài vẫn đóng (kiểm cả nút và hộp).
- **Navbar:** bỏ `rounded-t-[22px]` (góc bo lộ nền tối thành viền đen 2 bên). `--fs-ink-subtle` là màu có độ trong suốt, nên chỗ các nét icon (House, ScanSearch) chồng nhau bị đậm hơn; tab chưa chọn nay dùng `--fs-nav-dim` = `color-mix(ink-strong 52%, surface)` (đặc), Dễ đọc giữ màu đặc sẵn có.
- **Nút Báo cáo xuống hàng:** hàng nút bỏ `flex-wrap`; dưới `sm` mỗi nút `min-w-40px px-1.5`, khoảng cách 2px (vùng bấm vẫn cao 44px). Kiểm 12 bài ở 375px: nút Báo cáo cùng hàng, không tràn.
- **Ảnh bài viết:** bỏ `object-cover` (cắt ảnh). 1 ảnh: theo tỉ lệ gốc, cao tối đa min(75vh, 640px). Nhiều ảnh: dải vuốt ngang cùng chiều cao min(56vh, 380px), `object-contain`, snap. Tối đa **30 ảnh** (`COMMUNITY_IMAGES_MAX`); thêm `COMMUNITY_IMAGES_TOTAL_CHARS = 3_600_000` (Zod kiểm ở server); lúc đăng, máy nén lại ảnh vượt phần chia đều (thử 1280→960→720→540px × chất lượng 0.82→0.4). `GET /images/[n]` nhận 0–29. Migration `007_community_images_30` (CHECK `image_count` 0–30, `position` 0–29) đã apply production.
- **Kiểm chứng:** typecheck, 92 file / 1107 test (thêm `tests/shared/review-0112-ui-fixes.test.ts`), production build PASS. Dev `next-dev-memory`: popover desktop 1440×900 (lật lên trên nút), mobile 375×812 người dùng và chuyên viên; navbar bo góc 0, màu icon đặc; ảnh dựng thử trong DOM (1 ảnh dọc 281×609 đúng tỉ lệ; dải 4 ảnh vuốt được). Không tạo được bài thử có ảnh qua API (bị chặn quyền), nên luồng đăng 30 ảnh thật **chưa chạy thử đầu-cuối**. Chưa commit/deploy.
- **Commit/deploy (Team Lead đồng ý):** `90a811e` push `main` + nhánh `claude/brand-logo-ui-fixes-20261130`; production **`dpl_G8vsp2CLA8Mrx6v7zqk384P9y3KX` @ `90a811e`**, READY. Kiểm production 375×812: navbar bo góc 0, nút Báo cáo cùng hàng ở 5 bài, hộp Hướng dẫn nằm trong `body` và trong màn hình, ảnh bài "QR giả…" hiện đủ khung (592×1280 → 282×609, đúng tỉ lệ); console 0 lỗi; Vercel runtime errors 0 (1 giờ).
