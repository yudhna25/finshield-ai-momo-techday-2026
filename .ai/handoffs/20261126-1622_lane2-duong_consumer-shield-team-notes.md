# HANDOFF 20261126-1622 — Lane 2 (Consumer & Family Shield): việc cần Team Lead / Lane 1 / Lane 3

- **Handoff ID:** `20261126-1622`
- **Timestamp (GMT+7):** `2026-11-26 16:22`
- **From:** `Dương (M2) + Claude Opus 5.5` — Lane 2 (Consumer & Family Shield)
- **To:** `Team Lead (M3) / Khanh (M1, Lane 1) / Lane 3 (Ops & Supabase)`
- **Git Branch / Commit:** `feat/consumer-shield-ui @ 53b535e`
- **Bản gốc (luôn cập nhật mới nhất):** `src/app/api/shield/TEAM_NOTES.md`

## Lane 2 đã xong (chạy bằng dữ liệu tạm trong bộ nhớ, 92/92 test, typecheck, build qua)
- Trang `/`: ô nhập (chữ, link, VietQR, ảnh kéo thả / Ctrl+V), 4 mẫu thử nhanh có ảnh, tiến trình 4 tầng, thẻ kết quả.
- Phanh nhận thức 15 giây; tên luật dễ hiểu + chip "Lá chắn trực tuyến"; thông báo khi có luật mới.
- Người thân xem giúp: mã đối chiếu, gọi điện trước, không có nút "an toàn", hướng dẫn khi không gọi được, lời nhắn nhanh.
- Báo cáo ưu tiên cho Ops (không tạo bản ghi trùng), che PII trước khi gửi Ops.
- 3 ảnh mẫu tổng hợp (`public/samples/`), hướng dẫn 1 trang A4 (`deliverables/product-guide/`, còn chờ link live).

## Việc cần người khác làm
Cập nhật: 26/11/2026. Lane 2 chỉ sửa trong thư mục của mình; các việc dưới đây chạm file dùng chung
hoặc lane khác nên cần người phụ trách làm. Phần Lane 2 đã chạy được bằng dữ liệu tạm trong bộ nhớ.

## Lane 3 — Supabase (`src/lib/db/`)

1. **Thay repo tạm bằng Supabase** ở `src/app/api/shield/_lib/repos.ts` (`getShieldRepos()`).
   Đang dùng `createInMemoryRepos()`: trên Vercel mỗi instance có bộ nhớ riêng, nên link người thân,
   cảnh báo, luật có thể "không tìm thấy" giữa 2 lần gọi. Đây là việc chặn trước khi deploy thật.
2. **`alerts.getByVerdictId(verdictId)`** — `POST /api/shield/guardian` đang quét `listAlerts(500)`
   để tìm cảnh báo theo `verdictId` (`_lib/guardian.ts`, hàm `findAlertByVerdictId`).
3. **Lưu "lời nhắn nhanh" của người thân** (tính năng mới, đang lưu tạm trong bộ nhớ):
   - Đề xuất bảng `guardian_nudges (id, share_token TEXT REFERENCES guardian_requests(share_token),
     code TEXT CHECK (code IN ('HANG_UP_CALL_ME','STOP_COMING_OVER','CHECK_ZALO','CALL_BANK_NOW')),
     created_at TIMESTAMPTZ DEFAULT NOW())`, **không** mở RLS cho anon (giống `guardian_requests`).
   - Viết bản Supabase cho interface `GuardianNudgeStore` (`list`, `add`) trong
     `_lib/guardian-nudges-store.ts` rồi đổi `getGuardianNudgeStore()`.
4. **Cột `sender_on_call BOOLEAN DEFAULT FALSE` cho `guardian_requests`.** Hiện cờ "người gửi đang nghe
   điện thoại với người lạ" được ghi thành 1 dòng quy ước trong `risk_summary`
   (`ON_CALL_SUMMARY_LINE` trong `src/components/shield/guardian-message.ts`). Có cột thì Lane 2 bỏ quy ước này.
5. **Điền khóa Supabase vào `.env.local`** để thử realtime (Lane 2 chưa thử được):
   - Broadcast kênh `guardian:${token}`, sự kiện `decision` và `nudge` (máy chủ gửi qua REST, `_lib/broadcast.ts`).
   - `postgres_changes` bảng `policy_rules` cho thông báo "vừa cập nhật lá chắn mới".

## Team Lead — file dùng chung

6. **Navbar tràn ngang trên điện thoại** (rộng 511px ở màn 375px): làm cả trang bị thu nhỏ và đẩy
   bảng "Phanh 15 giây" lệch sang phải. Đã kiểm: ẩn Navbar thì bảng vừa khít 375px. Nên sửa trước khi nộp.
7. **Ẩn Navbar trên `/guardian/[token]`**: trang cho người lớn tuổi, các mục "Cổng vận hành Ops", "API Mở" dễ gây rối.
8. **Đổi tên giá trị `APPROVED` trong `GuardianRespondSchema` / `GuardianDecisionStatus` / CHECK của
   `guardian_requests.status`** thành `CALLED_SENDER`. Lane 2 đã bỏ nút "an toàn" (kẻ gian có thể tự bấm để
   trấn an nạn nhân); lựa chọn này giờ nghĩa là "người thân đã gọi nói chuyện", không phải "đã duyệt".
   Nhật ký đang ghi `GUARDIAN_CALLED_SENDER` để Ops không hiểu nhầm.
9. **Cân nhắc nâng `MAX_CLIENT_IMAGE_DIMENSION` từ 1600 lên 2400** (`src/shared/constants.ts`): ảnh chụp
   màn hình điện thoại cao ~2400px nên luôn bị nén lại và mất dấu vết ELA. Ảnh <= 1,5 MB ở 2400px vẫn dưới
   giới hạn base64 2,2 triệu ký tự.
10. **`package.json`: thêm `allowScripts` cho esbuild và sharp** trên `main` (máy Dương đang để thay đổi này chưa commit).
11. (Không bắt buộc) Thêm `costVnd` vào sự kiện `stage` trong `AnalyzeStreamEvent` nếu muốn hiện chi phí
    từng tầng như spec; hiện chỉ có tổng chi phí.

## Lane 1 — AI thật (Khanh)

12. **Gắn `analyzeShieldInput` vào `resolveAnalyzer()`** (`analyze/engine.ts`) khi `USE_MOCK_AI !== 'true'`.
    Mock hiện chấm gần như mọi câu 95/100; giao diện hiện nhãn "Dữ liệu mô phỏng" khi `modelUsed` chứa "mock".
13. **`recipientAccountHash` / `deviceHash` (HMAC)** cho tín hiệu AUTO_SIGNAL: `runShieldAnalysis` chưa có,
    nên đồ thị mule bên `/ops` chưa nối được tín hiệu từ trang `/`. Lane 2 không tự tính để tránh lệch công thức.
14. **Ảnh mẫu đã có trong `public/samples/`** (sinh bằng `tests/consumer/generate-samples.ts`): bill JPEG
    đa thế hệ có EXIF `Adobe Photoshop 2026 (Synthetic Sample)` và vùng số tiền tại `bboxZone`
    `{x:0.18,y:0.32,w:0.64,h:0.14}`. Lưu ý: sharp/libvips tự cắt phần "(...)" cuối chuỗi EXIF, nên
    generator ghi tay khối APP1.
