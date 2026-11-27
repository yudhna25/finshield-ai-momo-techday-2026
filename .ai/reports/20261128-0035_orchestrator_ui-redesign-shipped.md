# Report — T-042 UI redesign merged & deployed (`28/11 00:35`)

**Vai trò:** Claude (Opus 5.5) — Orchestrator, phiên UI riêng. **Kết quả:** `feat/ui-redesign` đã merge `--no-ff` vào `main` (`9c1f495`), push GitHub, deploy production qua Vercel MCP. Thay cho report checkpoint [ui-redesign-foundation](./20261127-2115_orchestrator_ui-redesign-foundation.md).

## 1. Đã giao
| Hạng mục | Chi tiết |
|---|---|
| Thế giới thị giác (`ADR-009` ACCEPTED) | "Bằng chứng nổi khối": nền carbon `#0A0A0B`, chanh `#C6FF3D` (thương hiệu/hành động), tím UV `#7B5CFF`; rủi ro safe `#9BE7FF` · caution `#FFB23F` · danger `#FF4040`; `/guardian` luôn sáng "porcelain" `#F3F4F1`. Chữ: Tektur (tiêu đề) · Be Vietnam Pro (thân) · JetBrains Mono (số đo). Chuyển động: gsap 3.15.1 lõi + animejs 4.5.0 minh hoạ (ReliefStage). three.js hoãn. |
| 8 bề mặt | `/` + màn kết quả (ReliefStage dựng từ tín hiệu thật, phanh 15 giây thành ngăn kéo phải) · `/story` · `/guardian` · `/ops` (màn passcode + đầu trang) · `/developers` · `/trust` · `/status` · Navbar 1 hàng 60px |
| Commit chính | lớp nền `29d7138` … `/developers` `/trust` `/status` `3619652` → merge `9c1f495` |
| Deploy | `dpl_7yW7f1bjqs5QDk1KrZFm5U3xrrFt` — READY, `sin1`, alias **https://finshield-ai-phi.vercel.app** |

## 2. Xác minh
- **Trên `main` sau `npm ci`:** `tsc --noEmit` 0 lỗi · Vitest **53/53 file, 369/369 test** · `next build` PASS, `/` First Load **190 kB** (ngân sách ≤ ~200 kB).
- **Vùng đóng băng:** `git diff dec68cd..9c1f495 -- src/shared src/lib src/app/api supabase/migrations` rỗng.
- **Production (`finshield-ai-phi.vercel.app`):**
  - `/api/health`: `ok` · `dbMode: supabase` · 4 luật · `warnings: []`.
  - 7 route (`/` `/story` `/ops` `/developers` `/trust` `/status` `security.txt`) đều 200; HTML không chứa "momo"; Tektur nạp.
  - Tour BGK: mẫu bill 8,5 triệu → **96/100 "Dừng lại."**, ReliefStage dựng từ 4 tín hiệu; mẫu Shipper → **100/100**, Kill-Chain 4 pha, "Tiếp tục chuyển" mở **ngăn kéo phải 460px** đếm 15 giây, bằng chứng vẫn hiện bên trái, "Dừng giao dịch ngay" đóng đúng; `/developers` gửi request thật → `CRITICAL`, khoá hiện `fs_live_••••••••ield`; tour lên **3/4**.
  - Không tràn ngang ở 375px trên cả 6 trang.
- **Ảnh "sau":** `docs/design/after-20261128/` (so với `docs/design/baseline-20261127/`).

## 3. Chưa xác minh / còn lại
- **Bước tour thứ 4 (`/ops` sau đăng nhập: điều tra 3-agent → duyệt luật):** cần passcode trong `.env.local`/Vercel env — Claude không nhập mật khẩu trên production. Team Lead tự chạy 1 lượt trước khi nộp.
- `/ops` vẫn dùng tiêu đề tab mặc định (trang client, chưa có `layout.tsx` metadata) — sửa nhỏ, cần deploy lại.
- `DESIGN.md` (Impeccable documenter) + finish review chưa làm.
- Giá trị khoá sandbox thật vẫn chứa "momo" trong `src/shared/constants.ts` + migration (chỉ che hiển thị). Đổi giá trị cần Team Lead quyết.
- Dữ liệu thử phát sinh khi chạy tour trên production (2 lượt phân tích, 1 quyết định "dừng", 1 request API v1) → dọn cùng `T-021`.

## 4. Khôi phục
Tag `pre-ui-redesign-20261127` (`f16fb51`) + deploy cũ `dpl_2gdLqJvYJfxdfPeamiGMMrTEUnL9` (Vercel: Promote/Instant Rollback).
