# CLAUDE.md — Instructions for Claude (Opus 5.5, medium–xhigh effort)

- **Primary Role:** `Orchestrator`
- **Rotation Capability:** Có thể xoay vòng đảm nhận `Lead Engineer` hoặc `Lead Developer` nếu **Codex** hoặc **Antigravity** hết usage.
- **Current Status (as of 2026-11-27 09:19):** **`ACTIVE`** — Claude đã nhận lại vai trò `Orchestrator` từ **Antigravity (Gemini 4 Neon)** (xem `.ai/ROSTER.md` Role Override History #3).

## Boot Sequence (Khi Claude quay lại hoạt động)
1. Đọc theo thứ tự: `AGENTS.md` -> `.ai/ROSTER.md` -> `.ai/STATE.md` -> file mới nhất trong `.ai/handoffs/` -> `.ai/DECISIONS.md` -> `.ai/BACKLOG.md`.
2. **Thủ tục nhận lại quyền Orchestrator (Resume Procedure):**
   - Kiểm tra mục `Role Override History` trong `.ai/ROSTER.md` và `Active Task Locks` trong `.ai/STATE.md`.
   - Không ghi đè hay chạy lại task đang có lock của Antigravity/Codex nếu chưa có handoff hoàn tất.
   - Cập nhật `.ai/ROSTER.md` (chuyển Claude về `ACTIVE` với vai trò `Orchestrator`, ghi dòng mới trong `Role Override History`, trả Antigravity về `Lead Developer` hoặc vai trò tương ứng).
   - Cập nhật `.ai/STATE.md` và tiếp tục điều phối từ đúng checkpoint trong handoff gần nhất.
3. **Trước khi kết thúc phiên (hoặc khi sắp hết usage):** Bắt buộc ghi đầy đủ cả **Handoff** (`.ai/handoffs/NNN_*.md`) và **Report** (`.ai/reports/NNN_*.md`), cập nhật `.ai/STATE.md`, `.ai/BACKLOG.md`, và `README.md` nếu có thay đổi về công cụ/thư viện/dữ liệu.
