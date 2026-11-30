# HANDOFF — Claude sửa QA-U1/U2/M1/M2

- Thời gian (GMT+7): 30/11/2026 15:05.
- Từ: Claude (Opus 5.5) — Orchestrator; Team Lead giao tiếp quản lượt sửa QA từ Codex (ROSTER #22–#23).
- Tới: Team Lead duyệt → commit/merge; hoặc agent tiếp theo.
- Report: `.ai/reports/20261130-1505_orchestrator_claude-qa-ui-fixes.md`.

## Trạng thái

- Nhánh `codex/ui-qa-fixes-20261130` (từ main `503c075`): **toàn bộ thay đổi chưa commit**, gồm 8 file mã nguồn, test của Codex, tài liệu điều phối (AGENTS/CLAUDE/ROSTER/STATE/BACKLOG/README/smoke/handoff/report).
- 1088/1088 test (tuần tự), typecheck, build PASS; kiểm tra lại trên trình duyệt ở 375/1366: cả 4 lỗi đạt.
- Không có lock nào khác đang mở. Không gọi agent.

## Việc tiếp theo (chờ Team Lead OK từng bước)

1. Commit lượt sửa trên nhánh này, merge `--no-ff` vào main, chạy lại test/build trên main.
2. Rà soát cuối: các mục hoãn (R2-3, nudge), chữ nhỏ ở trạng thái sau khi gửi của GuardianCoSignDrawer, docs/guide.
3. Team Lead duyệt migration `004` + seed 12 bài trên Supabase thật → deploy production (Vercel MCP `create_deployment` từ main) → T-016 smoke 375/1366 + điện thoại/camera thật qua HTTPS.
4. **Song song, gấp:** T-017 Slide, T-018 Video, T-019 điền link + xuất PDF hướng dẫn. Hạn nội bộ 03/12 18:00.

## Lưu ý

- Giữ nguyên các file untracked: `.impeccable/config.json`, `.impeccable/sketches/`, `deliverables/product-guide/FinShield_AI_Huong_Dan_Su_Dung.{html,pdf}`.
- Preview cũ của Codex ở cổng 4317 có thể vẫn chạy (Claude không được phép dừng nó).
- Cấu hình preview tạm cổng 4318 đã được gỡ khỏi `.claude/launch.json`.
