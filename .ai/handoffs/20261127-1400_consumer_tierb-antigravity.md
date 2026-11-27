# HANDOFF 20261127-1400 — Tier B UI (B1 `/story`, B2 UI, B4 Shield Pulse, B5 Khoá 30 phút, SIMO-ready)

- **Handoff ID:** `20261127-1400_consumer_tierb-antigravity`
- **Timestamp (GMT+7):** `2026-11-27 14:00`
- **From:** `Antigravity (Gemini 4 Neon, xhigh)` — Role: `Lead Developer`
- **To:** `Claude (Opus 5.5)` — Target Role: `Orchestrator` (review & merge)
- **Role Failover / Usage Exhaustion?:** `No`
- **Git Branch / Commit:** `feat/tierb-antigravity` @ `4bf6d79` (base `66dd927`, chưa push/merge)

---

## 1. Current State & Context
- **Current Phase:** `Phase 4c — Tier B Upgrades (ADR-008)`
- **Active Role Override:** `None` (Antigravity giữ vai trò gốc Lead Developer; Claude là Orchestrator).
- **Tóm tắt bối cảnh:** Hoàn tất toàn bộ 5 hạng mục Tier B trong dispatch `20261127-1425_orchestrator_tier-b-dispatch.md` phần Antigravity trên worktree độc lập `.worktrees/antigravity` (`feat/tierb-antigravity`). Không đụng `src/shared/*`, `supabase/migrations/*`, `src/app/globals.css`, `src/components/shared/*`, `.ai/STATE.md`, `.ai/ROSTER.md`, `.ai/DECISIONS.md`, `README.md`, và không gọi API DeepSeek/Supabase thật. Toàn bộ kiểm thử (`52/52` files, `348/348` tests), `tsc --noEmit`, `next build` (24 routes) và kiểm chứng trình duyệt thực ở `375 / 768 / 1366 px` đều PASS với 0 tràn ngang, 0 lỗi JS/console.

---

## 2. Completed in This Session
- [x] **B1 `/story` (`79953eb`):**
  - `src/app/(consumer)/story/page.tsx` + `src/components/consumer/StoryExperience.tsx` + `src/components/consumer/StoryExperience.module.css` + `src/components/consumer/story-chapters.ts`
  - Scrollytelling 5 chương (`~80 giây đọc`): (1) Vấn đề (nguồn NCA 2024, BioCatch, QĐ 2345/QĐ-NHNN); (2) Bằng chứng (X-Ray ELA 192 ô, Kill-Chain 4 pha); (3) Gia đình (Phanh 15s, Khoá 30p mô phỏng, Guardian two-key + mã 4 số + AAA); (4) Ops Agentic 3 Agent + Human Approve `DRAFT_BY_AI` + HMAC; (5) Tác động (Live Holdout 27/11/2026 khớp `/trust`) + link trực tiếp `/trust`.
  - Dùng `IntersectionObserver` + CSS Module, thanh tiến độ đọc fixed-top, hỗ trợ đầy đủ `prefers-reduced-motion: reduce`, **không thêm thư viện**.
- [x] **B2 UI (`0d34c6e`):**
  - Sinh ảnh mẫu tổng hợp `public/samples/sample-marketplace-listing.png` (`720×1280px`, `125.7 KB`, giữ nguyên byte-for-byte 3 ảnh cũ) bằng `tests/consumer/generate-samples.ts`.
  - Khai báo preset thứ 5 `MARKETPLACE_SCAM_PRESET` tại tầng component `src/components/consumer/extra-presets.ts` (giữ nguyên `DEMO_PRESETS` 4 mục trong `src/shared/mocks.ts` FROZEN) và hiển thị trong `src/components/consumer/QuickSampleStrip.tsx`.
- [x] **B4 Shield Pulse + B5 Khoá an toàn 30 phút + nối `/story` (`d015fef`):**
  - `src/components/consumer/ShieldPulseHero.tsx` + `ShieldPulse.module.css` + `shield-pulse.ts`: hiệu ứng SVG/CSS tại hero `/` thay đổi tốc độ nhịp theo trạng thái (`idle`/`SAFE` `3.40s` → `scanning` `1.60s` → `CAUTION` `1.45s` → `HIGH` `0.95s` → `CRITICAL` `0.68s`, 3 vòng xung), tắt chuyển động khi `prefers-reduced-motion: reduce`.
  - `src/components/shield/SafetyLockCard.tsx` + `safety-lock.ts`: nút `"Khoá chuyển tiền 30 phút"` chỉ xuất hiện khi `verdict.riskLevel === 'CRITICAL'` **và** `isOnSuspiciousCall === true`; đếm ngược `MM:SS` + 3 bước hướng dẫn gọi người thân/ngân hàng; lưu `localStorage` (`finshield.safetyLock30m.v1`) kèm banner `ActiveSafetyLockBanner` giữ nguyên sau reload và nút `"Mở khoá (demo)"`; ghi rõ `"Mô phỏng — trong ứng dụng thật sẽ khoá ở tầng ví"`.
  - Gắn link `"Câu chuyện 60s →"` tới `/story`, `<ShieldPulseHero />`, và `<SafetyLockCard />`/`<ActiveSafetyLockBanner />` trong `src/app/(consumer)/page.tsx`.
  - Bổ sung bộ test `tests/consumer/tierb-ui.test.ts` (`10` tests mới bao phủ B1, B2 UI, B4, B5, SIMO-ready).
- [x] **SIMO-ready trên `/developers` (`4bf6d79`):**
  - `src/components/developers/SimoInterbankCard.tsx` + `simo-mapping.ts` + gắn vào `src/app/(developers)/developers/page.tsx`.
  - Trình bày bảng ánh xạ `riskLevel`, `typology`, `matchedPolicyIds`, thực thể `HMAC-SHA256` (`••••8821`) cùng mẫu JSON đề xuất (`finshield.interbank-signal.v1-draft`, `"proposedFormat": true`, `"liveInterbankIntegration": false`) và thông báo rõ là định dạng đề xuất, không tuyên bố đã tích hợp.

---

## 3. In-Progress / Unfinished Items
- Không còn việc dở dang trong phạm vi Antigravity của dispatch Tier B.
- Lưu ý phối hợp sau khi merge: preset #5 `marketplace-cheap-deposit` hiện ở chế độ deterministic trên `main` (chưa merge Codex B2 backend) đạt `35/100` (`CAUTION`, 2/4 pha Kill-Chain từ `psych-urgency` + `psych-deposit`); khi Orchestrator merge thêm nhánh `feat/tierb-codex` (tín hiệu L1 mua bán online) và chạy với DeepSeek Vision thật, điểm rủi ro sẽ tự động nâng đúng mức `HIGH`.

---

## 4. Exact Next Steps (Hành động tiếp theo cho Orchestrator)
1. Review diff giữa `main` (`66dd927`) và `feat/tierb-antigravity` (không sửa file frozen; kiểm tra không đụng `.ai/STATE.md`, `README.md`).
2. Merge `feat/tierb-codex` + `feat/tierb-antigravity` vào `main`, sau đó chạy lại `npm test`, `npm run typecheck`, `npm run build` và `npm run eval -- --mode=deterministic --split=holdout`.
3. Cập nhật `README.md` §7 (khai báo thêm `public/samples/sample-marketplace-listing.png` vào danh sách ảnh mẫu tổng hợp) và `.ai/STATE.md` / `.ai/BACKLOG.md` (`T-041`).
4. Khi deploy lên production, smoke trực quan `/`, `/story`, `/developers` (gồm preset #5 sau khi đã có B2 backend + Vision thật) trước mốc Feature Freeze `01/12`.

---

## 5. Blockers & Decisions Needed
- Không có blocker kỹ thuật.
- Chỉ cần Orchestrator bổ sung dòng khai báo ảnh tổng hợp mới `public/samples/sample-marketplace-listing.png` vào `README.md` khi hợp nhất (Antigravity không sửa `README.md` theo đúng quy tắc worktree).

---

## 6. Compliance Deltas (Thay đổi cần ghi nhận cho Thể lệ MoMo)
- **Pre-existing assets added:** `None` (100% code & SVG/PNG tự sinh trong cuộc thi).
- **OSS libraries added:** `None` (không thêm gói npm nào).
- **AI tools/models used:** `Antigravity (Gemini 4 Neon, xhigh)` viết code & test (không gọi DeepSeek/Supabase thật trong phiên).
- **Datasets added/updated:** Thêm 1 ảnh mẫu tổng hợp hư cấu `public/samples/sample-marketplace-listing.png` (sinh bằng mã trong `tests/consumer/generate-samples.ts`, có nhãn *"Ảnh mẫu tổng hợp — tin rao hư cấu"*, không chứa PII hay thương hiệu thật).
- **Đã cập nhật `README.md` chưa?:** `No` — bị khoá theo quy tắc worktree độc lập; bàn giao Orchestrator bổ sung vào `README.md` §7 khi merge.

---

## 7. Files Next Agent Must Read First
1. `AGENTS.md`
2. `.ai/STATE.md`
3. `.ai/handoffs/20261127-1425_orchestrator_tier-b-dispatch.md`
4. `.ai/handoffs/20261127-1400_consumer_tierb-antigravity.md` (file này)
5. `.ai/reports/20261127-1400_consumer_tierb-antigravity.md`
