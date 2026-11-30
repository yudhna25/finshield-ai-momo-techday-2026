# SESSION REPORT — Rà soát mục hoãn, Supabase 004 + seed, deploy production, smoke T-016

- Ngày (GMT+7): 30/11/2026, 15:05–15:30.
- Người làm: Claude (Opus 5.5) — Orchestrator (ROSTER #22–#23). Làm trực tiếp, không gọi agent.
- Team Lead duyệt trong chat: "làm 1, 2, 3" (1 = rà soát cuối, 2 = migration 004 + seed trên Supabase thật, 3 = push + deploy + kiểm tra production). Bước 4 (Slide/Video/Guide) để lại theo yêu cầu.
- Handoff: `.ai/handoffs/20261130-1530_orchestrator_triage-migration-deploy.md`.

## 1. Kết quả

| Bước | Trạng thái | Bằng chứng |
| :--- | :--- | :--- |
| Merge sửa QA | DONE | main `b663027` (`--no-ff` nhánh `codex/ui-qa-fixes-20261130`); typecheck, 88 file/1088 test, build PASS trên main |
| 1. Rà soát mục hoãn | DONE (phần sửa nhanh) | main `f2d55eb`; 1088/1088 test (tuần tự), typecheck, build PASS |
| 2. Supabase 004 + seed | DONE | project `finshield-ai` (`pjscvadqfzdqjjfhqpjk`, ap-southeast-1); migration `004_community` áp dụng thành công; 12/12 bài mẫu; kiểm tra quyền đạt |
| 3. Push + deploy | DONE | `git push origin main` (`aeb6b5c..f2d55eb`, repo PRIVATE); production **`dpl_9tWZx9cM5ZdiA57S4aChVzs8snse`** @ `f2d55eb`, alias `finshield-ai-phi.vercel.app`; bản trước để rollback: `dpl_ByagQuCzxx5tqmx2W7ec7W5EhrLk` @ `d03af16` |
| T-016 smoke | PARTIAL PASS (chỉ đọc) | xem §4; các bước cần đăng nhập ops / ghi dữ liệu / điện thoại thật còn chờ Team Lead |

## 2. Bước 1 — mục hoãn đã sửa (`f2d55eb`)

- **R2-3** (`src/app/(consumer)/bai/[id]/page.tsx`): phản hồi Đồng tình về muộn không còn ghi đè số mới hơn (lấy `Math.max`). Khi lỗi/trùng thì chỉ hoàn tác +1 lạc quan của chính lượt bấm, nếu chưa bị lần tải mới thay.
- **T12 M1 nudge** (`src/components/assistant/AssistantFab.tsx`): nếu đến giờ gợi ý mà tab đang ẩn hoặc có hộp thoại khác mở thì hẹn lại vòng sau, thay vì dừng hẳn cả phiên.
- **Ô nhập trang Kiểm tra** (`UniversalShieldBox.tsx`): ô dán tin 15 → 16px; ô số tiền/tên/số tài khoản 13.5px/42px → 16px/48px (tránh iPhone tự phóng to khi chạm); nhãn 11.5 → 14px; nút "Sắp chuyển tiền?" 13.5 → 16px. Đây là mục T5 a11y hoãn từ trước.
- **Ngăn nhờ người thân, trạng thái sau khi gửi** (`GuardianCoSignDrawer.tsx`): mọi lời báo/trạng thái còn 13–15.5px lên 16px.

Các mục hoãn còn lại trong `final-review-deferred.md` (chủ yếu Minor về test dạng đọc chuỗi nguồn, dữ liệu nguồn quyên góp, che tên/địa chỉ nhiều chữ, cảnh báo stderr) **chưa xử lý**, để cho đợt review tổng cuối bằng model mạnh nhất mà Team Lead đã lên kế hoạch.

## 3. Bước 2 — Supabase

- Trước khi chạy: 9 bảng cũ, chưa có bảng cộng đồng; `audit_logs` chỉ có CHECK `actor` (giá trị `HUMAN_ANALYST` hợp lệ cho RPC kiểm duyệt). `list_migrations` rỗng vì 001–003 trước đây chạy qua SQL Editor.
- Áp dụng đúng nội dung `supabase/migrations/004_community.sql` (bỏ hai dòng `BEGIN`/`COMMIT` vì `apply_migration` tự bọc transaction). Kết quả: thành công.
- Seed: sinh offline bằng `scripts/prepare-community-seed.ts`, đã đọc lại cả 12 lệnh INSERT (tình huống hư cấu, tên miền `.example`, tài khoản che `***10xx`, `is_seed=true`, UUID cố định `ad048000-…`, `ON CONFLICT DO NOTHING`). Kết quả `expected_twelve = 12`.
- Kiểm tra quyền (`supabase/verify/community-checks.sql`): 4 bảng bật RLS; `anon`/`authenticated` không SELECT trực tiếp; 7 hàm `community_*` chỉ `postgres`/`service_role` được EXECUTE.
- Security advisor: không có cảnh báo mới từ 004. Còn các mục có từ trước: RLS không policy (cố ý, chỉ service_role truy cập), `pg_trgm` ở schema public, hàm `public.rls_auto_enable()` SECURITY DEFINER mà anon gọi được (không phải của dự án này viết; Team Lead nên xem xét thu hồi EXECUTE).

## 4. Bước 3 — Smoke production (`https://finshield-ai-phi.vercel.app`, `dpl_9tWZx9…`)

| Mục | Kết quả |
| :--- | :--- |
| Health | `{"status":"ok","db":"ok","dbMode":"supabase","activePoliciesCount":4,"warnings":[]}` |
| Trang | `/`, `/kiem-tra`, `/tu-ve`, `/toi`, `/ops`, `/story`, `/trust`, `/developers`, `/status`, `/bai/<seed>` đều 200 |
| Bảo vệ ops | `GET /api/ops/community`, `GET ?postId=`, `POST /api/ops/community/<id>` không cookie → 401 |
| Bảng tin 375px | 12 bài từ Supabase, 12 nhãn "Bài mẫu", thanh dưới 4 mục + Quét QR, nút trợ lý có, không tràn ngang |
| Trợ lý 375px | "Tôi vừa bị lừa": đầu câu trả lời cách đỉnh khung 16px, không ở đáy, thẻ "Lỡ bị lừa…" hiện |
| Kiểm tra 375px | Tin lừa mẫu → "Dừng lại." 95/100 Rất nguy hiểm (gọi AI thật một lượt); ô nhập 16px; nút báo chuyên viên/nhờ người thân/tiếp tục chuyển 16px; không tràn ngang |
| Chi tiết bài 375px | Tiêu đề, nhãn Bài mẫu, Đồng tình 1240, ô bình luận; không tràn ngang |
| Tự vệ 375px | Kế hoạch "Lỡ bị lừa" đứng trước phần Nhận biết; không tràn ngang |
| Trang chủ / ops 1366px | Thanh bên trái, bảng tin 2 cột thẻ; `/ops` hiện ô mã chuyên viên, 5 tab; không tràn ngang |
| Lỗi runtime Vercel | 1 giờ qua: không có |

**Chưa làm trên production (cần Team Lead):**

- Bước cần đăng nhập ops: duyệt/xác minh/ẩn bài, tìm lại bài theo mã (QA-U2), nhật ký kiểm toán. Mã chuyên viên production là bí mật nên Claude không nhập.
- Bước ghi dữ liệu thật: đăng cảnh báo, bấm Đồng tình, bình luận, tóm tắt AI khi đủ 5 bình luận. Tôi cố ý không ghi vào DB production để không phải dọn dữ liệu thử.
- Điện thoại thật qua HTTPS: camera quét QR, chế độ Dễ đọc.

## 5. Tuân thủ

Không thêm thư viện/dữ liệu/mô hình. Repo vẫn PRIVATE. Không in hay ghi bí mật nào. Deploy theo đúng quy tắc của dự án (chủ động qua Vercel API từ `main` sau khi test/build xanh). Không xóa dữ liệu production.
