# SESSION REPORT 20261126-1615 — Kiểm chứng lại bản sửa Plan 3

- **Report ID:** `20261126-1615`
- **Date (GMT+7):** `2026-11-26 16:15`
- **Author:** Codex — Lead Engineer
- **Related Handoff:** [Bàn giao](../handoffs/20261126-1615_workspace_plan3-final-recheck.md)
- **Tasks Covered:** `T-011X`, `T-011C`, `T-011D`, `T-007C`, `T-020`

## 1. Kết luận

Đã kiểm chứng `b240f53...b03dca7` trên `feat/lane-3-ops-workspace` theo [báo cáo trước](./20261126-1541_workspace_plan3-fixes-recheck.md). Quyền RPC, sàn điểm AST, focus khi cập nhật và tìm kiếm với `pg_trgm` ở schema `extensions` đạt. Luồng alert nội bộ và containment tuần tự cũng đạt trên Chrome. Cổng deploy công khai vẫn còn điều kiện về phân quyền demo, PII, Realtime Supabase và tính đúng đắn của dữ liệu CSV.

## 2. Kiểm chứng trực tiếp

| Kiểm tra | Kết quả |
| --- | --- |
| Vitest, TypeScript, production build, diff | 85/85 trên 14 suite. `npm run typecheck`, `npm run build` và `git diff --check b240f53...b03dca7` đều exit 0. |
| `package-submission.ps1 -VerifyBuild` | Snapshot ZIP 148 file, 1035,2 KB, 0 vi phạm theo script. Giải nén, `npm ci --offline` và build đạt. |
| PostgreSQL local qua PGlite | Áp dụng `001` và `002` với ACL mặc định mô phỏng. Cả ba RPC có `EXECUTE` với `service_role`, từ chối quyền với `anon` và `authenticated`. Gọi duyệt thực tế bằng `service_role` ghi đúng audit/alert. FTS và trường hợp gõ sai qua `pg_trgm` trong schema `extensions` đều có kết quả. Eval mới thiếu phép đo lưu NULL. |
| Chrome production build local | Phiên VERIFIED hợp lệ. Alert tổng hợp xuất hiện sau 220 ms từ lúc gửi import trong cùng tiến trình. Focus ở ô nhập khi danh sách cập nhật. Tab, Escape và phục hồi focus đạt. Duyệt cảnh báo mẫu và giữ `CONTAINED` sau reload lẫn điều tra lại tuần tự. Cả hai trang không tràn ở 360/390 px. |
| Batch/CSV chức năng | `REQUIRE_GUARDIAN` 85, `BLOCK` 90 cho cùng fixture. Parser từ chối `1.5` và `1..000`, báo đúng dòng vật lý 5. Còn chấp nhận `1,000` thiếu quote thành 1 VND và nhóm khoảng trắng sai thành số khác. |
| Tích hợp API và eval | Health 200 `mock-mode`. API v1 chưa có nên Playground hiển thị 404 đã giải thích. `npm run eval` exit 1 vì thiếu runner `tests/evals/run-eval.ts`. |

PGlite là PostgreSQL nhúng trong bộ nhớ. Bảng Realtime, publication và role được dựng cục bộ cho migration. Trình duyệt chạy dữ liệu tổng hợp ở chế độ repo in-memory. Số đo 220 ms thuộc một lần cập nhật trên cùng tiến trình. Chưa kiểm tra Supabase/Vercel live, Realtime qua nhiều instance, DeepSeek, Guardian UI hoặc thiết bị thật.

## 3. Phát hiện còn mở

1. **[P1] Phiên DEMO trên live DB vẫn dùng chung quyền và dữ liệu.** Mặc định server đã chặn việc cấp DEMO trên Supabase nếu thiếu passcode và tắt opt-in. Khi bật opt-in, route đọc/ghi alert và duyệt vẫn dùng repo chung. Kiểm tra hiện có chỉ chặn thu hồi luật đã được VERIFIED ký. Guard cũng chưa kiểm lại chính sách DEMO cho cookie đã được cấp khi cờ thay đổi. Cô lập demo, hoặc từ chối phiên DEMO ở mọi route dùng live data. [Session issuance](../../src/app/api/ops/session/route.ts#L58) · [Guard](../../src/lib/db/ops-session.ts#L181) · [Policy service](../../src/lib/db/ops-policy-service.ts#L98)
2. **[P1] Read/write sanitization còn sót PII.** Tài khoản một chữ số giữ nguyên chữ số đó. Dạng legacy có `***` được tin là đã che dù bản formatter cũ giữ trọn số ngắn. Preview bỏ qua giá trị đã biết nếu ngắn hơn 6 ký tự, còn trường evidence trong `signals_json` đi qua repo nguyên dạng. Giảm dữ liệu được ghi và trả về, đồng bộ redactor với Lane 1 và xác định cách xử lý các bản ghi cũ trước khi nhận dữ liệu thật. [Masking và preview](../../src/lib/db/batch-scorer.ts#L31) · [Lưu signals](../../src/lib/db/alerts-repo.ts#L125)
3. **[P2] Trạng thái SSE không phản ánh upstream Supabase.** Server gửi `connected` trước khi Supabase xác nhận đăng ký và bỏ qua lỗi subscription. Client tắt fallback khi HTTP SSE mở, nên lỗi upstream có thể làm hàng đợi stale dù UI báo live. Client cũng chưa tải lại snapshot sau reconnect. Dùng trạng thái upstream để chọn fallback và tải lại một lần sau khi kết nối lại. Đây là phần chưa đạt tiêu chí dưới 2 giây qua production. [SSE route](../../src/app/api/ops/alerts/stream/route.ts#L51) · [Client fallback](../../src/app/(ops)/ops/page.tsx#L139)
4. **[P2] Hai tab có thể đụng cùng channel Realtime.** Realtime SDK đã khóa trong repo dùng lại channel cùng topic. Hai request cùng cookie trên một instance dùng chung chủ đề theo SID, rồi route thử thêm callback vào channel đang join, bị SDK từ chối. Dùng chủ đề riêng theo stream hoặc bridge dùng chung theo instance với đăng ký/hủy listener riêng. [Channel theo SID](../../src/app/api/ops/alerts/stream/route.ts#L67) · [Client dùng chung](../../src/lib/db/supabase-server.ts#L14)
5. **[P2] CSV vẫn có thể âm thầm ghi sai số tiền.** Một dòng nhiều ô hơn tiêu đề được nhận, ô dư bị bỏ qua. Dạng có khoảng trắng sai cũng được ghép thành số trước khi validate. Kiểm tra số cột và quy tắc phân nhóm trước khi chuyển thành số. [Amount parser](../../src/lib/db/csv-parser.ts#L211) · [Row mapping](../../src/lib/db/csv-parser.ts#L299)
6. **[P2] Điều tra và duyệt đồng thời có thể ghi đè `CONTAINED`.** Điều tra kiểm tra `NEW` trước khi gọi repo. Lệnh ghi chỉ lọc ID, nên một luồng duyệt khác có thể đặt `CONTAINED` giữa hai bước rồi bị ghi đè. Ràng buộc trạng thái cũ trong chính câu lệnh cập nhật. [Investigate](../../src/app/api/ops/investigate/route.ts#L53) · [Repo](../../src/lib/db/alerts-repo.ts#L194)
7. **[P2] Seed eval vẫn chứa giá trị 100% dựng sẵn.** Migration và repo xử lý đúng phép đo bị thiếu cho lần chạy mới. Hai nguồn seed vẫn điền 1.0 và drawer vẫn render số đó dưới nhãn `SEED PRE-RUN`. Ẩn phép đo này cho baseline tổng hợp hoặc ghi NULL trong nguồn seed tương ứng. [Drawer](../../src/components/ops/ActivePoliciesDrawer.tsx#L42) · [SQL seed](../../supabase/migrations/001_init.sql#L254)

## 4. Phụ thuộc tích hợp

- Lane 1 còn API v1, benchmark và evaluator/redactor dùng chung. Sàn điểm đã xác nhận trong batch scorer Lane 3.
- Lane 2 đã có helper tạo JWT ở Lane 3. Vẫn cần endpoint xác minh token và hạn dùng trước khi cấp JWT, subscriber private và đọc quyết định cuối từ máy chủ.
- Test trên fresh DB đạt. Nếu một môi trường đã ghi nhận bản `002` cũ, cần migration tiến tới riêng để tải các thay đổi ACL và FTS. Snapshot này chưa kết nối DB đích.
- `T-011X` hoàn thành. `T-011C/D` còn xử lý các phát hiện. `T-014` chưa có bằng chứng production. Tài liệu review được commit trên nhánh Lane 3. Lượt này dùng lại PGlite, Chrome và dữ liệu kiểm tra tạm, không thêm dependency, dữ liệu hay mô hình vào sản phẩm.
