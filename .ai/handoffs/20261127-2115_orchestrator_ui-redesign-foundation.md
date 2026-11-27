# Handoff — T-042 UI Redesign: quyết định, mockup, lớp nền (27/11 21:15)

**Người viết:** Claude (Opus 5.5) — Orchestrator, phiên UI riêng · **Nhánh:** `feat/ui-redesign` (chưa push, chưa merge) · **Hạn:** merge + deploy trước **01/12 18:00**.

## 1. Đã chốt (ADR-009 = ACCEPTED)
- **Thế giới mới "Bằng chứng nổi khối"** — phòng soi pháp y số dưới đèn UV, nền tối, bối cảnh công nghệ: vùng có dấu hiệu lừa đảo phát quang và dựng thành khối voxel; càng cao càng nguy hiểm; phanh 15 giây = khối "nguội" dần. Chọn qua Impeccable sau 3 lần bốc + 3 hướng Claude tự dựng.
- **Màu "C · Đèn UV pháp y":** carbon `#0A0A0B`, chanh `#C6FF3D` (hành động, vết bị lộ), tím UV `#7B5CFF` (tia quét, tiêu điểm); rủi ro: an toàn `#9BE7FF`, cảnh giác `#FFB23F`, nguy hiểm `#FF4040`. `/guardian` vẫn sáng ("bàn soi sứ").
- **Chữ:** Tektur (tiêu đề) · Be Vietnam Pro (thân) · JetBrains Mono (số đo).
- **Chuyển động:** `gsap@3.15.1` lõi (timeline, nhịp phán quyết, cuộn) + `animejs@4.5.0` minh hoạ (canvas bàn soi, SVG, đếm số). **three.js hoãn** (chỉ thêm nếu còn giờ, phải tải trễ).
- Thứ tự theo Brief §5.2. Hợp đồng hướng: `.impeccable/surfaces/src-app-consumer-page-tsx.md`. Sự thật sản phẩm: `PRODUCT.md`.

## 2. Đã làm (commit trên `feat/ui-redesign`)
| Commit | Nội dung |
| :--- | :--- |
| `c936193` | ADR-009 ACCEPTED, `PRODUCT.md`, hợp đồng hướng |
| `db54a9f` → `73f5fb0` | **Mockup tất cả trang** `docs/design/mockups/` (`index.html`, `home`, `result` + phanh, `story`, `guardian`, `ops`, `developers`, `trust-status`), `tokens.css`, `relief.js` (bàn soi canvas 2D), font Tektur, sửa theo design hook |
| `29d7138` | **Lớp nền code:** token `--fs-*` mới trong `globals.css` (giữ tên), font qua `next/font`, SSR `data-theme="dark"`, `ThemeProvider` mặc định tối cho `/` `/ops` `/developers` (resolver `surface-theme.ts` KHÔNG sửa), **Navbar 1 hàng 60px** (menu dưới `lg`), `BrandLogo` voxel, nút Tour gọn, 2 test đọc mã nguồn cập nhật theo ADR-009 §3, cài gsap/animejs (`--save-exact`) |
| *(commit kèm handoff này)* | README bảng thư viện + handoff/report/STATE/BACKLOG |

Xem mockup: `.claude/launch.json` cấu hình `mockups` (python http.server :4800, mở `/index.html`) và `next-dev` (:3000).

## 3. Kiểm chứng tại checkpoint
- `npm test` 369/369 (riêng `package-audit.test.ts` chập chờn do vượt 5s khi chạy song song toàn bộ — chạy riêng đạt 3/3; có sẵn, không liên quan UI). `tsc --noEmit` sạch. `next build` OK, `/` First Load **147 kB** (ngân sách ~200 kB).
- Dev 375px: navbar 61px một hàng, không tràn ngang; theme `dark`.

## 4. Việc tiếp theo (đúng thứ tự)
1. ✅ **XONG `/` + màn kết quả** (commit sau `2163363`, xem `git log`). Đã làm theo `docs/design/mockups/home.html` + `result.html`:
   - `ReliefStage` (TS, port `docs/design/mockups/relief.js`): anime.js điều khiển `sweep`/`heat`; dữ liệu thật: lưới ELA từ `shield/ela-heatmap.ts` (ảnh), cụm từ/tín hiệu `psych-*` (văn bản), mẫu bill cho màn chờ. Reduced-motion → khung tĩnh.
   - Viết lại trình bày (gọi lại module logic có sẵn): `(consumer)/page.tsx`, `UniversalShieldBox`, `QuickSampleStrip` (sổ ghi 5 vật chứng), `VerdictHeroCard` (đầu phán quyết + thước chồng khối, KHÔNG chip eyebrow trên tiêu đề), `ScamKillChainBar` (4 pha), `AnalysisStreamCard` (bằng chứng theo tầng), `CognitiveCoolingOffModal` → **ngăn kéo phải**, không che bằng chứng, gọi `cool(15000)`, `SafetyLockCard` (ghi "Mô phỏng"). GSAP: timeline lộ phán quyết.
2. ✅ **XONG `/story`**. Tiếp → 3. ✅ **XONG `/guardian`** → 4. ✅ **XONG `/ops` (màn passcode + đầu trang; bảng sau đăng nhập chỉ nhận token mới, chưa xem lại vì cần mã trong .env.local)** → 5. ✅ **XONG `/developers` `/trust` `/status`** (`3619652`): khoá sandbox **che khi hiển thị** (`mask-key.ts`, bản sao chép vẫn là khoá thật), bàn thử API nút lime 52px, `/trust` đặt kết quả holdout lên đầu, `/status` có lịch sử 12 lần kiểm tra **trong phiên** (không giả uptime), `layout.tsx` đặt tiêu đề tab cho 2 trang client. **→ Tất cả 8 trang đã xong; bước kế: 7 (merge + deploy).**
6. Mỗi trang: `npm test` + `tsc` + `next build` + xem 375/768/1366 → commit.
7. Merge `--no-ff` vào `main`, deploy Vercel MCP (`create_deployment` từ `main`), chạy tour BGK trên production, chụp ảnh "sau"; `DESIGN.md` qua Impeccable documenter + finish review.

## 5. Lưu ý / rủi ro
- **Bất biến Brief §3** (phanh chỉ khi bấm "Tiếp tục chuyển", khoá 30 phút chỉ CRITICAL + nghe máy lạ + "Mô phỏng", SIMO "chưa tích hợp", không thương hiệu MoMo, số liệu holdout, guardian sáng, Dễ đọc, reduced-motion, 4 bước tour, passcode `/ops`, focus trap, ARIA). Không sửa `src/shared`, `src/lib`, `src/app/api`, migrations, module logic `.ts`.
- **Đã sửa câu sai:** ảnh **có** gửi lên server để soi + AI (không lưu) — dùng "không lưu ảnh cá nhân", không nói "ảnh không rời máy".
- Khoá sandbox thật chứa chữ "momo" (`fs_live_demo_momo2026_finshield`) → **đã che hiển thị** trên `/developers` (khoá + snippet); bản sao chép vẫn chứa giá trị thật. Đổi giá trị khoá cần Team Lead quyết (ngoài phạm vi UI: `src/shared` + migration).
- **Điểm khôi phục:** tag `pre-ui-redesign-20261127` (`f16fb51`), deploy `dpl_2gdLqJvYJfxdfPeamiGMMrTEUnL9`.
