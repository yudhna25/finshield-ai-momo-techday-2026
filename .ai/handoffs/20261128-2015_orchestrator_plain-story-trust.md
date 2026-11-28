# Handoff — T-044 Lời thường cho `/story` & `/trust` (`28/11 20:15`)

- **Từ:** Claude (Opus 5.5) — Orchestrator · **Nhánh:** `main @ d03af16` (+ commit docs) đã push.
- **Production:** https://finshield-ai-phi.vercel.app — `dpl_ByagQuCzxx5tqmx2W7ec7W5EhrLk` @ `d03af16`. Bản lùi: `dpl_3D1Mxjd9SVMopqK9iXZagVpZ7mCa` @ `666add8`.
- **Report:** [plain-story-trust](../reports/20261128-2015_orchestrator_plain-story-trust.md) · thay cho [plain-language-perf](./20261128-1515_orchestrator_plain-language-perf.md).

## 1. Trạng thái
- `/story`: 5 chương hiển thị qua `src/components/consumer/story-plain.ts` (lời thường; cùng số chương, số chỉ số, nguồn; số liệu holdout giữ nguyên). `story-chapters.ts` **không đổi**.
- `/trust` → **"Trang minh bạch"** viết bằng lời thường; thuật ngữ kỹ thuật chỉ còn trong bảng "Thuật ngữ kỹ thuật (cho chuyên gia, ban giám khảo)" thu gọn cuối trang.
- Link "Trust Center" ở `/`, `/developers`, `/status`, `/story` → "Trang minh bạch".
- `main`: 55 file / 375 test (tuần tự), `tsc` 0 lỗi, build PASS. Không có task lock mở. Không sửa `src/shared`, `src/lib`, `src/app/api`, migrations.

## 2. Việc tiếp theo
1. **Team Lead:** đọc thử `/story` và Trang minh bạch (`/trust`) trên điện thoại thật; câu nào còn khó hiểu thì sửa trong `story-plain.ts` hoặc `src/app/(developers)/trust/page.tsx`.
2. Các việc cũ: Team Lead chạy bước tour `/ops`; `T-016` smoke + Feature Freeze `01/12`; `T-021`; `T-017`..`T-019` (Slide/Video/Hướng dẫn — nên dùng cùng cách gọi "Trang minh bạch", "Kiểm tra ngay", "Chuyên viên", "Doanh nghiệp").

## 3. Lưu ý
- Test `tests/consumer/story-plain.test.ts` chặn thuật ngữ quay lại `/story` (ELA, HMAC, holdout, Agent, API, ms, L1–L5…), giữ đúng số chương/chỉ số và số liệu 6/6, 0/17, 15/20, ~11 đ.
- Sơ đồ vòng lặp chương 4 hiện thành danh sách 5 bước dưới `md` (chữ SVG thu nhỏ quá bé trên điện thoại).
- Deploy: Vercel MCP `create_deployment` (`gitSource github yudhna25/finshield-ai-momo-techday-2026@main`, `project prj_46TQzqCgCNOIU9zCUSqZBC1fl1Qh`, `target production`).
