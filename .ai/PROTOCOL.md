# Multi-Agent Operating Protocol

Quy trình vận hành chuẩn để **Claude**, **Codex**, **Antigravity**, và **Gemini 4 Hydrogen** phối hợp trơn tru, không giẫm chân lên nhau và không mất ngữ cảnh khi đổi phiên / hết usage.

---

## 1. Session Boot Sequence (Bắt buộc)

Mỗi lần một agent bắt đầu phiên làm việc mới:
1. Đọc `AGENTS.md` (hiến chương & ràng buộc cuộc thi).
2. Đọc `.ai/ROSTER.md` (xác nhận vai trò hiện tại của chính mình và ai đang giữ `Orchestrator`).
3. Đọc `.ai/STATE.md` (kiểm tra phase hiện tại, task locks, blockers, pending inputs).
4. Đọc file mới nhất trong `.ai/handoffs/` (nắm trọn bối cảnh bàn giao ngay trước đó).
5. Đọc `.ai/DECISIONS.md` và `.ai/BACKLOG.md`.
6. Nếu được giao tiếp quản vai trò của một agent vừa hết usage: cập nhật `.ai/ROSTER.md` + `.ai/STATE.md` **trước khi** làm việc chuyên môn.

---

## 2. File Ownership, 3-Human Swimlanes & Task Locks

Để **3 thành viên (M1, M2, M3)** và **4 AI Agents** làm việc song song mà không đè file (xem chi tiết tại `docs/architecture/TEAM_WORKFLOW.md`):
- **Khóa phạm vi theo 3 Swimlanes:**
  - `Lane 1 (M1 — Core AI & Security)`: `src/lib/{ai,detectors,policy,graph}/`, `data/`, `tests/evals/`. Track tiến độ tại `.ai/lanes/lane-1-core.md`.
  - `Lane 2 (M2 — Consumer Shield)`: `src/app/(consumer)/`, `src/components/{consumer,shield}/`, `src/app/api/shield/`, `deliverables/product-guide/`. Track tiến độ tại `.ai/lanes/lane-2-consumer.md`.
  - `Lane 3 (M3 — Ops Workspace & Infra)`: `src/app/(workspace)/`, `src/components/{workspace,simulator}/`, `src/app/api/workspace/`, `src/lib/db/`, `deliverables/{pitch-deck,demo-video}/`. Track tiến độ tại `.ai/lanes/lane-3-workspace.md`.
- **Không sửa chéo vào `.ai/STATE.md` khi đang chạy song song:** Mỗi lane chỉ cập nhật file `.ai/lanes/lane-<X>-*.md` của mình; `Orchestrator` tổng hợp lại vào `.ai/STATE.md`.
- **Phân tách thư mục nghiên cứu:** `docs/contest/` do `Orchestrator` quản lý; `docs/research/` tạo file riêng theo chủ đề (`R01*`, `R02*`, `R03*`); `docs/architecture/` do `Lead Engineer` chủ trì.

---

## 3. Handoff & Report Mandate (Quy tắc Bàn giao & Báo cáo)

> **BẮT BUỘC:** Sau **mỗi task lớn hoàn thành** HOẶC **trước khi kết thúc mỗi phiên** (đặc biệt khi sắp hết usage), agent PHẢI tạo đủ **cả 2 tài liệu**:

1. **Handoff** (`.ai/handoffs/YYYYMMDD-HHMM_<lane>_<slug>.md` dùng mẫu `.ai/templates/HANDOFF_TEMPLATE.md`):
   - Tập trung cho **agent/thành viên kế tiếp**: trạng thái hiện tại, file vừa sửa, việc làm dở, bước tiếp theo cụ thể tới từng đường dẫn file, cảnh báo/blocker, và danh sách file cần đọc đầu tiên.
2. **Report** (`.ai/reports/YYYYMMDD-HHMM_<lane>_<slug>.md` dùng mẫu `.ai/templates/REPORT_TEMPLATE.md`):
   - Tập trung cho **Human Team & Orchestrator**: tóm tắt kết quả, danh sách file/deliverables, bằng chứng kiểm thử thực tế (lệnh đã chạy, output, pass/fail), quyết định/đánh đổi kỹ thuật, kiểm tra tuân thủ thể lệ MoMo, và burn-down backlog.

Quy ước đặt tên mới (từ phiên sau `001`): dùng timestamp chống trùng **`YYYYMMDD-HHMM_<lane>_<slug>.md`** (trong đó `<lane>` là `orchestrator`, `core`, `consumer`, hoặc `workspace`), và ghi rõ cả `Human Owner + AI Agent` ở mục `From:`.

---

## 4. Usage-Exhaustion Failover Procedure

Khi một agent xoay vòng (**Claude**, **Codex**, **Antigravity**) báo gần hết usage hoặc bị dừng đột ngột:
1. Nếu kịp phản hồi: xuất ngay handoff + report khẩn ghi rõ trạng thái dở dang ở dòng nào, file nào, test nào chưa chạy.
2. Agent tiếp quản (theo Ma trận trong `.ai/ROSTER.md`):
   - Cập nhật `.ai/ROSTER.md` (đánh dấu agent cũ `OUT OF USAGE`, ghi dòng mới vào `Role Override History`).
   - Cập nhật `.ai/STATE.md` (cập nhật cột Active Role & kiểm tra `Active Task Locks`).
   - Kiểm tra `git status` / `git diff` nếu agent trước dừng giữa chừng để dọn hoặc hoàn thiện phần code dở.

---

## 5. Continuous Compliance Logging (Điều 12 & Điều 28)

BTC MoMo yêu cầu khai báo đầy đủ trong `README.md`: Tài sản có sẵn, Thư viện mã nguồn mở, Công cụ AI, Nguồn dữ liệu & Căn cứ pháp lý.
- **Nguyên tắc:** Thêm bất kỳ package/dataset/asset/model AI nào -> cập nhật ngay bảng tương ứng trong `README.md` ngay trong cùng phiên đó. Không dồn tới ngày `03/12`.

---

## 6. Git & Commit Convention

Format commit chuẩn:
```text
[<agent>/<active-role>] <type>: <short summary>
```
Ví dụ:
- `[antigravity/acting-orchestrator] chore: initialize multi-agent workspace and topic analysis`
- `[codex/lead-engineer] feat: implement policy-guarded payment agent core`
- `[hydrogen/researcher] docs: benchmark scam-detection datasets and latency`
- `[claude/orchestrator] docs: lock ADR-001 and Phase 2 sprint plan`
