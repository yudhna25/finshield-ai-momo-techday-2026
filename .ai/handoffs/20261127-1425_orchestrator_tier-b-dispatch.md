# HANDOFF 20261127-1425 — Dispatch Tier B (ADR-008)

- **From:** Claude (Orchestrator).
- **Base:** `main` @ commit chứa file này.
- **Nguồn:** [R03](../../docs/research/R03_benchmark_antiscam_and_ui_upgrade.md) §6 Tier B.
- **Quy tắc:** như dispatch [Phase 4c](./20261127-1310_orchestrator_phase4c-dispatch.md): worktree riêng, không push/merge, đúng phạm vi file, test/typecheck/build PASS, Handoff + Report.
- **FROZEN:** `src/shared/*` (gồm `DEMO_PRESETS` trong `mocks.ts`), `supabase/migrations/*`.
- **Hạn:** xong trong ngày 27/11; Feature Freeze 01/12.

## Codex — nhánh `feat/tierb-codex`

| Việc | Chi tiết | File được sửa |
| :--- | :--- | :--- |
| **B2 backend** | Bổ sung tín hiệu L1 cho **lừa đảo mua bán online**: giá rẻ bất thường, đòi cọc/chuyển khoản trước, không cho COD/kiểm hàng, hối thúc "chỉ còn 1 sản phẩm", chuyển sang Zalo/Telegram riêng. Dùng typology sẵn có (không thêm enum). Thêm ≥ 6 ca **chỉ vào split `dev`** trong `data/eval-cases.json` (không sửa holdout). | `src/lib/detectors/psychology-cues.ts`, `src/lib/ai/consumer-agent.ts`, `data/eval-cases.json`, `tests/core/*` |
| **B3** | Policy Drafter: khi `alert.amountVnd ≥ 10.000.000`, thêm lựa chọn điều kiện `minAmountVnd: 10000000` và gợi ý effect `REQUIRE_GUARDIAN`, mô tả "Ngưỡng tham chiếu QĐ 2345/QĐ-NHNN (> 10 triệu/lần)". Khi alert có tín hiệu cuộc gọi, thêm `requireOnCall: true`. Vẫn lọc theo `choices`, vẫn `DRAFT_BY_AI`. | `src/lib/ai/ops-agents.ts`, `tests/core/ops-agents.test.ts` |

Kiểm chứng: `npm run eval -- --mode=deterministic --split=holdout` không tụt (CRITICAL 6/6, FPR 0/17, HIGH ≥ 7/20).

## Antigravity — nhánh `feat/tierb-antigravity`

| Việc | Chi tiết | File được sửa |
| :--- | :--- | :--- |
| **B1 `/story`** | Trang scrollytelling 5 chương (60–90 giây đọc): (1) vấn đề (số liệu có nguồn công khai, ghi nguồn); (2) bằng chứng (X-Ray, kill-chain); (3) gia đình (Guardian two-key); (4) Ops agentic + con người duyệt; (5) tác động & Trust (link `/trust`). IntersectionObserver + CSS, tôn trọng `prefers-reduced-motion`, **không thêm thư viện**. Link tới `/story` từ trang `/`. | `src/app/(consumer)/story/*` (mới), `src/app/(consumer)/page.tsx`, `src/components/consumer/*` |
| **B2 UI** | Ảnh mẫu tổng hợp **tin rao bán hàng giá rẻ bất thường** (`public/samples/sample-marketplace-listing.png`, sinh bằng `tests/consumer/generate-samples.ts`) + preset thứ 5 khai báo ở tầng component (**không** sửa `src/shared/mocks.ts`). | `tests/consumer/generate-samples.ts`, `public/samples/*`, `src/components/consumer/*` |
| **B4 Shield Pulse** | Hiệu ứng SVG/CSS ở hero `/`: nhịp chậm khi an toàn, nhịp gấp theo mức rủi ro verdict; tắt khi reduced-motion. | `src/components/{consumer,shield}/*` |
| **B5 Khoá an toàn 30 phút (mô phỏng)** | Khi verdict CRITICAL **và** người dùng đang nghe điện thoại: nút "Khoá chuyển tiền 30 phút" → đếm ngược và hướng dẫn gọi người thân/ngân hàng; lưu `localStorage`; **ghi rõ "Mô phỏng — trong ứng dụng thật sẽ khoá ở tầng ví"**. | `src/components/shield/*` |
| **SIMO-ready** | Mục trên `/developers`: mô tả cách API v1 trả tín hiệu (riskLevel, typology, matchedPolicyIds, HMAC entity) để **có thể** chia sẻ với hệ thống cảnh báo liên ngân hàng; ghi rõ là định dạng đề xuất, **không** tuyên bố đã tích hợp. | `src/app/(developers)/developers/page.tsx`, `src/components/developers/*` |

Kiểm chứng giao diện ở 375 / 768 / 1366 px, không tràn ngang, không lỗi JS; `npm run dev -- -p 3201`.
