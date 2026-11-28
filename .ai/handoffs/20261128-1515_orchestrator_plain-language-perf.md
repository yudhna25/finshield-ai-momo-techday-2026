# Handoff — T-043 Lời thường + hiệu năng (`28/11 15:15`)

- **Từ:** Claude (Opus 5.5) — Orchestrator · **Nhánh:** `main @ 666add8` (+ commit docs) đã push.
- **Production:** https://finshield-ai-phi.vercel.app — `dpl_3D1Mxjd9SVMopqK9iXZagVpZ7mCa` @ `666add8`. Bản lùi: `dpl_4nd2uqHQwTxXyqa5A9ZSY69KTK7i` @ `341a014`.
- **Report:** [plain-language-perf](../reports/20261128-1515_orchestrator_plain-language-perf.md) · thay cho [ui-finish-review-designmd](./20261128-1345_orchestrator_ui-finish-review-designmd.md).

## 1. Trạng thái
- Màn người dùng (`/`, kết quả, `/guardian`) dùng lời thường; chữ kỹ thuật từ tầng phân tích đi qua `src/components/shared/plain-copy.ts`. Không sửa vùng đóng băng.
- Bàn soi canvas & tải trang đã tối ưu (màn chờ 60 fps trên điện thoại giả lập CPU chậm 4×; JS `/` 150 kB).
- `main`: 372/372 test (tuần tự), build PASS. Không có task lock mở.

## 2. Việc tiếp theo
1. **Team Lead:** dùng thử trên điện thoại thật; báo chỗ nào còn khó hiểu (thêm vào `TITLE_MAP` / `plainEvidence` trong `plain-copy.ts`).
2. (Tuỳ chọn) Làm lời thường cho `/story` và `/trust` (hiển thị qua lớp phủ, không sửa `story-chapters.ts`).
3. (Tuỳ chọn) Giảm thời gian hydrate trang `/` nếu cần thêm.
4. Các việc cũ: Team Lead chạy bước tour `/ops`; `T-016` smoke + Feature Freeze `01/12`; `T-021`; `T-017`..`T-019`.

## 3. Lưu ý
- **Quy tắc mới (DESIGN.md → Do's):** màn người dùng không dùng ELA, EXIF, HMAC, PII, SHA-256, VietQR/EMVCo, L1–L4, Vision AI, holdout, prompt injection, Kill-Chain, mã luật, mili-giây. Chuỗi mới từ API phải đi qua `plain-copy.ts`; test `tests/shared/plain-copy.test.ts` giữ quy tắc này.
- Đo hiệu năng: tắt mọi server cũ trên cổng trước khi đo (`Get-NetTCPConnection -LocalPort <p>`), kiểm tra chunk JS trả 200 trước khi tin số liệu.
- Deploy: Vercel MCP `create_deployment` (`gitSource github yudhna25/finshield-ai-momo-techday-2026@main`, `project prj_46TQzqCgCNOIU9zCUSqZBC1fl1Qh`, `target production`).
