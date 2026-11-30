# AGENTS.md — MoMo Tech Contest 2026 Multi-Agent Workspace Constitution

> **Single Source of Truth** cho toàn bộ đội ngũ AI Agents tham gia dự án **MoMo Tech Contest 2026** (thuộc MoMo TechDay 2026 — *"Imagine The Future Workspace: Human Centered. AI Powered"*).  
> Mọi agent (**Claude**, **Codex**, **Antigravity**, **Gemini 4 Hydrogen**) đều PHẢI đọc file này và thực hiện đúng **Session Boot Protocol** trước khi làm việc, và **Session Closeout Protocol** trước khi kết thúc phiên.

---

## 1. Mission & Hard Deadlines (GMT+7)

- **Cuộc thi:** MoMo Tech Contest 2026 (`https://techday.momo.vn/topic.html?lang=vi`)
- **Mục tiêu:** Xây dựng sản phẩm AI thực tế, dùng thử được trực tuyến ngay (không cần máy local của đội), có chiều sâu AI cốt lõi và trải nghiệm lấy con người làm trung tâm (*Human Centered. AI Powered*), lọt Top 5 Chung kết và tranh Top 3 (tổng giải 100 triệu VNĐ + Fast Track Leadership Interview MoMo Talent 2027).
- **Mốc thời gian sống còn:**
  - **27/11/2026 (23:59:59):** Đóng đăng ký đội thi & hạn cuối gửi email làm rõ đề thi (`techday@mservice.com.vn`).
  - **03/12/2026 (18:00 — Internal Freeze Target):** Mục tiêu nội bộ hoàn thành 100% sản phẩm live, video MP4, slide PDF, guide PDF và file `.zip`.
  - **03/12/2026 (23:59:59 — HARD DEADLINE):** Hạn chót nộp bài. **Sau mốc này NGHIÊM CẤM sửa mã nguồn, slide, tài liệu hoặc cập nhật sản phẩm đang chạy tại link đã nộp** (Điều 10.5 & Điều 31.4 Thể lệ).
  - **08/12/2026:** Công bố Top 5 đội vào Chung kết.
  - **11/12/2026:** Thi Chung kết trực tiếp tại **The Adora Premium, 803 Nguyễn Văn Linh, Q.7, TP.HCM**. Sản phẩm online phải duy trì hoạt động ổn định liên tục đến hết ngày `11/12/2026` (Điều 10.4).

---

## 2. Team Roster & Active Role Override

| Agent | Model & Effort | Primary Role | Current Active Role | Status | Rotates Across Leadership Roles? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Claude** | `Opus 5.5` (`medium–xhigh`) | Orchestrator | **Orchestrator** | **ACTIVE** (nhận lại `30/11 14:45`, ROSTER #22) | Yes (rotates with Codex & Antigravity) |
| **Codex** | `GPT Sol 6.1` (`xhigh`; `codex exec -m gpt-6.1-sol`) | Lead Engineer | **Lead Engineer + Acting Lead Developer** | **ACTIVE** (qua mốc hồi `11:04 29/11`) | Yes (rotates with Claude & Antigravity) |
| **Kimi** | `Kimi K3` (`high`; `kimi -m kimi-code/k3 -p`) | Reserve (failover) | *(Paused)* | PAUSED (quota tháng khi review) | Yes (any role) |
| **Antigravity** | `Gemini 4 Carbon (High)` / `Gemini 4 Neon` | Lead Developer | Lead Developer + Independent Reviewer | PAUSED (agy hết credit) | Yes (rotates with Claude & Codex) |
| **Gemini 4 Hydrogen** | `Gemini 4 Hydrogen` (`xhigh`) | Code Worker & Researcher | Code Worker & Researcher | STANDBY | **NO — Strictly stays Code Worker & Researcher** |

> **30/11 14:45 — ROSTER #22:** Claude (Opus 5.5) nhận lại **Orchestrator** từ Codex. Codex giữ Lead Engineer + Acting Lead Developer, đang giữ lock nhánh `codex/ui-qa-fixes-20261130` (sửa QA-U1/U2/M1/M2).
>
> **(Lịch sử) ACTIVE OVERRIDE NOTICE (2026-11-29 12:06 — ROSTER #15):**
> Team Lead giao **Codex (GPT Sol 6.1, xhigh)** tiếp nhận **Acting Orchestrator**, kiêm Lead Engineer và Acting Lead Developer. Antigravity tạm nghỉ do agy hết credit; Kimi hết quota tháng; Team Lead cho phép **GPT Sol 6.2 xhigh** review độc lập code triển khai bởi **GPT Sol 6.1 xhigh** (ROSTER #17). Không dùng GPT Astra. Reviewer không triển khai task mình review. Chi tiết tại `.ai/ROSTER.md` và SDD `progress.md`.

### Quy tắc phân vai cốt lõi

> **Workflow override của Team Lead (30/11/2026):** Trong các lượt tiếp theo, **native = Codex trực tiếp làm việc, không gọi agent**, kể cả agent native hoặc agent qua CLI. Chia việc thành từng lượt nhỏ, báo cáo kết quả và chờ Team Lead OK trước lượt tiếp theo. Chỉ khôi phục phân công/delegation khi Team Lead yêu cầu rõ ràng. Các mô tả đa-agent dưới đây là quy tắc lịch sử khi delegation được phép.

- **Orchestrator:** Điều phối chiến lược, chia phase/task trong `.ai/BACKLOG.md`, kiểm soát deadline, phê duyệt ADR trong `.ai/DECISIONS.md`, tổng hợp rủi ro & kiểm soát tuân thủ thể lệ.
- **Lead Engineer (Codex):** Kiến trúc hệ thống, thiết kế AI/agent pipeline, bảo mật, hiệu năng, hạ tầng deploy, đánh giá benchmark/evals, review kỹ thuật chuyên sâu.
- **Lead Developer (Antigravity):** Thiết kế & triển khai end-to-end ứng dụng (UI/UX, API integration, full-stack features), đảm bảo sản phẩm dùng thử được ngay trong 3 phút, quản lý chất lượng code.
- **Code Worker & Researcher (Gemini 4 Hydrogen):** Thực thi các task nghiên cứu tài liệu/công nghệ, tạo dữ liệu tổng hợp (synthetic data), viết module/component/test theo đúng spec được giao. **KHÔNG tự ý chuyển sang làm Orchestrator, Lead Engineer hay Lead Developer.**

---

## 3. Mandatory Session Boot Protocol (Bắt buộc mỗi khi bắt đầu phiên)

Trước khi viết code hoặc đưa ra quyết định kiến trúc, agent PHẢI đọc theo đúng thứ tự:
1. `AGENTS.md` (file này)
2. `.ai/STATE.md` (trạng thái sống, phase hiện tại, task locks, blockers)
3. `.ai/ROSTER.md` (ai đang giữ vai trò nào hiện tại)
4. File mới nhất trong `.ai/handoffs/` (bối cảnh bàn giao trực tiếp từ phiên trước)
5. `.ai/DECISIONS.md` (các quyết định đã chốt — không tự ý đảo ngược nếu chưa có ADR mới)
6. `.ai/BACKLOG.md` (việc cần làm theo độ ưu tiên P0/P1)

---

## 4. Mandatory Session Closeout Protocol (Bắt buộc sau mỗi task hoặc cuối phiên)

Vì các agent xoay vòng liên tục khi hết usage, **KHÔNG ĐƯỢC kết thúc phiên hoặc hoàn thành task mà thiếu bàn giao và báo cáo**:
1. **Cập nhật `.ai/STATE.md`:** Cập nhật phase, tiến độ, lock đã mở, link tới handoff & report mới nhất, và việc cần làm tiếp theo.
2. **Cập nhật `.ai/BACKLOG.md`:** Đánh dấu trạng thái task (`DONE`, `IN_PROGRESS`, `BLOCKED`).
3. **Cập nhật `README.md`:** Ghi bổ sung ngay nếu có thêm thư viện mã nguồn mở, tài sản có sẵn, bộ dữ liệu mới hoặc công cụ/mô hình AI mới.
4. **Tạo Handoff mới** theo `.ai/templates/HANDOFF_TEMPLATE.md` tại `.ai/handoffs/YYYYMMDD-HHMM_<lane>_<slug>.md` (cập nhật kèm `.ai/lanes/lane-*.md` nếu thuộc lane riêng).
5. **Tạo Report mới** theo `.ai/templates/REPORT_TEMPLATE.md` tại `.ai/reports/YYYYMMDD-HHMM_<lane>_<slug>.md`.
6. **Commit sạch sẽ** trên nhánh của lane mình (tránh push đè lên `main` khi 3 thành viên đang code song song — xem `docs/architecture/TEAM_WORKFLOW.md`) theo format: `[<agent>/<active-role>] <type>: <summary>`.

---

## 5. Role Rotation / Usage-Exhaustion Failover Rule

Khi bất kỳ agent nào trong nhóm xoay vòng (**Claude**, **Codex**, **Antigravity**) sắp hết hoặc đã hết usage:
1. Agent đang chạy (hoặc human operator nếu agent bị ngắt đột ngột) phải ghi nhận trạng thái `PAUSED (Out of Usage)` vào `.ai/ROSTER.md` và cập nhật bảng `Role Override History`.
2. Agent tiếp quản (**Claude**, **Codex**, hoặc **Antigravity** — tuyệt đối **không** phải Gemini 4 Hydrogen) kiểm tra `.ai/STATE.md` và file handoff gần nhất, cập nhật `.ai/ROSTER.md` xác nhận mình đang giữ vai trò kiêm nhiệm (`Acting <Role>`), rồi tiếp tục thực thi không trùng lặp.
3. Khi agent gốc có lại usage và quay lại, nó đọc `.ai/ROSTER.md` + handoff mới nhất, đồng bộ với agent đang giữ vai trò tạm thời để nhận lại vai trò gốc và ghi một dòng mới vào `Role Override History`.

---

## 6. MoMo Contest Compliance Guardrails (Không được vi phạm)

- **Bắt buộc Repo Private:** Theo Điều 28.6 & Điều 31.3 Thể lệ, tuyệt đối **không công khai mã nguồn** (GitHub/GitLab phải ở chế độ **Private**) trong suốt thời gian cuộc thi đến khi kết thúc.
- **Không dùng API/Sandbox thật của MoMo:** BTC không cung cấp API/SDK MoMo. Phải tự xây dựng dữ liệu mô phỏng hợp pháp và khai báo nguồn/căn cứ sử dụng trong `README.md` (Điều 12.4 & FAQ chính thức).
- **Khai báo minh bạch 100% trong `README.md`:**
  - Tài sản có sẵn (pre-existing assets) — phần không khai báo được mặc định tạo ra trong cuộc thi; cố ý che giấu sẽ bị xử lý vi phạm (Điều 12.5, 28.1, 31.7).
  - Thư viện mã nguồn mở & license (MIT, Apache, GPL...) (Điều 28.3).
  - Công cụ & mô hình AI đã dùng (Điều 28.4).
- **Cấm bí mật trong Git:** Tuyệt đối không commit API key, `.env`, token AWS/Kiro, hay thông tin cá nhân thật (CCCD, SĐT, email cá nhân không cần thiết).
- **Đóng băng sau hạn nộp (`23:59:59 03/12/2026`):** Không sửa code, slide hay sản phẩm live tại link đã nộp sau deadline (Điều 10.5 & 31.4).
- **Giao diện theo `DESIGN.md` (`ADR-009`, từ `28/11`):** mọi màn/thành phần mới dùng token `--fs-*` và quy tắc trong `DESIGN.md` (một nút chanh mỗi màn, màu rủi ro chỉ ở nhãn/chip, Tektur cho tiêu đề, mono chỉ cho số đo/mã). `design-system/finshield-ai/` (ZEN Kaiz, `ADR-006`) đã lỗi thời — không dùng làm chuẩn.

---

## 7. Directory Map

```text
.
├── AGENTS.md                 # Hiến chương chung cho mọi AI Agent (file này)
├── CLAUDE.md                 # Entry point & resume rules cho Claude (Opus 5.5)
├── GEMINI.md                 # Entry point cho Antigravity (Neon) & Gemini 4 Hydrogen
├── README.md                 # README chuẩn nộp bài MoMo Tech Contest 2026
├── PRODUCT.md                # Sự thật sản phẩm, người dùng, giọng văn (nguồn cho mọi nội dung)
├── DESIGN.md                 # Chuẩn thiết kế "Bằng chứng nổi khối" (ADR-009) + sidecar .impeccable/design.json
├── .gitignore
├── .ai/                      # Hạ tầng điều phối đa-agent
│   ├── ROSTER.md             # Danh sách agent, vai trò, lịch sử thay phiên (override)
│   ├── PROTOCOL.md           # Quy trình boot, lock file, handoff, report, git
│   ├── STATE.md              # Dashboard trạng thái dự án theo thời gian thực
│   ├── BACKLOG.md            # Danh sách task P0/P1 theo từng phase đến 03/12
│   ├── DECISIONS.md          # Architecture & Product Decision Records (ADR)
│   ├── templates/            # Mẫu HANDOFF_TEMPLATE.md & REPORT_TEMPLATE.md
│   ├── handoffs/             # Nhật ký bàn giao giữa các phiên/agent
│   └── reports/              # Báo cáo đầy đủ sau mỗi phiên/task
├── docs/
│   ├── contest/
│   │   ├── raw/              # Bản chụp nguyên gốc từ techday.momo.vn
│   │   ├── OFFICIAL_BRIEF.md # Tổng hợp đề thi, tiêu chí, giải thưởng, BGK
│   │   ├── RULES_COMPLIANCE.md # Quy định thể lệ & checklist tránh bị loại
│   │   └── TOPIC_DEEP_ANALYSIS.md # Phân tích sâu đề bài & 5 hướng giải pháp
│   ├── research/             # Báo cáo nghiên cứu của Hydrogen & Lead Eng
│   ├── design/               # UI brief, mockup HTML, ảnh trước/sau redesign (T-042)
│   └── architecture/         # Thiết kế hệ thống, API spec, eval plan
├── src/                      # Mã nguồn sản phẩm
├── data/                     # Dữ liệu mô phỏng hợp pháp + metadata nguồn
├── tests/                    # Automated tests & AI evaluation benchmarks
├── scripts/                  # Scripts tiện ích & đóng gói submission zip
└── deliverables/             # 4 thành phần bài nộp bắt buộc
    ├── README.md             # Checklist & ràng buộc cứng cho 4 deliverables
    ├── product-guide/        # PDF hướng dẫn <= 1 trang A4 + link + acc demo
    ├── pitch-deck/           # Slide PDF <= 10 trang (cố định cho Chung kết!)
    ├── demo-video/           # Video MP4 <= 3 phút quay sản phẩm chạy thật
    └── submission-zip/       # Gói .zip mã nguồn sạch để nộp BTC
```
