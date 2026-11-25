# Agent Roster & Role Rotation Registry

> **Quy tắc cứng:**  
> 1. **Claude**, **Codex**, và **Antigravity** có thể thay phiên nhau đảm nhận vị trí của nhau khi có agent hết usage.  
> 2. **Gemini 4 Hydrogen** luôn cố định ở vai trò **Code Worker & Researcher** (*Thợ code & Chuyên viên nghiên cứu*), **KHÔNG** thay thế các vai trò lãnh đạo/điều phối.

---

## 1. Bảng thành viên AI Agents

| Agent | Model & Effort | Primary Role | Current Active Role | Status | Can Rotate? | Phạm vi sở hữu chính |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Claude** | `Opus 5.5` (`medium–xhigh`) | `Orchestrator` | *(Paused)* | **OUT OF USAGE** | **Yes** (with Codex, Antigravity) | Chiến lược tổng thể, quản lý backlog/timeline, điều phối đa-agent, chốt ADR, rà soát chất lượng bài thi & slide |
| **Codex** | `GPT Sol 6.2` (`xhigh`) | `Lead Engineer` | `Lead Engineer` | STANDBY | **Yes** (with Claude, Antigravity) | Kiến trúc hệ thống, AI/agent workflow & guardrails, backend/API, security, eval benchmarks, deployment/uptime |
| **Antigravity** | `Gemini 4 Neon` (`xhigh`) | `Lead Developer` | **`Acting Orchestrator` + `Lead Developer`** | **ACTIVE** | **Yes** (with Claude, Codex) | Điều phối tạm thời thay Claude; phát triển end-to-end ứng dụng (UI/UX, frontend, API glue, demo flows) |
| **Gemini 4 Hydrogen** | `Gemini 4 Hydrogen` (`xhigh`) | `Code Worker & Researcher` | `Code Worker & Researcher` | STANDBY | **NO (Fixed)** | Nghiên cứu tài liệu/dataset/công nghệ, sinh dữ liệu mô phỏng, viết module/component/unit test theo spec |

---

## 2. Ma trận Thay phiên khi hết Usage (Failover Matrix)

| Vai trò bị trống | Thứ tự ưu tiên tiếp quản | Lưu ý khi kiêm nhiệm |
| :--- | :--- | :--- |
| `Orchestrator` | 1. **Antigravity** (`Gemini 4 Neon`) -> 2. **Codex** (`GPT Sol 6.2`) | Người kiêm nhiệm giữ cả quyền chốt backlog & điều phối handoff nhưng không tự viết code chồng chéo với lock của người khác. |
| `Lead Engineer` | 1. **Antigravity** (`Gemini 4 Neon`) -> 2. **Claude** (`Opus 5.5`) | Ưu tiên giữ nguyên tiêu chuẩn kiến trúc, security & evals đã ghi trong `.ai/DECISIONS.md`. |
| `Lead Developer` | 1. **Codex** (`GPT Sol 6.2`) -> 2. **Claude** (`Opus 5.5`) | Giữ nguyên UX 3-minute demo & coding conventions đã thiết lập. |
| `Code Worker & Researcher` | **Không xoay vòng lên vai trò khác.** Nếu Hydrogen hết usage, Lead Dev/Lead Eng tự làm phần còn lại hoặc tách task nhỏ hơn. | — |

---

## 3. Role Override History (Lịch sử chuyển giao & thay phiên)

| # | Thời gian (GMT+7) | Vai trò | Từ Agent | Sang Agent | Lý do | Trạng thái | Tham chiếu Handoff |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `2026-11-25 20:55` | `Orchestrator` | `Claude (Opus 5.5)` | `Antigravity (Gemini 4 Neon)` | Claude đang hết usage ngay lúc khởi tạo dự án | **ACTIVE** | `001_bootstrap_workspace_and_topic_analysis.md` |
