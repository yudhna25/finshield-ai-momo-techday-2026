# Architecture & Product Decision Records (ADR)

Mọi quyết định quan trọng về đề tài, kiến trúc, công nghệ và dữ liệu đều phải được ghi nhận tại đây. Agent không tự ý đảo ngược một ADR đã `ACCEPTED` nếu chưa thảo luận và ghi ADR thay thế (`SUPERSEDED`).

---

## ADR-000: Multi-Agent Workspace Governance & Usage-Failover Protocol
- **Status:** `ACCEPTED`
- **Date:** `2026-11-25`
- **Owner:** `Antigravity (Gemini 4 Neon) — Acting Orchestrator`
- **Context:** Dự án vận hành với 4 AI Agents (**Claude Opus 5.5**, **Codex GPT Sol 6.2**, **Antigravity Gemini 4 Neon**, **Gemini 4 Hydrogen**). Thời gian chỉ có 8 ngày (`25/11 -> 03/12/2026`), đồng thời các agent lãnh đạo có thể hết usage và phải thay phiên nhau (hiện Claude đã hết usage ngay từ đầu).
- **Decision:**
  1. Thiết lập `AGENTS.md` làm hiến chương chung + `CLAUDE.md` và `GEMINI.md` làm entry points theo từng nền tảng.
  2. Lưu trữ trạng thái điều phối tập trung tại `.ai/` (`ROSTER.md`, `PROTOCOL.md`, `STATE.md`, `BACKLOG.md`, `DECISIONS.md`).
  3. Bắt buộc xuất **cả Handoff và Report** sau mỗi task/phiên hoàn thành để bảo đảm zero-context-loss khi chuyển giao vai trò.
  4. Cho phép **Claude**, **Codex**, và **Antigravity** xoay vòng vai trò qua bảng `Role Override History`; giữ **Gemini 4 Hydrogen** cố định ở vai trò `Code Worker & Researcher`.
  5. Ghi nhận `Antigravity` tạm thời đảm nhận `Acting Orchestrator` từ `2026-11-25`.
- **Consequences:** Mất thêm ~3–5 phút cuối mỗi phiên để ghi handoff/report, đổi lại loại bỏ rủi ro đứt mạch bối cảnh, xung đột file, hoặc quên khai báo tuân thủ thể lệ MoMo.

---

## ADR-001: Contest Track, Target User & Solution Direction *(PENDING — Phase 1)*
- **Status:** `PROPOSED`
- **Target Lock:** `2026-11-26`
- **Options Under Evaluation:** Hướng A / B / C / D / E trong [docs/contest/TOPIC_DEEP_ANALYSIS.md](../docs/contest/TOPIC_DEEP_ANALYSIS.md) (hoặc tổ hợp do Human Team đề xuất).
- **Decision:** *(Chờ kết quả nghiên cứu Phase 1 & xác nhận từ Human Team).*

---

## ADR-002: Tech Stack, AI Providers & Cloud Hosting Strategy *(PENDING — Phase 1)*
- **Status:** `PROPOSED`
- **Target Lock:** `2026-11-26`
- **Decision:** *(Chờ khóa sau ADR-001 và xác nhận tài nguyên AWS/Kiro + API keys của đội).*

---

## ADR-003: Core AI Architecture, Guardrails & Human-in-the-Loop Design *(PENDING — Phase 2)*
- **Status:** `PROPOSED`
- **Target Lock:** `2026-11-27`
- **Decision:** *(Chờ Codex / Lead Engineer thiết kế sau ADR-001 & ADR-002).*

---

## ADR-004: Synthetic Dataset Schema, Provenance & Evaluation Benchmark *(PENDING — Phase 2)*
- **Status:** `PROPOSED`
- **Target Lock:** `2026-11-27`
- **Decision:** *(Chờ chốt để bảo đảm dữ liệu mô phỏng thực tế, hợp pháp theo Điều 12.4 và đo đếm được cho Slide/Video).*
