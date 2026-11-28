# Handoff — T-048 Nâng cấp mobile: giao việc đợt 1 (`28/11 22:45`)

- **Từ:** Claude (Opus 5.5) — Orchestrator · **Nhánh gốc:** `main @ 517e3d0` (spec + plan đã commit, chưa push).
- **Spec:** [2026-11-28-mobile-community-assistant-upgrade-design.md](../../docs/superpowers/specs/2026-11-28-mobile-community-assistant-upgrade-design.md) (APPROVED) · **Plan:** [2026-11-28-mobile-community-assistant-upgrade.md](../../docs/superpowers/plans/2026-11-28-mobile-community-assistant-upgrade.md) (15 task).
- **Thay cho:** [rust-anything-and-direction](./20261128-2105_orchestrator_rust-anything-and-direction.md).
- **Sổ theo dõi (nguồn sự thật khi bị ngắt):** `.superpowers/sdd/2026-11-28-mobile-community-assistant-upgrade/progress.md` — phân công, pre-flight scan, ruling, tiến độ. Brief/report/log/review của từng task nằm cùng thư mục (git-ignored).

## 1. Cách vận hành (Team Lead 28/11)
- Mỗi agent một worktree + nhánh riêng, chạy song song trên file không chồng nhau; **không agent nào push/merge** hay sửa `.ai/*`, `README.md`.
- Review từng task: một phiên `codex exec` mới đọc brief + report + gói diff (Independent Reviewer). Orchestrator xử lý vòng sửa, merge `--no-ff` vào `main`, chạy toàn bộ test.

| Agent | Lệnh | Worktree / nhánh | Đợt 1 |
| :--- | :--- | :--- | :--- |
| Codex (Lead Engineer) | `codex exec -m gpt-6.2-sol -c model_reasoning_effort="xhigh" --approve-for-me --add-dir <ws> -C <wt> -o <ws>/codex-w1-last.md "<đọc prompt>"` | `.worktrees/m-codex` · `feat/m-codex` | Task 1 (ADR-010 + kiểu + repo in-memory), 2 (migration 004 + repo Supabase), 3 (che thông tin, xếp hạng) |
| Antigravity (Lead Developer) | `agy --model gemini-4-neon-xhigh --effort xhigh --add-dir <ws> -p "<đọc prompt>"` | `.worktrees/m-antigravity` · `feat/m-antigravity` | Task 5 (khung app 2 chế độ, `/kiem-tra`), 6 (camera QR) |
| Gemini 4 Hydrogen (Code Worker & Researcher) | `agy --model gemini-4-hydrogen-xhigh --effort xhigh --add-dir <ws> -p "<đọc prompt>"` | `.worktrees/m-hydrogen` · `feat/m-hydrogen` | Task 10 (tra số liệu chính thức + file dữ liệu) |

Lưu ý lệnh: `codex exec` không nhận `--approve-for-me` cùng `-s`; `agy` phải đặt prompt **ngay sau** `-p`.

## 2. Việc tiếp theo
1. Khi từng agent báo xong: review từng task bằng `codex exec` mới → vòng sửa nếu cần → merge.
2. **Task 10 cần Team Lead duyệt** bảng số điện thoại/số tài khoản trong `task-10-report.md` trước khi merge.
3. Đợt 2 (`29/11`–`30/11`): Codex Task 4; Antigravity Task 7, 8 (8 sau khi Task 4 merge); Hydrogen nội dung `awareness.json` (Task 14). Đợt 3: Codex Task 13, 11; Antigravity Task 9, 12, 14; Claude Task 15.
4. Migration `004` chạy trên Supabase production và deploy chỉ ở Task 15, có Team Lead đồng ý.
