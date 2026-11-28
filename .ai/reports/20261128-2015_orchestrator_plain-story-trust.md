# Report — T-044 Lời thường cho `/story` & `/trust` (`28/11 20:15`)

**Vai trò:** Claude (Opus 5.5) — Orchestrator. **Yêu cầu Team Lead:** tiếp nối T-043 ("quá nhiều thuật ngữ… sửa lại để thân thiện với người dùng phổ thông") — viết lại `/story` và `/trust`. Thay cho report [plain-language-perf](./20261128-1515_orchestrator_plain-language-perf.md).

## 1. Kết quả
- **Production:** https://finshield-ai-phi.vercel.app @ `d03af16` — `dpl_ByagQuCzxx5tqmx2W7ec7W5EhrLk` (sin1). Bản ngay trước: `dpl_3D1Mxjd9SVMopqK9iXZagVpZ7mCa` @ `666add8`.
- `main`: `tsc` 0 lỗi · Vitest **55 file / 375 test** (tuần tự) · `next build` PASS (`/story` 164 kB, `/trust` 106 kB First Load).
- Không sửa `src/shared`, `src/lib`, `src/app/api`, migrations, `story-chapters.ts`.

## 2. `/story`
- Lớp hiển thị mới `src/components/consumer/story-plain.ts` (`STORY_PLAIN`, `plainChapter`): viết lại tiêu đề, tóm tắt, ý chính, chỉ số và nguồn của 5 chương. Ví dụ: "Soi X-Ray từng điểm ảnh… Heatmap ELA…" → "Kiểm tra từng chi tiết trên ảnh bill…"; "3 AI Agent điều tra cụm tài khoản mule" → "3 trợ lý AI giúp lần ra nhóm tài khoản nhận tiền lừa"; "HMAC-SHA256" → "Mã hoá một chiều"; "Recall CRITICAL / FPR / Prompt Injection" → "Ca rất nguy hiểm phát hiện đúng / Lần báo nhầm / Lần bị cài câu đánh lừa AI"; "< 50 ms p95" → "< 0,05 giây ở 95% số lượt"; nguồn "ADR-007 §3", "ReceiptForensicsOverlay" → "Quyết định thiết kế của nhóm", "Tính năng Kiểm tra ảnh".
- Mục lục: "Vấn đề · Chỉ rõ lý do · Người thân cùng xem · Chuyên viên chặn kẻ gian · Kết quả & minh bạch". 4 pha dùng chung `PLAIN_PHASE` (Dụ dỗ → Giữ bí mật → Thúc giục → Chiếm tài khoản).
- Phần hình: "Sinh trắc học QĐ 2345 / Điểm mù tâm lý" → "Quét khuôn mặt khi chuyển tiền / Kẽ hở còn lại"; sơ đồ "Agent điều tra… Luật live" → "AI gom bằng chứng… Có hiệu lực" (trên điện thoại thành danh sách 5 bước; đường nét đứt vẽ sau khối để không cắt chữ); khối mã `POST /api/v1/shield/check` → thẻ "Dành cho ngân hàng, ví điện tử" dẫn tới `/developers`.
- Test mới `tests/consumer/story-plain.test.ts` (3 test).

## 3. `/trust` → "Trang minh bạch"
- Viết lại toàn bộ: "Kết quả thử nghiệm" (mục tiêu ghi "ít nhất 90%", "không quá 5%" thay ký hiệu ≥/≤), "AI được dùng thế nào", "Các bước kiểm tra" 1–5 (thay bảng L1–L5), "Dữ liệu của bạn", "Cơ chế an toàn & con người giám sát", "Những điều còn hạn chế", "Báo lỗi bảo mật".
- Giữ minh bạch cho BGK: bảng `<details>` "Thuật ngữ kỹ thuật (cho chuyên gia, ban giám khảo)" đối chiếu lời thường ↔ L1–L5, holdout/dev (ADR-007), Recall CRITICAL/HIGH, FPR, prompt injection, HMAC-SHA256, Row Level Security, DRAFT_BY_AI, max(...), rate limit theo IP, `.example`.
- Link "Trust Center" ở `/`, `/developers` ("Trang minh bạch & thông tin mô hình AI →"), `/status`, `/story` đổi theo. Nhãn "15/20" ở trang chủ thống nhất thành "Ca nguy hiểm phát hiện đúng mức".

## 4. Kiểm tra
- Trích chữ `/story`, `/trust` bằng Chromium headless (1366): không còn thuật ngữ ngoài bảng thuật ngữ thu gọn. Chụp toàn trang 1366/375: không tràn ngang (overflow 0 ở 375), bố cục không vỡ.
- `/ops`, `/developers` giữ ngôn ngữ chuyên môn (đúng đối tượng).
