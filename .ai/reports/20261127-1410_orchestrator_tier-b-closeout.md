# REPORT 20261127-1410 — Orchestrator: Tier B (ADR-008, T-041) merge, live eval, production

- **Agent:** Claude (Opus 5.5), Orchestrator.
- **Yêu cầu:** "Làm Tier B" → "tiếp tục làm những công việc còn lại nhé".
- **Handoff:** [20261127-1410_orchestrator_tier-b-closeout](../handoffs/20261127-1410_orchestrator_tier-b-closeout.md).

## 1. Điều phối

| Bước | Kết quả |
| :--- | :--- |
| Dispatch | `66dd927` — Codex (`feat/tierb-codex`) và Antigravity (`feat/tierb-antigravity`) chạy song song qua `codex exec` / `agy -p` trong worktree riêng. |
| Review Codex | Đúng phạm vi: `psychology-cues.ts`, `consumer-agent.ts`, `ops-agents.ts`, test core, 8 ca **chỉ dev**. Merge `242f5ca`. |
| Review Antigravity | Đúng phạm vi: `/story`, component consumer/shield/developers, ảnh mẫu, test UI; không đụng `src/shared`, migrations, README. Merge `eaa6557`. |
| Sửa của Orchestrator | `b4f281e`: `/story` p95 `< 1 ms` → `< 50 ms`, `WCAG AAA` → `Tương phản cao`, README §7 thêm ảnh mẫu. `3247155`: bằng chứng tín hiệu mua bán hiện cụm từ khớp (trước đây lặp tiêu đề); gắn 5 tín hiệu mua bán vào Kill-Chain (giá rẻ, cọc trước → Mồi nhử; không COD/kiểm hàng, kéo sang kênh riêng → Cô lập; sắp hết hàng → Hối thúc). Commit sau: số liệu live holdout mới trên `/trust`, `/story`. |

## 2. Kiểm chứng

- `main`: 52/52 file, **364/364 test**; `tsc`, `next build` xanh.
- **Holdout deterministic:** CRITICAL 6/6 · FPR 0/17 · injection 4/4 · HIGH 7/20 · Ops drafts 6/6 (không đổi so với trước Tier B).
- **Dev deterministic:** 8/8 ca mua bán đúng kỳ vọng; FPR 1/27 chỉ `clean-13` (có từ trước).
- **Live holdout (43 ca, `deepseek-flash`, 27/11 14:09):** CRITICAL **6/6** · FPR **0/17** · injection **4/4** · HIGH **15/20 (75%)** (trước 14/20) · Ops drafts 6/6 · ~11,08 VND/ca · 24 ca dùng AI, 2 ca fallback · p95 L1 54 ms. Ghi `eval_runs` Supabase và `docs/research/EVAL_RESULTS.holdout.md`.
- **Production `b4f281e` (`dpl_H9R9g5RZMnJZjesZWMqM8D78jBQp`):** `/`, `/story`, `/developers`, `/trust`, `/status`, ảnh mẫu → 200; health `ok`/`supabase`/`warnings: []`. Preset #5 với Vision thật → **CRITICAL 92**, AI giải thích đọc đúng ảnh tin rao (giá rẻ, không COD/kiểm hàng, Zalo riêng, cọc 2 triệu trong 15 phút), ~61đ, 11,1 s.

## 3. Rủi ro / P2

- Lời khuyên CRITICAL mặc định chưa sát ngữ cảnh mua bán ("Liên hệ trực tiếp tổ chức qua kênh chính thức").
- Preset #5 tốn ~10 s cho bước Vision; chấp nhận được cho demo nhưng nên nói trước trong video.
- `docs/research/EVAL_RESULTS.md` vẫn là bản deterministic cũ (82 ca, 26/11). Số chính thức: `EVAL_RESULTS.holdout.md` (live) và `/trust`.
- Dữ liệu thử trên Supabase prod tăng thêm (preset #5, live eval) → dọn ở `T-021`.

## 4. Tiếp theo

1. `T-016` smoke Feature Freeze 01/12 (gồm kiểm tra trực quan A2/A5/A6 và Tier B).
2. `T-021` dọn dữ liệu thử.
3. Deliverables `T-017`..`T-019` (dùng số live holdout 15/20).
