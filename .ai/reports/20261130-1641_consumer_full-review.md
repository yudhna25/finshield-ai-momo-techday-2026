# Review tổng dự án — bản mới nhất trên GitHub (30/11/2026 16:41)

- **Người review:** Claude (Opus 5.5), phiên phụ do phiên Lane 2 (Dương) mở. Chỉ đọc và báo cáo, **chưa sửa code**.
- **Bản được review:** `origin/main @ 4141f44` (`[claude/orchestrator] docs: record migration 004, production deploy and smoke`). Không có PR nào đang mở; PR #3 (`feat/consumer-shield-hardening`) đang ở trạng thái **CLOSED, chưa merge**. Nhánh mới nhất là `main`, nên chọn `main`.
- **Nhánh review:** `review/latest-4141f44` (tạo từ `origin/main`). Không push, không merge.
- **Phạm vi:** toàn bộ dự án (theo yêu cầu thêm "review tổng dự án luôn"), ưu tiên Lane 2: `src/app/(consumer)/`, `src/components/consumer/`, `src/components/shield/`, `src/app/api/shield/`. So với `3aa7f11` (merge cuối của Lane 2) có 137 commit, 145 file trong `src`/`supabase` thay đổi.

## 0. Kết quả kiểm tra tự động

| Lệnh | Kết quả |
|---|---|
| `npm.cmd ci` | Xong (lockfile khác bản ở `D:\finshield` nên cài mới, không dùng junction) |
| `npm.cmd run typecheck` | PASS, 0 lỗi |
| `npm.cmd test` | PASS, **88 file / 1088 test** |
| `npm.cmd run build` | PASS (build trong worktree này, không đụng `.next` của `D:\finshield`) |

Kiểm tra giao diện trên dev server cổng 3200, chế độ in-memory, AI giả lập (worktree không có `.env.local`, nên không chạm Supabase/DeepSeek thật). Đã tắt server.

## 1. Phát hiện quan trọng nhất: PR #3 chưa bao giờ vào `main`

`3aa7f11` **không phải tổ tiên** của `origin/main` (`git merge-base --is-ancestor` trả 1). PR #3 đã đóng ngày 27/11 mà không merge, và trong `.ai/DECISIONS.md`, `BACKLOG.md`, `STATE.md` không có quyết định nào bỏ nó. Vì vậy các phần gia cố sau phản biện **không có trên production**:

| Tính năng gia cố (nhánh `feat/consumer-shield-hardening`) | Trên `main` |
|---|---|
| Rate limit tạo link người thân 20 lần / 15 phút / IP (`_lib/rate-limit.ts`) | Không có |
| Người thân nâng "Tôi đã gọi" lên DỪNG, chỉ một chiều (`_lib/guardian-escalation.ts`, sự kiện `ESCALATED_STOP`) | Không có |
| Mã đối chiếu dạng cặp từ ("Mèo Vàng") | Dùng **4 chữ số** |
| Câu hỏi phanh 15 giây phân biệt chiều "đã … chưa?" (`isRedFlagAnswer`) + test `cooling-off-polarity.test.ts` | Không có |
| Đọc QR trong ảnh tải lên bằng `BarcodeDetector` rồi `jsQR` (thử cả màu đảo) | Chỉ `jsQR`, `dontInvert` |
| `OnCallCheck` (hỏi "đang nghe máy người lạ?") | Không có |

Các mục C1, C2, L1, L3 và S1 dưới đây đều bắt nguồn từ việc này. Cách sửa gọn nhất là đưa lại các commit của PR #3 lên `main` mới (cherry-pick hoặc rebase), xử lý xung đột với đợt đổi giao diện (`CognitiveCoolingOffModal`, `GuardianCoSignDrawer`, `GuardianResponsePage` đã viết lại).

## 2. Lỗi nghiêm trọng

### C1. Kẻ gian "đốt link" người thân: bấm "Tôi đã gọi" trước thì người thân thật không còn bấm DỪNG được
- **File:** `src/app/api/shield/_lib/guardian.ts:245-247` (mọi trạng thái khác PENDING đều trả 409); `src/components/shield/GuardianResponsePage.tsx:270` (câu hiển thị); `src/components/shield/GuardianCoSignDrawer.tsx:515` (nút "Xem thử trang người thân sẽ thấy" mở link ngay trên máy người gửi).
- **Vì sao nghiêm trọng:** đây đúng là kịch bản phổ biến: kẻ gian đang chia sẻ màn hình hoặc giữ máy, bảo nạn nhân bấm "Xem thử trang người thân sẽ thấy" rồi bấm "Tôi đã gọi nói chuyện…". Sau đó người thân thật mở link chỉ thấy *"Yêu cầu này đã được phản hồi. Đã báo cho Cô Hoa là bạn đã gọi nói chuyện."*. Câu này sai, vì người thân chưa gọi, và trang không còn nút DỪNG. Lời nhắn nhanh vẫn gửi được, nên còn một đường cứu nhưng yếu hơn nhiều.
- **Tái hiện (đã chạy):**
  1. `/kiem-tra`, chạy mẫu 01, bấm "Nhờ người thân xem", tạo link.
  2. `POST /api/shield/guardian/<token>` với `{"decision":"APPROVED"}` → 200.
  3. `POST` lại với `{"decision":"REJECTED_STOP_TRANSFER"}` → **409** "Link này đã được trả lời rồi.", status vẫn `APPROVED`.
  4. Mở `/guardian/<token>`: thấy câu nói ở trên, không có nút DỪNG.
- **Hướng sửa:** đưa lại `guardian-escalation.ts` và nhánh nâng mức trong `handleGuardianRespond` từ PR #3; sửa câu ở dòng 270 khi `byMe === false` (ví dụ "Có người đã bấm 'đã gọi'. Nếu không phải bạn, hãy bấm DỪNG").

### C2. Phanh 15 giây cảnh báo ngược chiều ở câu hỏi 2
- **File:** `src/components/shield/CognitiveCoolingOffModal.tsx:115` (`hasRedFlagAnswer = answers[0] === 'yes' || answers[1] === 'yes'`), màu nút ở dòng 174-207; câu mặc định ở `src/components/shield/cooling-off.ts` (`DEFAULT_COOLING_OFF_QUESTIONS[1]`).
- **Vì sao nghiêm trọng:** câu 2 là *"Bạn đã tự mở ứng dụng ngân hàng … để kiểm tra lại chưa?"*. Người làm đúng trả lời "Có, đúng như vậy" thì bị viền đỏ và hiện khung **"Dấu hiệu thao túng tâm lý rõ rệt"**. Người chưa kiểm tra bấm "Không" thì được viền xanh. Đây là lời khuyên an toàn bị đảo chiều, ngay ở luồng chính.
- **Tái hiện (đã chạy):** chạy mẫu 01 → "Tiếp tục chuyển" → câu 1 chọn "Không", câu 2 chọn "Có, đúng như vậy" → khung cảnh báo đỏ hiện ra.
- **Hướng sửa:** dùng lại `isVerificationQuestion` / `isRedFlagAnswer` cùng test `cooling-off-polarity.test.ts` từ PR #3. Câu hỏi do AI trả về (`verdict.coolingOffQuestions`, `src/lib/ai/fallback.ts`) cũng có cả hai chiều, nên phải xét theo từng câu, không gán cứng theo vị trí.

## 3. Lỗi

### L1. Không giới hạn số lần tạo link người thân
- **File:** `src/app/api/shield/guardian/route.ts:15`. Các route khác đã dùng `createIpRateLimiter` (`src/lib/security/rate-limit.ts`), riêng route này chưa.
- **Tái hiện (đã chạy):** 25 lần `POST /api/shield/guardian` liên tiếp với cùng `alertId` → **25/25 trả 201**. Mỗi lần ghi 1 dòng `guardian_requests` và 1 dòng audit trên Supabase Free.
- **Hướng sửa:** `const reserve = createIpRateLimiter(...)`, giống `analyze/route.ts`. Lưu ý limiter hiện có dùng cửa sổ 60 giây; spec Lane 2 là 20 lần / 15 phút, nên hoặc thêm tham số `windowMs`, hoặc chốt lại con số.

### L2. Đăng nhập chuyên viên `/api/ops/session` không giới hạn số lần thử mã
- **File:** `src/app/api/ops/session/route.ts:45` (POST), `src/lib/db/ops-session.ts` (`verifyOpsPasscode`).
- **Vì sao:** không giới hạn số lần, không khóa tạm, nên có thể dò `OPS_DEMO_PASSCODE`. Có phiên ops thì duyệt được luật phòng vệ áp cho mọi người dùng và kiểm duyệt bài cộng đồng.
- **Tái hiện:** chỉ đọc code, không thử trên production. Gửi liên tục `POST /api/ops/session {"passcode":"…"}`, không bao giờ nhận 429.
- **Hướng sửa:** `createIpRateLimiter(5)` cho POST, và cân nhắc thêm độ trễ khi sai mã.

### L3. Ảnh QR chụp màn hình ở chế độ tối không đọc được khi tải ảnh lên
- **File:** `src/components/consumer/ImageCompressor.ts:183` (`inversionAttempts: 'dontInvert'`). Luồng tải ảnh không thử `BarcodeDetector`; chỉ khung quét camera (`QrScannerSheet.tsx:181`) có.
- **Tái hiện (đã chạy):** dùng test "dark-mode (inverted) QR" của PR #3 trên `main`: `decodeQrFromPixels` không trả URL, test **FAIL**. Tức là ảnh chụp mã QR nền đen (app ngân hàng hoặc Zalo ở chế độ tối) sẽ hiện "không thấy mã QR".
- **Hướng sửa:** lấy lại thay đổi `ImageCompressor.ts` và test tương ứng từ PR #3.

## 4. Lệch spec

### S1. Mã đối chiếu 4 chữ số thay cho cặp từ
- **File:** `src/app/api/shield/_lib/guardian.ts:43-46`; chữ trên giao diện ở `GuardianCoSignDrawer.tsx:379`, `GuardianResponsePage.tsx` (khối "đối chiếu 4 số"), và cả `story-chapters.ts:105,115`, `story-plain.ts:100`.
- **Vì sao lệch:** spec Lane 2 chọn cặp từ vì người lớn tuổi được dặn *không bao giờ đọc dãy số trên màn hình cho người khác*. Dãy 4 số giống mã OTP, nên dạy ngược thói quen đó.
- **Thêm:** tin nhắn chia sẻ có kèm luôn mã (`src/components/shield/guardian-message.ts:37` "Mã đối chiếu: 1793"). Người thân dễ tin mã có trong tin nhắn thay vì đối chiếu qua điện thoại. Nên bỏ mã khỏi tin nhắn, chỉ đọc qua cuộc gọi.

### S2. "Bỏ qua đếm ngược" hiện cho mọi lần kiểm tra, không chỉ khi chạy mẫu
- **File:** `src/components/shield/CognitiveCoolingOffModal.tsx:113, 249-257`; `src/components/shield/cooling-off.ts:6` (3 giây).
- **Tái hiện (đã chạy):** tự gõ một tin nhắn (không phải mẫu) → "Kiểm tra ngay" → "Tiếp tục chuyển" → sau 3 giây có nút "Bỏ qua đếm ngược".
- **Ghi chú:** spec Lane 2 là nút "Tua nhanh" **chỉ khi chạy mẫu** (`isPresetRun` đã có sẵn ở `kiem-tra/page.tsx:226`). Tuy nhiên `STATE.md` ghi Team Lead quyết ngày 28/11 *"giữ 'Bỏ qua đếm ngược' 3 giây"*. Hai quyết định này mâu thuẫn, nên **cần Team Lead và Dương chốt lại**; review này chỉ nêu ra, không tự quyết.
- **Kèm theo:** bấm "Bỏ qua" thì chỉ đóng ngăn kéo, quay về nút "Tiếp tục chuyển", và không ghi quyết định (`kiem-tra/page.tsx:274-281` bỏ qua `skipped`). Nhãn "Bỏ qua đếm ngược" khiến người dùng tưởng sẽ được chuyển luôn.

### S3. Nhãn kiểu lừa của bill đọc như một kết luận "bill giả"
- **File:** `src/components/shared/plain-copy.ts:71` (`'Ảnh bill chuyển khoản giả'`).
- **Tái hiện (đã chạy):** mẫu 03 → dòng tóm tắt *"Rất nguy hiểm · Ảnh bill chuyển khoản giả"*. Quy tắc dự án là không bao giờ khẳng định bill giả hay thật. Phần còn lại của màn đã đúng (luôn khuyên mở app ngân hàng xem biến động số dư).
- **Hướng sửa:** đổi thành "Nghi ảnh bill bị chỉnh sửa" hoặc "Chiêu gửi ảnh bill để hối giao hàng".

### S4. Nhãn mẫu 03 không khớp kết quả
- **File:** `src/components/consumer/QuickSampleStrip.tsx:17` ghi "Rủi ro cao", còn kết quả thực tế là "Rất nguy hiểm · 80/100".
- Ngoài ra danh sách hiện **5** tình huống mẫu (có thêm mẫu 05 "Rao bán điện thoại rẻ"), không phải 4. Không phải lỗi, chỉ cần khớp với kịch bản demo/video.

## 5. Gợi ý

| # | Gợi ý | File:dòng |
|---|---|---|
| G1 | Khóa ký bằng chứng broadcast người thân tự rơi về chuỗi cố định `DEV_GUARDIAN_PROOF_SECRET` **kể cả trên production** nếu thiếu env. Nên làm như `ops-session.ts`: production thiếu khóa thì báo lỗi, không dùng khóa dev. | `src/lib/db/guardian-repo.ts:31-37` |
| G2 | JWT Realtime cho người thân mang `role: 'authenticated'`. Hiện an toàn vì không bảng nào có chính sách `TO authenticated` (chỉ `realtime.messages`). Nhưng nếu sau này ai thêm chính sách đó thì mọi người cầm link đều có quyền. Nên ghi chú trong migration hoặc thêm test chặn. | `src/lib/db/guardian-repo.ts:81-105`, `supabase/migrations/002_ops_security_and_tx.sql:280` |
| G3 | `/api/ops/sandbox-stats` (công khai) trả nguyên `err.message` khi lỗi, có thể lộ thông tin nội bộ của Supabase. | `src/app/api/ops/sandbox-stats/route.ts:22` |
| G4 | API v1 cộng lượt dùng khóa **trước** khi kiểm rate limit, nên bị 429 vẫn mất lượt (đã có trong `T-033`). | `src/app/api/v1/shield/check/handler.ts:18-25` |
| G5 | `/api/shield/report` không có rate limit. Rủi ro thấp vì `verdictId` là UUID khó đoán, nhưng thêm cho đồng bộ với các route khác. | `src/app/api/shield/report/route.ts` |
| G6 | Kết quả "An toàn 0/100" (mẫu 04) vẫn hiện nút "Đăng cảnh báo cho cộng đồng". Nên ẩn khi `riskLevel === 'SAFE'`. | `src/app/(consumer)/kiem-tra/page.tsx:587-599` |
| G7 | Tin nhắn gõ **không dấu** ("chuyen gap 10 trieu … giu bi mat khong noi voi ai") chỉ được 25/100 ở chế độ AI giả lập. Cần thử lại với DeepSeek thật; nếu luật cố định không bỏ dấu trước khi so khớp thì nên thêm. | `src/lib/detectors/` |
| G8 | Thiếu test cho: chiều câu hỏi phanh, nâng lên DỪNG, rate limit tạo link, QR màu đảo, rate limit đăng nhập ops. PR #3 đã có sẵn 4/5 test này. | `tests/consumer/` |

## 6. Phần đã kiểm và đạt

- **Phanh 15 giây:** nút chính "Dừng chuyển"; nút phụ "Tôi vẫn muốn chuyển · mở sau N giây" bị khóa đến khi về 0, rồi đổi thành "Tôi đã tự kiểm tra kỹ, vẫn muốn chuyển". Nhãn đúng chiều. Phanh chỉ mở khi bấm "Tiếp tục chuyển". Không hiện với kết quả SAFE (mẫu 04) và với bill (kênh kiểm tra biên lai).
- **4 kịch bản chính:** 01 = 100/100, 02 = 100/100 (QR dẫn tới link tải ứng dụng lạ), 03 = 80/100 kèm tô vùng nghi sửa và dòng khuyên kiểm tra số dư, 04 = 0/100.
- **Người thân:** tạo link (form tự điền "Cô Hoa (Demo)" / "Anh Minh (Demo)" khi chạy mẫu), có QR và link; lời nhắn nhanh hiện thành khung đỏ trên màn người gửi trong khoảng 2 giây (hỏi lại định kỳ). Số tiền và tóm tắt rủi ro lấy từ cảnh báo đã lưu trên máy chủ, không lấy theo body.
- **Bảo mật Supabase:** `guardian_requests` và `guardian_nudges` không có chính sách anon/authenticated; broadcast riêng `guardian:<token>` được lọc theo claim `guardian_token`; service role chỉ dùng phía máy chủ; các RPC của `004_community` thu hồi quyền khỏi `PUBLIC/anon/authenticated`.
- **Rate limit chung:** lấy IP từ `x-vercel-forwarded-for` chỉ khi `VERCEL=1` và qua `isIP`, nên không giả được qua `x-forwarded-for`.
- **Đăng nhập ops:** cookie `HttpOnly`, `SameSite=Lax`, `Secure` trên production, so sánh chữ ký bằng `timingSafeEqual`; production thiếu khóa thì từ chối, không dùng khóa dev.
- **Trợ lý AI:** không lưu hội thoại, che thông tin riêng trước khi gửi nhà cung cấp, chỉ trả câu soạn sẵn, không cho mô hình tự viết số hoặc link.
- **QR camera:** dùng `BarcodeDetector` trước, lỗi thì tự chuyển sang `jsQR`.

## 7. Chưa kiểm được

- Realtime Supabase thật, DeepSeek thật, camera thật trên điện thoại (worktree chạy in-memory, AI giả lập, không có camera).
- Production `finshield-ai-phi.vercel.app`: không thử gì để tránh tạo dữ liệu rác và không dò mã ops.
- Các luồng cộng đồng, ops và trợ lý chỉ đọc code ở mức bảo mật; không chạy lại QA giao diện chi tiết vì `STATE.md` ghi đã QA 375/1366 ngày 30/11.

## 8. Đề xuất thứ tự sửa (chờ người dùng chọn)

1. C1 + C2 + L1 + L3: đưa lại PR #3 lên `main` mới, chạy lại toàn bộ test, build và QA trình duyệt.
2. L2: thêm rate limit cho đăng nhập ops (1 dòng, rủi ro thấp).
3. S3, S4, G6: sửa chữ trên giao diện.
4. S1, S2: cần Team Lead và Dương chốt (cặp từ hay 4 số; "Tua nhanh" chỉ khi chạy mẫu hay giữ "Bỏ qua" 3 giây cho mọi lần).
5. G1–G5, G7, G8: làm khi còn thời gian trước hạn 03/12.

## 9. Cập nhật 30/11 (sau review): đã đưa PR #3 lên lại

Dương chọn "đưa lại PR #3 lên main trước", và chọn giữ nút tua nhanh **theo PR #3** (chỉ hiện khi chạy mẫu), không theo ghi chú 28/11. **Cần báo Team Lead** vì điều này đổi quyết định 28/11.

- **Nhánh:** `fix/reland-consumer-hardening` (tạo từ `origin/main @ 4141f44`), merge commit `e14c237`. Chưa push, chưa mở PR, chưa deploy.
- **Cách làm:** `git merge origin/feat/consumer-shield-hardening`. Có 7 file xung đột, chủ yếu do màn hình đã đổi giao diện theo ADR-009. Mình giữ giao diện mới của `main`, rồi đưa lại logic của PR #3 vào:
  - `CognitiveCoolingOffModal.tsx`: xét chiều từng câu hỏi (`isRedFlagAnswer`); nút trả lời "Rồi, tôi đã làm / Chưa"; prop `fastForward`, nên "Tua nhanh (dành cho giám khảo)" chỉ hiện khi chạy mẫu.
  - `GuardianCoSignDrawer.tsx`: cặp từ đối chiếu; link và QR ẩn cho tới khi người gửi bấm "Hiện link & mã QR"; nút "Xem thử trang người thân sẽ thấy" chỉ hiện khi chạy mẫu hoặc đã bấm hiện link.
  - `GuardianResponsePage.tsx`: khi người khác đã bấm "đã gọi", trang hiện "Đã có người báo là đã gọi nói chuyện với X" kèm nút DỪNG. Đã sửa luôn câu sai ở trường hợp link đã hết hạn.
  - `VerdictHeroCard.tsx`: chip của kết quả an toàn ghi "Chưa thấy bất thường"; nút ghi "Đã hiểu · Kiểm tra nội dung khác", kèm câu nhắc kiểm tra người nhận.
  - `OnCallCheck` (hỏi lại "đang nghe máy?") chuyển sang `kiem-tra/page.tsx`, chữ 16px và nút 48px theo DESIGN.md.
  - `_lib/rate-limit.ts`: giữ 20 lần / 15 phút, nhưng lấy IP theo quy tắc của `src/lib/security/rate-limit.ts` (`x-vercel-forwarded-for` + `isIP`, chỉ khi `VERCEL=1`). Bản PR #3 đọc `x-forwarded-for`, header này giả được.
  - `story-plain.ts` và hướng dẫn A4: đổi "mã 4 số" thành "cặp từ"; hướng dẫn thêm ý "Tua nhanh chỉ cho mẫu" và "người thân luôn còn nút DỪNG". `story-chapters.ts` (nguồn đóng băng theo T-044) giữ nguyên.
- **Supabase:** không cần migration mới. `guardian_requests` không có trigger chặn đổi trạng thái; việc nâng lên DỪNG là 1 lệnh UPDATE có điều kiện `status = 'APPROVED'` và còn hạn.
- **Kiểm tra:** typecheck PASS; **89 file / 1096 test PASS** (thêm 8 test của PR #3); build PASS.
- **QA trình duyệt (cổng 3200, in-memory):**

| Mục | Kết quả |
|---|---|
| C1 | `APPROVED` → `REJECTED_STOP_TRANSFER` trả 200, `escalated: true`; thử hạ lại về `APPROVED` trả 409. Người thân thật thấy nút DỪNG; bấm xong thì màn người gửi hiện khung đỏ "khuyên bạn DỪNG GIAO DỊCH NGAY!" |
| C2 | Câu 2 "Rồi, tôi đã làm" → viền xanh, không cảnh báo; "Chưa" → viền đỏ và cảnh báo "Hãy dừng lại trước đã" |
| L1 | Đủ 20 link (18 + 2 tạo trước đó) thì trả 429, form hiện câu tiếng Việt |
| L3 | Test QR màu đảo PASS |
| S1 | Hiện cặp từ ("Bướm Vàng", "Rùa Cam") ở cả màn người gửi lẫn trang người thân |
| S2 | Mẫu: có "Tua nhanh" sau 3 giây. Tự nhập: không có nút tua, phải chờ đủ 15 giây |

- **Còn mở:** xem mục 10.

## 10. Cập nhật 01/12: sửa L2 và phần chữ

Cùng nhánh `fix/reland-consumer-hardening`. Chưa push, chưa deploy.

| Mục | Commit | Đã sửa |
|---|---|---|
| L2 | `8e09871` | `POST /api/ops/session` chỉ đếm lần nhập **sai** mã: 10 lần / 15 phút / IP, quá thì trả 429 kèm `Retry-After` và câu "Nhập sai mã quá nhiều lần…". Nhập đúng thì xoá bộ đếm, nên nhiều giám khảo chung 1 IP không bị chặn. Thêm `clientIpFromRequest` và `createFailedAttemptLimiter` vào `src/lib/security/rate-limit.ts`; limiter tạo link người thân dùng chung hàm lấy IP này. Test mới: `tests/workspace/ops-passcode-lockout.test.ts`. |
| S3 | `9350234` | `plain-copy.ts`: "Ảnh bill chuyển khoản giả" thành "Nghi ảnh bill bị chỉnh sửa"; "Nghi bill giả…" thành "Nghi bill bị sửa…". |
| S4 | `9350234` | Nhãn mẫu 03 đổi thành "Nguy hiểm", cùng mức với mẫu 01 và 02. |
| G6 | `9350234` | Kết quả SAFE không hiện "Đăng cảnh báo cho cộng đồng". |
| "An toàn" | `9350234` | Kết quả SAFE hiện câu cố định "Chưa thấy dấu hiệu bất thường trong nội dung này." thay cho tiêu đề của AI hoặc tầng nhanh (đang là "An toàn"). Chip lịch sử ở `/toi` thành "Chưa thấy bất thường". Mẫu 04 có nhãn "Bình thường", mô tả "giao dịch bình thường hằng ngày". |

- **Kiểm tra:** typecheck PASS; **90 file / 1098 test PASS**; build PASS.
- **Trình duyệt (cổng 3200):** mẫu 03 hiện "Rất nguy hiểm · Nghi ảnh bill bị chỉnh sửa", vẫn khuyên kiểm tra số dư. Mẫu 04 không còn chữ "An toàn" nào và không có nút cộng đồng. Mẫu 01 vẫn có nút cộng đồng. `/toi` không còn "An toàn". Console không có lỗi.
- **L2 không thử trên trình duyệt:** chạy local không đặt `OPS_DEMO_PASSCODE`, nên ops ở chế độ DEMO. Đã kiểm bằng test.
- **Không sửa:** `RISK_LEVEL_LABELS_VI.SAFE = 'An toàn'` trong `src/shared/constants.ts` và tiêu đề `buildDeterministicFallbackVerdict` (`src/lib/ai/fallback.ts`, code Lane 1). Phía người dùng đã chặn ở lớp hiển thị; các màn ops vẫn dùng nhãn chung.
- **Còn mở:** G1–G5, G7, G8; tin nhắn chia sẻ vẫn kèm cặp từ (S1, phần "Thêm"); cần báo Team Lead về nút tua nhanh (S2).
