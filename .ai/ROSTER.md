# Agent Roster & Role Rotation Registry

> **Quy tắc cứng:**  
> 1. **Claude**, **Codex**, và **Antigravity** có thể thay phiên nhau đảm nhận vị trí của nhau khi có agent hết usage.  
> 2. **Gemini 4 Hydrogen** luôn cố định ở vai trò **Code Worker & Researcher** (*Thợ code & Chuyên viên nghiên cứu*), **KHÔNG** thay thế các vai trò lãnh đạo/điều phối.  
> 3. **Kimi K3** (`high`) là **dự phòng chung** (Team Lead, `2026-11-29`): khi model đang giữ một vị trí (Lead Engineer, Lead Developer, Independent Reviewer, hoặc phần việc của Code Worker) hết usage, Kimi nhận vị trí đó **trước Claude**. Claude chỉ tự làm khi Kimi cũng hết usage mà các model khác chưa hồi.

---

## 1. Bảng thành viên AI Agents

| Agent | Model & Effort | Primary Role | Current Active Role | Status | Can Rotate? | Phạm vi sở hữu chính |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Claude** | `Opus 5.5` (`medium–xhigh`) | `Orchestrator` | **`Orchestrator`** | **ACTIVE** (nhận lại `2026-11-30 14:45`, xem #22) | **Yes** (with Codex, Antigravity) | Chiến lược tổng thể, quản lý backlog/timeline, điều phối đa-agent, chốt ADR, rà soát chất lượng bài thi & slide |
| **Codex** | `GPT Sol 6.1` (`xhigh`, `codex exec -m gpt-6.1-sol`) — đổi từ GPT Sol 6.2 ngày `2026-11-29` | `Lead Engineer` | **`Lead Engineer`** + **`Acting Lead Developer`** | **ACTIVE** (chạm giới hạn `08:24` hẹn hồi `11:04` `29/11`, đã qua mốc hồi; xem #12–#14) | **Yes** (with Claude, Antigravity) | Kiến trúc hệ thống, AI/agent workflow & guardrails, backend/API, security, eval benchmarks, deployment/uptime |
| **Antigravity** | `Gemini 4 Carbon (High)` / `Gemini 4 Neon` | `Lead Developer` | **`Lead Developer`** + Independent Reviewer (tạm nghỉ: agy hết credit) | **PAUSED** (agy 429 xác nhận lại `12:06 29/11`; xem #15) | **Yes** (with Claude, Codex) | Điều phối dự án (thay Claude), phát triển end-to-end ứng dụng và review độc lập các nhánh khác họ model |
| **Gemini 4 Hydrogen** | `Gemini 4 Hydrogen` (`xhigh`) | `Code Worker & Researcher` | `Code Worker & Researcher` | STANDBY (`agy` CLI hết credit từ `02:30`) | **NO (Fixed)** | Nghiên cứu tài liệu/dataset/công nghệ, sinh dữ liệu mô phỏng, viết module/component/unit test theo spec |
| **Kimi** | `Kimi K3` (`high`, `kimi -m kimi-code/k3`) | `Reserve (failover)` | Independent Reviewer dự phòng | **PAUSED** (probe OK nhưng review báo hết quota tháng `12:10 29/11`) | **Yes** (mọi vị trí, trước Claude) | Nhận tạm vị trí của model hết usage; trả lại khi model gốc hồi |

---

## 2. Ma trận Thay phiên khi hết Usage (Failover Matrix)

| Vai trò bị trống | Thứ tự ưu tiên tiếp quản | Lưu ý khi kiêm nhiệm |
| :--- | :--- | :--- |
| `Orchestrator` | 1. **Antigravity** (`Gemini 4 Neon`) -> 2. **Codex** (`GPT Sol 6.1`) | Người kiêm nhiệm giữ cả quyền chốt backlog & điều phối handoff nhưng không tự viết code chồng chéo với lock của người khác. |
| `Lead Engineer` | 1. **Antigravity** (`Gemini 4 Neon`) -> 2. **Kimi** (`K3 high`) -> 3. **Claude** (`Opus 5.5`) | Ưu tiên giữ nguyên tiêu chuẩn kiến trúc, security & evals đã ghi trong `.ai/DECISIONS.md`. |
| `Lead Developer` | 1. **Codex** (`GPT Sol 6.1`) -> 2. **Kimi** (`K3 high`) -> 3. **Claude** (`Opus 5.5`) | Giữ nguyên UX 3-minute demo & coding conventions đã thiết lập. |
| `Independent Reviewer` | 1. **Codex** (`GPT Sol 6.1`) -> 2. **Kimi** (`K3 high`) -> 3. **Claude** (`Opus 5.5`) | Reviewer không được là model đã viết code của task đó. |
| `Code Worker & Researcher` | **Không xoay vòng lên vai trò khác.** Nếu Hydrogen hết usage, Lead Dev/Lead Eng (hoặc **Kimi** khi họ cũng hết) làm phần còn lại hoặc tách task nhỏ hơn. | — |

---

## 3. Role Override History (Lịch sử chuyển giao & thay phiên)

| # | Thời gian (GMT+7) | Vai trò | Từ Agent | Sang Agent | Lý do | Trạng thái | Tham chiếu Handoff |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `2026-11-25 20:55` | `Orchestrator` | `Claude (Opus 5.5)` | `Antigravity (Gemini 4 Neon)` | Claude đang hết usage ngay lúc khởi tạo dự án | **CLOSED** (`2026-11-27 09:19`, xem #3) | `001_bootstrap_workspace_and_topic_analysis.md` |
| 2 | `2026-11-26 17:50` | `Lead Engineer` | `Codex (GPT Sol 6.2)` | `Antigravity (Gemini 4 Neon)` | Codex đạt giới hạn usage (đến 19:41 GMT+7) giữa phiên sửa 7 phát hiện báo cáo `20261126-1615` | **CLOSED** (xem #4) | `20261126-1758_workspace_codex-failover-complete.md` |
| 3 | `2026-11-27 09:19` | `Orchestrator` | `Antigravity (Gemini 4 Neon)` | `Claude (Opus 5.5)` | Claude có lại usage; nhận lại vai trò gốc theo Resume Procedure (`CLAUDE.md`) sau handoff `20261127-0129`. Không có task lock dở dang của Antigravity/Codex. | **ACTIVE** | `20261127-0129_orchestrator_lane1-merged-full-integration.md` |
| 4 | `2026-11-27 12:04` | `Lead Engineer` | `Antigravity (Gemini 4 Neon)` | `Codex (GPT Sol 6.2)` | Codex tiếp tục vai trò gốc theo phân công của Team Lead; Antigravity trở lại Lead Developer | **CLOSED** (`2026-11-28 23:15`, xem #5) | `20261127-0948_orchestrator_parallel-p1-dispatch.md` |
| 5 | `2026-11-28 23:15` | `Lead Engineer` (+ Independent Reviewer) | `Codex (GPT Sol 6.2 / Astra 6.2)` | `Antigravity (Gemini 4 Neon)` — sửa lỗi review của task Codex; review độc lập tạm do **Claude Opus 5.5** (qua `agy --model claude-opus-5-5-high`) | Codex hết usage giữa đợt 1 `T-048` (đã commit Task 1–3) | **CLOSED** (`2026-11-28 23:30`, xem #6) | `20261128-2245_orchestrator_mobile-wave1-dispatch.md` |
| 6 | `2026-11-28 23:30` | `Lead Engineer` + `Independent Reviewer` | `Antigravity (Gemini 4 Neon)` / Claude Opus 5.5 (review tạm) | `Codex (GPT Sol 6.2, xhigh)` | Team Lead báo Codex có lại usage; **bỏ GPT Astra 6.2, chỉ dùng GPT Sol 6.2 xhigh**, vai trò giữ nguyên. Antigravity làm nốt vòng sửa 1 của Task 1–2 (đang chạy) rồi trả việc | **CLOSED** (`2026-11-29 01:35`, xem #7) | `20261128-2245_orchestrator_mobile-wave1-dispatch.md` |
| 7 | `2026-11-29 01:35` | `Lead Engineer` (+ Independent Reviewer) | `Codex (GPT Sol 6.2, xhigh)` | `Antigravity (Gemini 4 Neon)` — chốt Task 3 vòng 2 (Codex viết code, chưa commit) + Task 4 vòng sửa 1; review độc lập tạm do **Claude Opus 5.5** (qua `agy --model claude-opus-5-5-high`; `agy` hết credit Claude lúc `01:40` → chuyển sang subagent Claude Opus 5.5 của phiên Orchestrator) | Codex hết usage lần 2 (đến `04:34` 29/11) giữa Task 3 vòng 2 và hai lượt re-review | **ACTIVE** | `.superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/progress.md` |
| 8 | `2026-11-29 02:30` | `Lead Developer` (+ phần việc còn lại của `Code Worker`) | `Antigravity (Gemini 4 Neon)` / `Gemini 4 Hydrogen` | `Claude (Opus 5.5)` — subagent của phiên Orchestrator, làm nốt Task 11 (Hydrogen viết code, chưa commit) | `agy` hết AI credits (429 `RESOURCE_EXHAUSTED`) — Antigravity và Hydrogen đều không chạy được; Codex hết usage đến `04:34`. Hydrogen không xoay vai (quy tắc cứng) — phần việc của Hydrogen do Lead Developer làm nốt | **CLOSED** (`2026-11-29 02:50`, xem #9) | `.superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/progress.md` |
| 9 | `2026-11-29 02:50` | `Lead Engineer` + `Lead Developer` + `Independent Reviewer` | Claude (subagent tạm, #7–#8) | **Kimi (K3, high)** | Team Lead thêm Kimi K3 làm dự phòng chung, đứng trước Claude. Codex hết usage đến `04:34`, `agy` hết credit (Antigravity, Hydrogen). Claude trở về chỉ làm `Orchestrator` | **ACTIVE** | `.superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/progress.md` |
| 10 | `2026-11-29 03:15` | `Lead Engineer` + `Independent Reviewer` (model) | `Codex (GPT Sol 6.2, xhigh)` | `Codex (GPT Sol 6.1, xhigh)` | Team Lead đổi model Codex: **bỏ GPT Sol 6.2, dùng GPT Sol 6.1 xhigh**; vai trò giữ nguyên. Thử ngay: GPT Sol 6.1 cũng báo hết usage đến `04:34` (giới hạn chung tài khoản) → Kimi vẫn giữ thay (#9) đến khi Codex hồi | **ACTIVE** | `.superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/progress.md` |
| 11 | `2026-11-29 02:35` | `Lead Engineer` + `Lead Developer` | `Kimi (K3, high)` | `Claude (Opus 5.5)` — subagent của phiên Orchestrator (Task 7, Task 13) | Kimi chạm giới hạn 5 giờ (429) khi mới bắt đầu Task 7/13; Codex hết usage đến `04:34`, `agy` hết credit → theo quy tắc 3, Claude tự làm. Code Claude viết chờ **Codex** review khi Codex hồi (reviewer khác model). Trả lại vị trí khi Codex/Kimi hồi | **CLOSED** (`2026-11-29 06:01`, xem #12) | `.superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/progress.md` |
| 12 | `2026-11-29 06:01` | `Lead Engineer` + `Independent Reviewer` | `Claude (Opus 5.5)` / `Kimi (K3)` | `Codex (GPT Sol 6.1, xhigh)` | Codex hồi usage. Codex nhận lại Lead Engineer + review; làm tiếp Task 13 (subagent Claude dừng giữa chừng vì Claude chạm giới hạn 5 giờ, để lại `charity.ts` + test chưa commit) và review Task 7. Claude về lại chỉ làm `Orchestrator`. Lead Developer: Kimi khi hồi quota, nếu không thì Codex | **ACTIVE** | `.superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/progress.md` |
| 13 | `2026-11-29 07:35` | `Lead Developer` | `Kimi (K3, high)` | `Codex (GPT Sol 6.1, xhigh)` | Kimi hồi lúc `07:10` nhưng chạm giới hạn 5 giờ lần nữa lúc `07:35` giữa Task 8 (để lại file chưa commit) và trước khi sửa Task 14A. Codex làm tiếp Task 8, rồi sửa Task 14A sau khi xong Task 9. Review code của Codex: Kimi khi hồi, nếu không thì Claude | **ACTIVE** | `.superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/progress.md` |
| 14 | `2026-11-29 11:10` | `Orchestrator` (+ `Independent Reviewer` cho code Codex/Kimi) | `Claude (Opus 5.5)` | `Antigravity (Gemini 4 Carbon, High)` | Claude hết usage khoảng `08:11` (subagent review Task 8 chưa kịp ghi `task-8-review.md`). Team Lead giao Antigravity tiếp nhận `Acting Orchestrator`, kiểm toán 4 worktree + SDD ledger và điều phối tiếp `T-048`. Sau lúc Claude dừng: Codex đã commit xong Task 14A fix 1 (`abf85f6` lúc `08:15`) và code xong 23 file + pass 580/580 test cho Task 9 ở `m-hydrogen` trước khi chạm giới hạn lúc `08:24` (hẹn hồi `11:04` — đã qua mốc hồi). Subagent đọc độc lập của Antigravity (họ Gemini, khác model với Codex & Kimi) đảm nhận review các diff do Codex viết trong lúc Kimi/Claude đang nghỉ | **CLOSED** (#15 Codex tiếp quản) | `20261129-1115_orchestrator_takeover-audit-t048.md` |

| 15 | `2026-11-29 12:06` | `Orchestrator` | `Antigravity` | `Codex (GPT Sol 6.1, xhigh)` | Team Lead giao Codex tiếp nhận Orchestrator. Task 8 và Task 14A đã có review Gemini đạt yêu cầu và merge main. agy báo 429 hết credit; Kimi probe thành công, nhận review Task 9 do Codex viết; giữ reviewer khác họ model. | **ACTIVE** | `.superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/progress.md` |

| 16 | `2026-11-29 12:15` | `Independent Reviewer` | Gemini/Kimi (hết credit/quota) | `GPT Astra 6.2 (xhigh)` | Team Lead cho phép dùng model GPT khác để review độc lập. Implementer giữ `GPT Sol 6.1 xhigh`; reviewer Astra không viết code của task được review. Chỉ override vai review; không đổi model triển khai. | **CLOSED** (Team Lead dừng, #17) | SDD `progress.md`; async answer của Team Lead trong phiên Codex |

| 17 | `2026-11-29 12:20` | `Independent Reviewer` | GPT Astra 6.2 | **GPT Sol 6.2 xhigh ONLY** | Team Lead yêu cầu dừng Astra, chỉ dùng Sol 6.2 cho reviewer. Đã dừng subagent Astra và dispatch reviewer Sol 6.2 mới. Implementer giữ Sol 6.1 xhigh. | **ACTIVE** | SDD progress.md |

| 18 | `2026-11-29 17:06` | `Lead Developer / reviewer` | Codex agents paused at12:32 (quota until16:29) | Sol6.1 implementers + Sol6.2 reviewer | Team Lead yêu cầu tiếp tục sau khi qua mốc reset. Resume đúng session T12/T9fix1 và reviewer T14B; T14Bfix1 nhận lại agent gốc. | **ACTIVE** | SDD progress.md |

| 19 | 2026-11-29 23:25 | Task14B escalation round4 | Sol6.1 implementer / Sol6.2 reviewer | Fresh Sol6.2 implementer; fresh Sol6.1 reviewer | Sau 3 vòng sửa còn 2 Important, áp dụng fresh model mạnh hơn; giữ reviewer khác model viết diff và không dùng Astra. Chỉ đảo model cho vòng sửa Task14B này. | CLOSED (30/11 11:39 rr4 PASS) | SDD progress.md |

| 20 | 2026-11-30 11:37 | Workflow / Orchestrator | Các agent CLI song song | Codex native; từng lượt có Team Lead duyệt | Team Lead yêu cầu native, làm từng phần rồi báo cáo và chỉ tiếp tục sau OK. Lượt1 resume native Sol6.1 re-review Task14B fix4 do Sol6.2 viết; không dùng Astra hoặc gọi agent qua CLI. | SUPERSEDED (#21 làm rõ không gọi agent nào) | SDD progress.md |

| 21 | 2026-11-30 12:10 | Workflow correction | Diễn giải native thành agent tích hợp | Codex controller trực tiếp, KHÔNG gọi agent | Team Lead làm rõ native nghĩa là tự làm, không gọi agent nữa. Ghi đè cách hiểu ở#20 và các kế hoạch delegation; vẫn báo cáo/chờ OK từng lượt. Lượt4 trực tiếp review Task12 fix3:1C/1I còn mở, chưa sửa/merge. | ACTIVE | 20261130-1216_orchestrator_direct-task12-review.md |

| 22 | 2026-11-30 14:45 | `Orchestrator` | `Codex (GPT Sol 6.1, xhigh)` | `Claude (Opus 5.5)` | Claude có lại usage, nhận lại vai trò gốc theo Resume Procedure (`CLAUDE.md`) sau handoff `20261130-1350`. Codex giữ `Lead Engineer` + `Acting Lead Developer`. **Lock đang mở của Codex:** nhánh `codex/ui-qa-fixes-20261130` (tạo `14:09`), test đỏ chưa commit `tests/workspace/ops-community.test.ts` cho QA-U2 — Claude không ghi đè. Quy tắc #21 (làm trực tiếp, không gọi agent, chờ OK từng lượt) vẫn áp dụng cho Codex đến khi Team Lead đổi. | **ACTIVE** | `20261130-1350_orchestrator_integrated-browser-qa.md` |

| 23 | 2026-11-30 14:50 | `Acting Lead Developer` (lượt sửa QA-U1/U2/M1/M2) | `Codex (GPT Sol 6.1, xhigh)` | `Claude (Opus 5.5)` | Team Lead chọn "Claude tiếp quản" nhánh `codex/ui-qa-fixes-20261130` (Codex dừng sau khi viết test đỏ lúc 14:11). Claude tự làm trực tiếp, không gọi agent; Codex giữ Lead Engineer. Lượt này không có review độc lập khác model. | **ACTIVE** | `20261130-1505_orchestrator_claude-qa-ui-fixes.md` |
