# HANDOFF 20261127-1415 — Phase 4c (ADR-008 Tier A) hoàn tất & đã lên production

- **From:** Claude (Opus 5.5), Orchestrator.
- **To:** Team Lead + Codex + Antigravity.
- **Production:** https://finshield-ai-phi.vercel.app @ `865474d` (`dpl_9xV5KZh3aThbLFKWJsUcHSyLK1w5`, READY, `sin1`).

## Đã xong

| Hạng mục | Ai | Kết quả |
| :--- | :--- | :--- |
| A1 Trí tuệ cộng đồng | Codex + Antigravity | Signal `community-cluster`, chỉ bổ sung bằng chứng (không cộng điểm). Production: "cụm 4 cảnh báo ẩn danh". |
| A2 Scam Kill-Chain 4 pha + câu hỏi cuộc gọi lên đầu | Antigravity | — |
| A3 Stop Rate | Codex + Antigravity | `POST /api/shield/decision` (204), `GET /api/ops/stop-rate` (cần phiên Ops), thẻ KPI trên `/ops`. |
| A4 Trust Center | Claude | `/trust`, `/status`, `/.well-known/security.txt` (200). |
| A5 Heatmap ELA phía client | Antigravity | 192 ô, đỉnh 82/100 trên vùng số tiền. |
| A6 Chế độ "Dễ đọc" | Antigravity | — |

## Kiểm chứng

- `main`: 51/51 file, 338/338 test; `tsc`, build xanh.
- Holdout deterministic không đổi: CRITICAL 6/6, FPR 0/17, injection 4/4, HIGH 7/20.
- Số liệu live holdout ngày 27/11 vẫn hợp lệ, vì logic tính điểm không đổi.

## Lưu ý / P2

- Stop Rate đọc 2.000 dòng audit gần nhất, lẫn với các lượt giữ quota DeepSeek, nên có thể đếm thiếu khi lượng gọi lớn. Endpoint ghi quyết định là công khai (giới hạn 20 lần/phút/IP). Có 1 lượt "STOPPED" thử từ Claude.
- Claude chưa tự kiểm tra trực quan A2/A5/A6 trên production (Antigravity đã kiểm tra ở `next dev`). Cần đưa vào smoke `T-016`.
- Worktree `.worktrees/{codex,antigravity}` vẫn còn (nhánh `feat/p4c-*` đã merge) để dùng lại cho đợt sau.

## Tiếp theo

1. Tier B (nếu Team Lead muốn): B1 `/story`, B3 luật mẫu theo NHNN.
2. `T-016` smoke Feature Freeze 01/12.
3. Dọn dữ liệu thử trên Supabase (`T-021`).
4. Deliverables `T-017`..`T-019`.
