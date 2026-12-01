# FinShield AI — Khôi phục quyền quản trị khẩn cấp

**Phụ trách:** Khanh (Lane 1) chuẩn bị quy trình và tiêu chí kiểm tra. Team Lead (Lane 3) xác nhận quyền và cấu hình GitHub, Vercel, Supabase trước khi diễn tập.

Ý tưởng “ngôi nhà với ống khói” tương ứng với quyền khôi phục khẩn cấp (*break-glass*) ở bảng điều khiển của nhà cung cấp. Cơ chế này hỗ trợ tiêu chí phản ứng với sự cố trong chủ đề An ninh mạng. VietQR và URL/APK vẫn là luồng kiểm tra lừa đảo của sản phẩm. Quy trình phục hồi dùng bảng điều khiển chính thức, có xác thực độc lập và ghi nhận mỗi lần sử dụng.

## Chuẩn bị trước sự cố

| Thành phần | Việc cần xác minh trước khi đưa vào sử dụng |
| --- | --- |
| GitHub private repo | Xác nhận ai thực sự có quyền khôi phục quyền truy cập repo. Bật passkey bảo mật trên tài khoản có quyền phù hợp, xác nhận phương thức phục hồi dự phòng và giữ quyền repo ở chế độ private. |
| Vercel | Kiểm tra tài khoản có quyền với đúng project, deployment, biến môi trường và domain. Thiết lập WebAuthn và mã khôi phục theo khả năng của tài khoản. Kiểm tra phương án vào Vercel khi tài khoản GitHub chính không truy cập được. |
| Supabase | Xác nhận quyền với đúng project, bật MFA và chuẩn bị mã khôi phục lưu ngoại tuyến. Kiểm tra tùy chọn đăng nhập dự phòng nếu đăng nhập chính qua OAuth. |
| Ba khóa USB | Một khóa thường dùng và hai khóa dự phòng để ở các nơi khác nhau. Đăng ký và thử từng khóa ở dịch vụ hỗ trợ. Ba khóa cung cấp dự phòng. Việc xác nhận hai người khi khôi phục do đội ghi nhận trong quy trình. |
| Liên lạc | Chốt người giữ quyền chính, người dự phòng và kênh liên lạc của đội hoạt động độc lập với FinShield. Cất thông tin phục hồi ngoài repo. |

## Khi mất quyền hoặc nghi bị chiếm tài khoản

1. Mở ghi nhận sự cố trên kênh độc lập. Ghi thời điểm GMT+7, hệ thống bị ảnh hưởng, người xử lý và người xác nhận. Dùng phương thức dự phòng đã thử để vào đúng tài khoản hoặc tổ chức.
2. Xác định tài khoản, phiên, token, cấu hình hoặc deployment bị ảnh hưởng. Bảo toàn log có sẵn. Thu hồi quyền hoặc token bị ảnh hưởng bằng công cụ chính thức. Cô lập API hoặc deployment bị ảnh hưởng khi cần, đồng thời theo dõi khả năng truy cập bản demo. Chỉ cân nhắc giới hạn IP sau khi có bằng chứng và phạm vi rõ ràng.
3. Khi một bí mật có khả năng bị lộ, thay key theo phạm vi sự cố. Cập nhật ứng dụng dùng key mới, xác minh đường dẫn phân tích hoạt động và thu hồi key cũ theo trình tự hỗ trợ của nhà cung cấp. Nếu key đang bị lạm dụng, ưu tiên thu hồi và ghi nhận ảnh hưởng. Với khóa HMAC, kiểm tra ảnh hưởng đến việc đối chiếu hash đã lưu trước khi thay.
4. Khôi phục quyền theo vai trò, xác minh quyền repo vẫn private, kiểm tra bản deploy và tái kiểm luồng VietQR/URL bằng dữ liệu tổng hợp. Ghi bằng chứng đã lược bỏ bí mật, thời gian phục hồi và nguyên nhân. Nếu đã qua hạn nộp, liên hệ BTC về thao tác có thể làm thay đổi sản phẩm đã nộp.

## Diễn tập trước khi nộp

Trên bản thử nghiệm, giả lập người giữ quyền chính không đăng nhập được. Người dự phòng xác thực qua phương thức đã đăng ký, xác nhận quyền cần thiết, thu hồi một token thử nghiệm và chạy lại ca VietQR hợp lệ cùng ca QR dẫn đến APK dùng tên miền `.example`. Ghi nhận PASS khi cả hai người xác nhận đúng quyền và các luồng thử chạy lại. Nếu gói dịch vụ hoặc quyền tổ chức chưa hỗ trợ phương án dự phòng, ghi rõ nhà cung cấp và quyền thiếu để Team Lead xử lý trước khi diễn tập. **Trạng thái hiện tại** Quy trình đã soạn, cấu hình và diễn tập trên tài khoản thực đang chờ Lane 3.

Nguồn: [Đề thi nội bộ](../contest/OFFICIAL_BRIEF.md), [GitHub passkeys](https://docs.github.com/en/authentication/authenticating-with-a-passkey/about-passkeys), [Vercel 2FA](https://vercel.com/docs/two-factor-authentication), [Supabase backup sign-in](https://supabase.com/changelog/account-backup-sign-in), [Microsoft emergency access guidance](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/security-emergency-access).
## Ghi nhận diễn tập với Khanh và Duy

1. Duy xác nhận đúng repo, project Vercel và project Supabase thử nghiệm. Ghi giờ bắt đầu (GMT+7). Giữ phiên quản trị chính hoạt động để có thể kết thúc diễn tập an toàn.
2. Trong hồ sơ trình duyệt riêng, người dự phòng đăng nhập mới qua đường đã chuẩn bị. Ghi người chứng kiến và kết quả từng nhà cung cấp. Nếu dùng GitHub CLI, xác nhận CLI đang dùng chính tài khoản dự phòng vừa thử. Chạy từ gốc repo bằng PowerShell:

   `node scripts/verify-recovery-access.mjs`

   Mã thoát 0 xác nhận phiên CLI đọc được đúng repo private với quyền ADMIN. Mã 1 là sai repo, chế độ hiển thị hoặc quyền. Mã 2 là chưa kiểm tra được. Ghi riêng kết quả thao tác khóa vật lý vì CLI chỉ xác nhận quyền của phiên hiện tại.
3. Trên Vercel và Supabase, đối chiếu project và quyền quản trị trong dashboard bằng phiên mới. Trên môi trường thử, xác nhận token thử dùng được trước khi thu hồi, sau đó xác nhận cùng thao tác bằng token cũ bị từ chối và bằng thông tin thay thế thành công.
4. Chạy hai bộ test ứng dụng: `npm test -- tests/core/vietqr-and-url.test.ts tests/core/api-v1-check.test.ts`. Thử lại ca VietQR hợp lệ và QR dẫn tới APK trên bản triển khai thử. Ghi riêng kết quả local và kết quả deployment.
5. Khanh và Duy ghi giờ kết thúc, từng mục PASS / FAIL / CHƯA THỬ và vị trí bằng chứng đã che thông tin nhạy cảm. Chỉ xác nhận diễn tập thành công khi đường vào độc lập, quyền từng dịch vụ, thu hồi token và hai ca trên deployment đều đạt.

## Application containment and recovery on staging

In the provider dashboard set FINSHIELD_PAUSE_PUBLIC_INGEST=1 and activate the configuration on a fresh staging deployment. Confirm HTTP 503 on POST /api/community/posts, /api/shield/analyze and /api/v1/shield/check. Already running requests and other endpoints are outside this switch.

With independent provider access restored, rotate FINSHIELD_OPS_SESSION_SECRET and OPS_DEMO_PASSCODE to separate fresh secrets in the deployment environment. After the new deployment is active, confirm that an old Ops cookie is rejected, the old passcode fails and a new verified session succeeds on the same policy route. Review access to older deployments separately. Provider sessions, database credentials and API keys have their own revocation procedures.

When the cause has been addressed, set FINSHIELD_PAUSE_PUBLIC_INGEST=0, activate the configuration and check a benign synthetic request. Record timestamps, outcomes and deployment identifiers without credentials. The local regression test exercises the application routes with synthetic credentials and an in-memory data store.
