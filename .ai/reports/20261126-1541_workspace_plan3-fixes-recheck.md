# SESSION REPORT 20261126-1541 — Kiểm chứng bản sửa Plan 3

- **Report ID:** `20261126-1541`
- **Date (GMT+7):** `2026-11-26 15:41`
- **Author:** Codex — Lead Engineer
- **Related Handoff:** [Bàn giao lượt kiểm chứng](../handoffs/20261126-1541_workspace_plan3-fixes-recheck.md)
- **Tasks Covered:** `T-011V`, `T-007C`, `T-011C`, `T-011D`, `T-020`

## 1. Kết luận

Review `b8d572a...6c0c797` trên nhánh `feat/lane-3-ops-workspace`, gồm hai commit sửa P1/P2 của Gemini 4 Neon. Xác nhận 5 mục gốc đã đóng trong phạm vi Lane 3, 9 mục đã cải thiện nhưng còn thiếu. Giao dịch ghi audit đã nguyên tử, đồng thời lượt này phát hiện một vấn đề quyền thực thi RPC trên cấu hình grant mặc định của Supabase. **Chưa đạt cổng tích hợp để deploy công khai.** Xem [báo cáo gốc](./20261126-1453_workspace_plan3-independent-review.md).

## 2. Kết quả kiểm chứng

| Kiểm tra | Kết quả quan sát |
| --- | --- |
| `npm test` | 73/73 test, 13 suite, exit 0. |
| `npm run typecheck`, `npm run build` | Cả hai exit 0. Next.js 15.5.29. |
| `git diff --check b8d572a...6c0c797` | Exit 0. Working tree sạch trước khi ghi hồ sơ. |
| ZIP snapshot, `package-submission.ps1 -VerifyBuild` | Giải nén, `npm ci --offline`, build đều đạt. 141 file, 1009,5 KB, 0 vi phạm theo bộ kiểm tra. |
| PostgreSQL nhúng qua PGlite | Chạy `001` và `002` trên DB trong bộ nhớ. Duyệt, thu hồi, chỉ chuyển cảnh báo liên kết, từ chối duyệt lặp và rollback cả luật lẫn cảnh báo khi ghi audit lỗi đều đạt. Bộ đếm tăng 2 qua hai lần gọi. |
| Quyền RPC và Threat KB | Với quyền mặc định được mô phỏng, metadata xác nhận `authenticated` vẫn có `EXECUTE` với RPC duyệt luật. FTS theo từ khóa chạy. Khi `pg_trgm` ở schema `extensions`, nhánh tương đồng trả `42883`. |
| Chrome headless trên production build local | Đăng nhập bằng passcode QA, điều tra 9 nút, duyệt `ACTIVE`, reload vẫn thấy `CONTAINED`. Điều tra lại đưa alert về `INVESTIGATING` dù luật còn hiệu lực. Hai trang vừa viewport 360 và 390 px. Modal focus ban đầu, Tab và Escape chạy. Sau khoảng 6 giây, poll làm ô nhập mất focus. |
| HTTP local | `/api/ops/sandbox-stats` trả đúng ba trường thống kê, `/api/health` trả 200 với `mock-mode`. Playground nhận 404 từ API v1 đang chờ Lane 1. |
| `npm run eval` | Exit 1, thiếu `tests/evals/run-eval.ts`. |

PGlite được cài ở thư mục tạm và dùng PostgreSQL với role, publication và bảng Realtime mô phỏng. Gọi SQL kiểm tra nghiệp vụ trực tiếp trên DB cục bộ. Kiểm tra quyền chỉ đọc metadata. Chưa kiểm chứng PostgREST, WebSocket Realtime, trang Guardian, Supabase/Vercel Production hay DeepSeek.

## 3. Đối chiếu 14 phát hiện

| Mục gốc | Trạng thái | Kết quả |
| --- | --- | --- |
| **1 · Quyền người duyệt** | **P1 còn** | Cookie được ký, nhưng thiếu passcode vẫn cấp DEMO có cùng quyền với VERIFIED trên cùng DB. Tên audit đến từ người mở phiên. Nếu thiếu hai biến ký, production có thể dùng khóa mặc định trong mã. Yêu cầu cấu hình production và phân quyền hai chế độ. [Session guard](../../src/lib/db/ops-session.ts#L17) · [Session issuance](../../src/app/api/ops/session/route.ts#L45) |
| **2 · PII và quyền đọc alert** | **Sửa một phần** | Gỡ policy anon, mở rộng redaction và tách thống kê sandbox. Tài khoản ngắn vẫn để lộ toàn bộ phần số, preview lưu văn bản tự do và bản ghi cũ chưa được rà soát. Ghép việc che dữ liệu với việc cô lập phiên demo. [Batch scorer](../../src/lib/db/batch-scorer.ts#L31) · [Lưu preview](../../src/lib/db/batch-scorer.ts#L274) |
| **3 · Tính nguyên tử của duyệt và audit** | **Đã đóng phần giao dịch** | PostgreSQL xác nhận rollback cả luật và alert khi audit lỗi. Vấn đề quyền RPC mới ở phần 4. [Migration](../../supabase/migrations/002_ops_security_and_tx.sql#L38) |
| **4 · Policy AST** | **Sửa một phần** | AND/OR và các matcher đã có. Mẫu hợp lệ chỉ khớp luật `REQUIRE_GUARDIAN` trả 26/SAFE và bị batch loại. `BLOCK` trả 39/CAUTION. Lane 1 yêu cầu điểm tối thiểu 85 cho hiệu lực này. Cần nối chung evaluator, validator và đường quyết định. [Scorer](../../src/lib/db/batch-scorer.ts#L249) · [Ngưỡng lưu alert](../../src/app/api/ops/alerts/route.ts#L78) · [Spec Lane 1](../../docs/superpowers/specs/2026-11-25-lane-1-khanh-ai-core-spec.md#L81) |
| **5 · Guardian Broadcast** | **Sửa một phần** | Server gửi private event và cờ đọc lại. Policy nhận đòi JWT có claim `guardian_token`; snapshot chưa có đường cấp JWT hoặc subscriber đọc lại trạng thái. Lane 2 cần nối hợp đồng này hoặc dùng poll endpoint đã xác thực trong lúc chờ. [Migration](../../supabase/migrations/002_ops_security_and_tx.sql#L255) · [Guardian repo](../../src/lib/db/guardian-repo.ts#L116) |
| **6 · Containment server** | **Sửa một phần** | Sau khi duyệt lưu đúng alert và tồn tại qua reload. Điều tra lại ghi đè `CONTAINED` thành `INVESTIGATING` dù luật đang ACTIVE. Đã xác nhận qua HTTP chính thức với dữ liệu seed. [Investigation route](../../src/app/api/ops/investigate/route.ts#L53) |
| **7 · Nguồn số đo** | **Sửa một phần** | Header đã gắn nhãn seed, trace đã ghi mô phỏng. Drawer còn trình bày seed như benchmark và dùng 100% với chỉ số chống prompt injection bị thiếu. [Drawer](../../src/components/ops/ActivePoliciesDrawer.tsx#L42) · [Lưu eval](../../src/lib/db/eval-runs-repo.ts#L48) |
| **8 · CSV** | **Sửa một phần** | Quote chưa đóng và số tiền dạng chữ bị từ chối. Parser còn biến `1.5` thành 15, `1..000` thành 1000, xóa quote sai vị trí và báo lệch dòng sau record nhiều dòng hoặc dòng trống. Đã xác nhận bằng parser local. [CSV parser](../../src/lib/db/csv-parser.ts#L164) · [Số dòng](../../src/lib/db/csv-parser.ts#L247) |
| **9 · Bộ đếm sandbox** | **Đã đóng ở repo** | RPC tăng một lệnh UPDATE. Hai lần gọi trong DB cục bộ tăng đúng 2. Quota/live endpoint chờ Lane 1. [RPC](../../supabase/migrations/002_ops_security_and_tx.sql#L163) |
| **10 · ZIP có build verify** | **Đã đóng** | Cờ `-VerifyBuild` chạy clean install/build thành công. Dùng cờ này khi xác minh bản nộp. [Packager](../../scripts/package-submission.ps1#L189) |
| **11 · Navbar tràn mobile** | **Đã đóng** | Chrome đo chiều rộng nội dung bằng chiều rộng viewport trên cả hai trang ở 360, 390, 768 và desktop. Điều phối phần thay đổi Shared với các lane trước khi merge. [Navbar](../../src/components/shared/Navbar.tsx#L30) |
| **12 · Bàn phím trong dialog** | **Sửa một phần** | Initial focus, Tab, Escape và focus restore đạt. Poll chạy lại effect vì callback đóng đổi identity, làm mất focus đang nhập. Chrome xác nhận. [Ops callbacks](../../src/app/(ops)/ops/page.tsx#L549) · [Focus hook](../../src/components/ops/useDialogA11y.ts#L90) |
| **13 · FTS và trigram** | **Sửa một phần** | FTS khớp biểu thức chỉ mục. Hàm đặt `search_path = public` nên fallback lỗi nếu `pg_trgm` ở `extensions`. Điều kiện similarity đặt cùng OR cũng chưa khớp chỉ mục GIN hiện có. Xác định schema extension trong migration và kiểm tra kế hoạch truy vấn. [Migration](../../supabase/migrations/002_ops_security_and_tx.sql#L200) |
| **14 · Khai báo README** | **Đã đóng** | Có plugin React, Gemini Pro reviewer, CSV mẫu và diễn tập tổng hợp. [README](../../README.md#L83) |

## 4. Phát hiện phát sinh từ bản sửa

1. **[P1] RPC duyệt luật chưa giới hạn quyền thực thi theo role.** Hàm `SECURITY DEFINER` chỉ thu hồi quyền từ `PUBLIC` và `anon`. Supabase có thể cấp quyền trực tiếp cho `authenticated` theo default grants. Kiểm tra ACL trên PostgreSQL với cấu hình đó cho thấy quyền của `authenticated` còn hiệu lực. Thu hồi quyền trực tiếp và cấp rõ cho role server được phép. Đối chiếu metadata cho cả ba RPC trước khi rollout. [Migration](../../supabase/migrations/002_ops_security_and_tx.sql#L159) · [Quyền mặc định của Supabase](https://supabase.com/kb/troubleshooting/custom-role-inherits-privileges-that-were-not-explicitly-granted-ddaa1c)
2. **[P2] Cảnh báo mới có thể chờ đến kỳ poll 6 giây.** Sau khi bỏ SELECT anon, web chỉ đăng ký Realtime cho `policy_rules`. Badge hiển thị kết nối nhưng cập nhật alert dựa vào poll. Lane 3 cam kết cảnh báo từ Consumer xuất hiện dưới 2 giây. Giữ quyền tối thiểu và nối thông báo alert có xác thực, hoặc chốt SLA khác với đội. [Ops refresh](../../src/app/(ops)/ops/page.tsx#L133) · [Acceptance Lane 3](../../docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md#L118)

## 5. Tuân thủ và tiến độ

- Hoàn thành `T-011V`. `T-011C` và `T-011D` còn bản sửa và kiểm thử tích hợp. `T-007C` và `T-014` chờ môi trường production. `T-020` xác minh được công cụ đóng gói trên snapshot này.
- Lượt review dùng PGlite và Chrome headless trong thư mục tạm. Không thêm dependency, dữ liệu, tài sản hay công cụ AI vào sản phẩm. Codex đã được khai báo trong README.
- Repo code được review tại `6c0c797`. Commit bàn giao ghi hồ sơ điều phối.
