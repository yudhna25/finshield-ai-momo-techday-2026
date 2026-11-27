# HANDOFF 20261127-1410 — Tier B (ADR-008, T-041) đã merge vào main

- **From:** Claude (Opus 5.5), Orchestrator.
- **To:** Team Lead + Codex + Antigravity.
- **main:** `b405e0f`. Merge Codex `242f5ca` → merge Antigravity `eaa6557` → sửa của Orchestrator `b4f281e`, `3247155`, `b405e0f`.
- **Production:** https://finshield-ai-phi.vercel.app @ `f16fb51` (`dpl_2gdLqJvYJfxdfPeamiGMMrTEUnL9`, READY, `sin1`; nhãn + lời khuyên mua bán đã kiểm tra trên production). Report: [tier-b-closeout](../reports/20261127-1410_orchestrator_tier-b-closeout.md).

## Đã xong

| Hạng mục | Ai | Kết quả |
| :--- | :--- | :--- |
| B1 `/story` 5 chương | Antigravity | Cuộn kể chuyện: vấn đề → bằng chứng → gia đình → Ops HITL → tác động & Trust. Tôn trọng `prefers-reduced-motion`. Link "Câu chuyện 60s" trên `/`. |
| B2 lừa đảo mua bán online (backend) | Codex | 5 tín hiệu `psych-marketplace-*` (giá bất thường, không COD/kiểm hàng, sắp hết hàng, kéo sang Zalo/Telegram, đòi trả trước). Chỉ bật khi có trả trước **hoặc** từ chối kiểm hàng **và** ≥ 2 dấu hiệu. 8 ca mới chỉ ở tập `dev`. |
| B2 preset #5 + ảnh mẫu (UI) | Antigravity | `extra-presets.ts` (không sửa `src/shared/mocks.ts`), `public/samples/sample-marketplace-listing.png` hư cấu, có nhãn Demo. |
| B3 Policy Drafter theo ngưỡng NHNN | Codex | Số tiền ≥ 10 triệu → gợi ý `minAmountVnd: 10000000` + `REQUIRE_GUARDIAN`, mô tả "Ngưỡng tham chiếu QĐ 2345/QĐ-NHNN". Có `psych-active-call` → thêm `requireOnCall`. Luôn kèm ≥ 1 điều kiện định danh; vẫn `DRAFT_BY_AI`. |
| B4 Shield Pulse | Antigravity | Nhịp khiên trên hero `/` đổi theo mức rủi ro và cuộc gọi. |
| B5 Khoá chuyển tiền 30 phút | Antigravity | Chỉ hiện khi CRITICAL **và** đang nghe máy lạ. Lưu `localStorage`, ghi rõ "Mô phỏng — trong ứng dụng thật sẽ khoá ở tầng ví". |
| SIMO-ready trên `/developers` | Antigravity | Bảng ánh xạ tín hiệu + JSON mẫu `proposedFormat: true`, `liveInterbankIntegration: false`. Không tuyên bố đã tích hợp. |
| Sửa của Orchestrator | Claude | `/story`: thẻ p95 L1 `< 1 ms` → `< 50 ms` (đo được ~35 ms trên holdout có ảnh); `WCAG AAA` → `Tương phản cao` (chưa có kiểm định AAA). README §7 thêm ảnh mẫu thứ 4. |

## Kiểm chứng

- `main`: 52/52 file, **364/364 test**; `tsc`, `next build` xanh (`/story` 10,8 kB).
- Holdout deterministic không đổi: CRITICAL 6/6, FPR 0/17, injection 4/4, HIGH 7/20, Ops drafts 6/6.
- Dev deterministic: 8/8 ca mua bán đúng kỳ vọng; FPR 1/27 chỉ `clean-13` (đã có từ trước).
- Preset #5 (chỉ tầng 1): **CRITICAL 85** — hối thúc "15 phút" + 4 tín hiệu mua bán → khuyến nghị dừng giao dịch. Tin rao chỉ có 1–2 dấu hiệu vẫn ở CAUTION.

## Production (`b405e0f`)

- Health `ok`/`supabase`/`warnings: []`; `/trust` và `/story` hiện HIGH **15/20 · 75%** (live holdout 27/11 14:09).
- Preset #5 với Vision thật: **95/100 CRITICAL**, Kill-Chain **3/4 pha** (Mồi nhử 2 · Cô lập 2 · Hối thúc 2), bằng chứng hiện cụm từ khớp ("rẻ bất thường", "không cho cod", "chuyển tiền đặt cọc", "nhắn zalo"), ~9 s.

## Lưu ý / P2

- ~~Nhãn loại lừa đảo của preset #5 là "Giả danh Shipper…"~~ và ~~lời khuyên CRITICAL chung chung~~ → **đã sửa** bằng `src/lib/typology-display.ts`: khi có `psych-marketplace-*` (typology `URGENCY_IMPERSONATION`, không SAFE) hiển thị "Lừa đảo mua bán online · Ép cọc, chuyển khoản trước" và lời khuyên riêng (không cọc trước, mua qua sàn/COD kiểm hàng, không sang Zalo/Telegram). Áp dụng cho `VerdictHeroCard` và tóm tắt gửi người thân (`buildRiskSummary`). `typology` trong verdict/API giữ nguyên.

- `docs/research/EVAL_RESULTS.md` vẫn là bản deterministic cũ (82 ca, 26/11); số chính thức nằm ở `/trust` và báo cáo này.
- Worktree `.worktrees/{codex,antigravity}` còn giữ (nhánh `feat/tierb-*` đã merge).
