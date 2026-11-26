# SESSION REPORT 20261126-1453 — Rà soát độc lập Plan 3

- **Report ID:** `20261126-1453`
- **Date (GMT+7):** `2026-11-26 14:53`
- **Author:** Codex — Lead Engineer
- **Related Handoff:** [Bàn giao review Plan 3](../handoffs/20261126-1453_workspace_plan3-independent-review.md)
- **Tasks Covered:** `T-011R`, `T-007C`, `T-011C`, `T-011D`, `T-012B`, `T-020`

## 1. Kết luận

**Chưa đạt điều kiện tích hợp để deploy công khai.** Nhánh `feat/lane-3-ops-workspace` tại `5471652` build được, 51 test hiện có đạt và các giao diện Lane 3 chạy với dữ liệu mẫu. Cần xử lý quyền ghi luật, audit, che dữ liệu cá nhân, Guardian Broadcast và ngữ nghĩa AST trước khi nhận dữ liệu thật hoặc nối vòng lặp Consumer–Ops.

Phạm vi gồm cây dự án ở `5471652` (128 tệp tracked), diff tám commit từ `0a1bf04`, mã nền dùng chung, migration, cấu hình, kiểm thử, quy ước, spec, plan và hồ sơ bàn giao. Hai lượt đọc độc lập đối chiếu quy ước repo và yêu cầu Plan 3. Review xét trường hợp nhiều giám khảo dùng đồng thời trên cùng deployment và DB.

## 2. Kiểm chứng trực tiếp

| Kiểm tra | Quan sát |
| --- | --- |
| `npm test` | 51/51 qua trên 11 file. Suite dùng bộ nhớ, mô phỏng client Supabase và kiểm tra SQL dạng văn bản. |
| `npm run typecheck`, `npm run build` | Cả hai thoát mã 0. Build Next.js 15.5.29 liệt kê `/ops`, `/developers`, `/api/health` và bốn API Ops. |
| HTTP trên bản build production local | Hai trang, API đọc alerts/policies và health trả 200. Health trả `db: "mock-mode"`. Điều tra alert seed trả ba `agent_step`, một `result`, chín nút đồ thị và luật `DRAFT_BY_AI`. |
| Chrome headless | Vào vai Analyst #01, mở modal CSV, điều tra và render đồ thị thành công. Playground hiển thị 404 của Lane 1 và mở được contract preview. Không có exception JavaScript trong lượt hoàn chỉnh. Lỗi mobile và bàn phím ở mục 11–12. |
| ZIP từ `git archive 5471652` | Packager báo 127 file, 963 KB, 0 vi phạm theo bộ kiểm tra hiện tại. Giải nén độc lập, chạy `npm ci --offline --no-audit --no-fund` rồi `npm run build`, cả hai thoát mã 0. |
| `npm run eval` | Thoát mã 1 với `ERR_MODULE_NOT_FOUND`. Snapshot thiếu `tests/evals/run-eval.ts`. |
| `git diff --check 0a1bf04...5471652` | Thoát mã 0. Working tree sạch trước khi ghi hồ sơ review. |

Sandbox chặn esbuild đọc đường dẫn ở lần đầu. Kết quả trong bảng lấy từ lần chạy lại ngoài sandbox. Lượt cài từ bản giải nén dùng cache npm.

## 3. Phát hiện theo mức độ

1. **[P1] Quyền thao tác Ops do trình duyệt tự khai.** Route duyệt/thu hồi nhận tên từ body rồi ghi thành hành động của con người. `sessionStorage` chỉ phục vụ UI. Các route ghi alert, điều tra và diễn tập cũng thiếu kiểm tra quyền phía server trong khi dùng chung kho dữ liệu. Xác minh phiên/quyền tại các route ghi, lấy danh tính từ phiên đã xác minh và giữ demo một chạm trong dữ liệu cô lập. [Policy route](../../src/app/api/ops/policies/route.ts#L28) · [Ops session](../../src/app/(ops)/ops/page.tsx#L84) · [Bất biến Plan 3](../../docs/superpowers/plans/2026-11-25-plan-3-lane-3-ops-workspace-and-deliverables.md#L16)
2. **[P1] Bản xem trước CSV có thể lưu và trả ra dữ liệu cá nhân.** Bộ che chỉ bắt email và một số chuỗi chữ số liền nhau. Tin nhắn có thể chứa số tài khoản dài hoặc số điện thoại định dạng theo nhóm. Bản xem trước được lưu vào `scam_alerts`, bảng cho anon đọc. Trang Developer còn gọi GET alerts để lấy số lượt sandbox. Dùng bộ che PII chung, giảm dữ liệu lưu, giới hạn quyền đọc alert và trả thống kê sandbox qua endpoint chỉ chứa thống kê. [Batch scorer](../../src/lib/db/batch-scorer.ts#L49) · [RLS](../../supabase/migrations/001_init.sql#L142) · [Developer portal](../../src/app/(developers)/developers/page.tsx#L18)
3. **[P1] Luật có thể có hiệu lực dù ghi audit thất bại.** Approve và revoke lưu trạng thái trước rồi ghi audit bằng lệnh riêng. Lỗi ở bước sau trả 500 dù luật đã đổi và Realtime có thể đã phát. Đưa chuyển trạng thái có điều kiện và audit vào cùng giao dịch DB. Kiểm thử rollback, gửi lại và hai thao tác đồng thời. [Policy service](../../src/lib/db/ops-policy-service.ts#L41) · [Duyệt và ghi audit](../../src/lib/db/ops-policy-service.ts#L82)
4. **[P1] Batch áp dụng sai ngữ nghĩa Policy AST.** Scorer dùng `OR` giữa các trường nhận diện và bỏ qua `bankSuffixPatterns`/`imageHashes`. Spec yêu cầu `AND` giữa các trường và `OR` giữa các giá trị trong cùng mảng. Cùng giao dịch có thể bị gắn cờ ở Ops do khớp một phần, trong khi Consumer dự kiến cho qua. Nối evaluator, validator và bộ lọc xác định dùng chung của Lane 1. [Scorer](../../src/lib/db/batch-scorer.ts#L199) · [Spec Lane 1](../../docs/superpowers/specs/2026-11-25-lane-1-khanh-ai-core-spec.md#L81)
5. **[P1] Guardian Broadcast thiếu quyền phát/nhận theo phiên.** Repo mở channel mặc định, chưa đặt `private: true` hoặc quyền Realtime tương ứng. Khi public channels được bật, tên kênh theo token chưa xác thực được nguồn sự kiện. Khi chặn public channels, lời gọi hiện tại sẽ không join được. Dùng kênh có quyền riêng hoặc dùng sự kiện để kích hoạt đọc lại trạng thái đã xác thực từ server. [Guardian repo](../../src/lib/db/guardian-repo.ts#L44) · [Supabase Realtime Authorization](https://supabase.com/docs/guides/realtime/authorization) · [Realtime Settings](https://supabase.com/docs/guides/realtime/settings)
6. **[P2] Trạng thái chứa sự cố chỉ đổi trong UI.** Callback gắn `CONTAINED` lên cảnh báo đang chọn mà không kiểm tra luật thuộc hồ sơ đó. DB vẫn giữ `INVESTIGATING`, nên refresh hoặc tab khác có thể thấy trạng thái cũ. Xác định alert từ hồ sơ của policy và lưu trạng thái trên server. [Ops page](../../src/app/(ops)/ops/page.tsx#L225) · [Investigation route](../../src/app/api/ops/investigate/route.ts#L49)
7. **[P2] Số liệu mẫu và trace mô phỏng dễ bị hiểu là kết quả đo.** Header dùng fallback hoặc seed `Pre-Run`. Panel tự điền dự báo khi thiếu dữ liệu. Correlator gắn nhãn model và điền 0 ca chặn nhầm dù chưa đánh giá. Hiển thị nguồn benchmark, trạng thái chưa đo và nhãn mô phỏng cho trace. [Ops metrics](../../src/app/(ops)/ops/page.tsx#L315) · [Seed benchmark](../../supabase/migrations/001_init.sql#L253) · [Policy panel](../../src/components/ops/PolicyApprovalPanel.tsx#L79) · [Correlator](../../src/lib/db/ops-investigation-service.ts#L172)
8. **[P2] CSV lỗi được chấp nhận và làm sai dữ liệu.** Đã xác nhận bằng mẫu vô hại. Dấu ngoặc kép thiếu ở cuối gộp hai dòng thành một. Số tiền không hợp lệ bị bỏ qua. Báo lỗi theo dòng khi quote hoặc ô số sai định dạng. [CSV parser](../../src/lib/db/csv-parser.ts#L107) · [Chuyển số tiền](../../src/lib/db/csv-parser.ts#L152)
9. **[P2] Bộ đếm sandbox có thể thiếu lượt gọi.** Hai request đồng thời có thể đọc cùng một giá trị rồi cùng ghi +1. Tăng đếm nguyên tử ở DB và hiển thị quota thực khi Lane 1 cung cấp kết quả. [API keys repo](../../src/lib/db/api-keys-repo.ts#L19) · [Playground](../../src/components/developers/LiveApiPlayground.tsx#L70)
10. **[P2] `-VerifyExtract` chỉ kiểm tra tên file.** Script báo đã xác minh khi thấy ba tệp. Spec yêu cầu clean install và build. ZIP của snapshot đã build được bằng hai lệnh chạy thủ công. Ghép hai lệnh vào chế độ verify hoặc vào job đóng gói bản nộp. [Packager](../../scripts/package-submission.ps1#L187) · [Spec Lane 3](../../docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md#L107)
11. **[P2] Điều hướng chung làm tràn giao diện mobile.** Chrome mô phỏng viewport 390 px và đo `scrollWidth = 511` trên cả hai trang. Nav có nhãn không xuống dòng và logo không co. Sửa ở Navbar qua quy trình Shared. [Navbar](../../src/components/shared/Navbar.tsx#L30)
12. **[P2] Dialog tải lô và drawer thiếu xử lý bàn phím.** Chrome xác nhận focus vẫn nằm bên ngoài dialog tải lô và Escape không đóng. Drawer dùng cùng kiểu overlay với `aria-modal` và thiếu xử lý focus. Đưa focus vào dialog, giới hạn Tab, hỗ trợ Escape và trả focus khi đóng. [Upload dialog](../../src/components/ops/BatchUploadModal.tsx#L106) · [Policies drawer](../../src/components/ops/ActivePoliciesDrawer.tsx#L78)
13. **[P2] Threat KB chưa dùng chỉ mục theo thiết kế.** Repo dùng FTS chỉ trên `pattern_text` trong khi migration đánh chỉ mục trên `title || ' ' || pattern_text`. Fallback tải toàn bộ KB và đếm substring, chưa chạy tương đồng `pg_trgm`. Dùng cùng biểu thức tìm kiếm cho truy vấn và chỉ mục, thêm tra cứu tương đồng khi FTS không khớp. [Patterns repo](../../src/lib/db/patterns-repo.ts#L38) · [Migration](../../supabase/migrations/001_init.sql#L91) · [Supabase Full Text Search](https://supabase.com/docs/guides/database/full-text-search)
14. **[P2] README còn thiếu khai báo từ phiên Plan 3.** Handoff ghi nhận Gemini Pro reviewer, mẫu CSV và các kịch bản diễn tập. Bảng khai báo chưa nêu cụ thể các mục này. Bổ sung trước khi đóng gói nộp. [README](../../README.md#L89) · [Handoff Plan 3](../handoffs/20261126-0045_workspace_plan3-complete.md#L55)

## 4. Đối chiếu Plan 3

| Hạng mục | Mức kiểm chứng |
| --- | --- |
| 1 — Tầng lưu trữ | Tám repo và fallback đã có. Guardian, đếm lượt gọi và KB cần xử lý. Supabase thật đang chờ cấu hình. |
| 2 — Ops APIs | SSE với dữ liệu seed đạt. Batch, duyệt và audit còn các phát hiện cần xử lý. |
| 3 — Health/Cron | Health local trả `mock-mode` đúng thiết kế. Cron cấu hình hằng ngày. DB, Realtime và Cron trên Vercel cần kiểm chứng ở Phase 4. |
| 4 — Ops UI | Hàng đợi mẫu, upload modal và graph chạy trên Chrome. Còn trạng thái containment, nguồn số đo, tràn ngang và bàn phím. |
| 5 — Developers | Trang tải, giải thích 404 và xem được contract preview. Live API v1 cần Lane 1. |
| 6 — Đóng gói và bài nộp | ZIP đã được build thử. Dàn ý 10 trang và kịch bản 02:45 đã có. PDF, MP4, Guide và demo HTTPS còn chờ tích hợp/sản xuất. |

Tại snapshot, `/`, `/guardian/[token]` và `POST /api/v1/shield/check` trả 404. Đây là phụ thuộc Lane 1/2 đã ghi từ bàn giao trước. Chưa kiểm thử Supabase/Vercel/DeepSeek thực tế, browser chỉ mô phỏng mobile. Cần chạy vòng Consumer → Ops → duyệt luật → Consumer/API v1 với dữ liệu tổng hợp trước khi dùng số đo để nộp.

## 5. Tuân thủ và bàn giao

- Không thêm thư viện, tài sản, mô hình hay dữ liệu vào sản phẩm trong lượt review. Codex đã có trong README. Các mục còn thiếu từ phiên trước nằm ở phát hiện 14.
- Hoàn thành `T-011R`. Các việc xử lý `T-011C`, `T-011D` tiếp tục trên Lane 3. `T-007C` và `T-014` cần môi trường Supabase/Vercel và vòng tích hợp.
- Hồ sơ review và cập nhật tracker được ghi trên nhánh Lane 3. Snapshot mã sản phẩm được review là `5471652`.
