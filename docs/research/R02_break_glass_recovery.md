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
