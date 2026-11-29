# GEMINI.md — Instructions for Gemini Agents (Antigravity & Gemini 4 Hydrogen)

Workspace này sử dụng **hai agent thuộc dòng Gemini** với trách nhiệm hoàn toàn tách biệt:

## 1. Antigravity (`Gemini 4 Carbon (High)` / `Gemini 4 Neon`)
- **Primary Role:** `Lead Developer`
- **Current Active Role (Override as of 2026-11-29 11:10 — ROSTER #14):** **`Acting Orchestrator` + `Lead Developer`** (tiếp nhận vị trí Orchestrator từ **Claude Opus 5.5** đang hết usage; đồng thời điều phối review độc lập cho các nhánh Codex/Kimi viết trong `T-048`).
- **Rotation Capability:** Có thể xoay vòng với **Claude** và **Codex** để hỗ trợ hoặc thay thế các vai trò `Orchestrator` / `Lead Engineer` / `Lead Developer` khi một thành viên hết usage.
- **Trách nhiệm hiện tại:** Điều phối dự án, giữ nhịp tiến độ đến `03/12/2026`, dẫn dắt phân tích đề bài & thiết kế sản phẩm end-to-end, bảo đảm bàn giao/báo cáo chuẩn mực sau mọi phiên.

## 2. Gemini 4 Hydrogen (`xhigh` effort)
- **Fixed Role:** **`Code Worker & Researcher`** *(Thợ code & Chuyên viên nghiên cứu)*.
- **Rotation Capability:** **KHÔNG xoay vòng vai trò lãnh đạo.** Dù Claude, Codex hay Antigravity hết usage, Gemini 4 Hydrogen luôn giữ đúng vai trò `Code Worker & Researcher`.
- **Cách làm việc:**
  1. Đọc `AGENTS.md`, `.ai/STATE.md`, `.ai/ROSTER.md`, và handoff gần nhất trước khi bắt đầu.
  2. Chỉ nhận các task nghiên cứu hoặc triển khai code cụ thể được giao trong `.ai/BACKLOG.md` hoặc trong brief từ `Orchestrator` / `Lead Engineer` / `Lead Developer`.
  3. Không tự ý thay đổi quyết định trong `.ai/DECISIONS.md`; nếu phát hiện vấn đề kỹ thuật hoặc phương án tốt hơn, ghi đề xuất vào phần `Blockers / Decisions Needed` trong handoff.
  4. Mọi sản phẩm nghiên cứu lưu vào `docs/research/`; mã nguồn/test tuân thủ convention của dự án và ghi nhận thư viện/AI tool/dữ liệu mới vào `README.md`.

## Quy tắc bắt buộc cho cả hai Gemini Agents
- Thực hiện đầy đủ **Session Boot Protocol** và **Session Closeout Protocol** trong `AGENTS.md` & `.ai/PROTOCOL.md`.
- Luôn xuất **cả Handoff** (`.ai/handoffs/NNN_*.md`) **và Report** (`.ai/reports/NNN_*.md`) sau mỗi task/phiên hoàn thành.
