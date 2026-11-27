# SESSION REPORT 20261127-1219 — Consumer UX, X-Ray ELA, T-030 UI & Responsive Hardening

- **Report ID:** `20261127-1219_consumer_antigravity-ux`
- **Date (GMT+7):** `2026-11-27 12:19`
- **Author:** `Antigravity (Gemini 4 Neon)` — Active Role: `Lead Developer`
- **Related Handoff:** `.ai/handoffs/20261127-1219_consumer_antigravity-ux.md`
- **Tasks Covered (`BACKLOG.md`):** `T-026`, `T-030` (UI), `T-032` (gồm `ADR-007` §3 & các bổ sung dispatch §6, §7, §8)

---

## 1. Executive Summary
Hoàn thành 100% hạng mục giao cho Lead Developer trên nhánh cô lập `feat/p4-antigravity-consumer-ux` (worktree `.worktrees/antigravity`, base `40942df`):
1. **`T-026` (P1-3):** Khắc phục triệt để lỗi ELA = 2/100 trên ảnh mẫu `sample-bill-tampered.jpg`; ảnh mới đạt **`elaScore = 75/100`**, kích hoạt signal `img-ela-anomaly` (CRITICAL, `+45 điểm`) với `bboxZone` khoanh đúng vùng số tiền `8.500.000 đ`, giữ nguyên EXIF `Adobe Photoshop 2026 (Synthetic Sample)` và dung lượng `107 KB`.
2. **`T-030` UI:** Bổ sung khối nổi bật **"AI giải thích"** cho signal `layer === 'VISION_AI'` (ưu tiên `id === 'ai-reason'`, tương thích ngược an toàn khi chưa có signal này) và thay nhãn `1 tầng · 0 ms` bằng **`Chặn ngay bằng luật phòng vệ — 0đ, không cần gọi AI`** khi khớp `policy-override` + `deterministic`.
3. **`T-032` (ADR-007 §3 + P2 + §6/§7/§8):** Đổi Phanh 15 giây sang cơ chế chỉ bật khi bấm **"Tiếp tục chuyển"**; thiết kế hành động riêng cho `RECEIPT_CHECK` (**"Không hoàn tiền — mở app ngân hàng kiểm tra biến động số dư"**) kèm ẩn Guardian và câu hỏi người chuyển tiền; tự điền tên mẫu trong drawer Người thân cho preset; sửa triệt để lỗi tràn ngang Navbar `640–901 px` (`scrollWidth === innerWidth` ở cả 6 mức `375/640/768/900/1024/1366 px`); làm tròn chi phí AI về đồng nguyên (`~24đ` / `< 1đ`); cập nhật nhãn passcode và thông báo fallback đích danh agent trên `/ops`.

Toàn bộ `45/45` test suite (`287/287` tests), `tsc --noEmit`, `next build` và kiểm chứng trình duyệt Chrome thật đều PASS.

---

## 2. Deliverables & Files Touched

| File / Artifact | Hành động | Mô tả ngắn |
| :--- | :--- | :--- |
| `tests/consumer/generate-samples.ts` | `Modified` | Đổi quy trình sinh bill sang nền JPEG `4:2:0` đa thế hệ (Q45→Q60) + dán patch số tiền chưa nén (`4:4:4`) + lưu cuối Q94 `4:4:4`, căn vùng số tiền khớp lưới ELA 8×8 |
| `public/samples/sample-bill-tampered.jpg` | `Modified` | Ảnh bill mới (`109.084 B`, `720×1280px`, EXIF Photoshop tổng hợp, ELA `75/100`) |
| `public/samples/sample-chat-shipper-4m.png`, `sample-quishing-qr.png` | `Modified` | Sinh lại đồng bộ từ `generate-samples.ts` (giữ nguyên nội dung & mã QR hợp lệ) |
| `tests/consumer/samples-validity.test.ts` | `Modified` | Thêm test bắt buộc `elaScore >= 65`, tồn tại `img-ela-anomaly` và tâm `bboxZone` nằm trong `BILL_AMOUNT_ZONE` |
| `src/components/shield/ReceiptForensicsOverlay.tsx` | `Modified` | Sửa nhãn badge ô khoanh để tín hiệu `img-ela-*` (layer `DETERMINISTIC`) hiển thị `#1 ELA 8×8` thay vì `#1 EXIF` |
| `src/components/shield/verdict-display.ts` | `Created` | Các hàm thuần có test: `getVisionAiSignals`, `getNonVisionSignals`, `isPolicyFastBlocked`, `formatAiCostVnd`, `isReceiptCheckVerdict` |
| `src/components/shield/VerdictHeroCard.tsx` | `Modified` | Thêm khối **"AI giải thích"** (`VISION_AI`), nhãn chặn nhanh bằng luật phòng vệ, hành động riêng cho `RECEIPT_CHECK`, làm tròn chi phí AI (`~24đ` / `< 1đ`) |
| `src/components/shield/AnalysisStreamCard.tsx` | `Modified` | Nhận prop `verdict?`, hiện nhãn `Chặn ngay bằng luật phòng vệ — 0đ, không cần gọi AI` thay cho `1 tầng · 0 ms`, thêm `flex-wrap` tránh tràn ngang |
| `src/components/shield/cooling-off.ts` | `Modified` | `shouldOfferCoolingOff` kiểm tra verdict `≥ CAUTION` và trả `false` cho `RECEIPT_CHECK` / `FAKE_RECEIPT` |
| `src/components/shield/CognitiveCoolingOffModal.tsx` | `Modified` | Đổi nút kích hoạt trong `CoolingOffStatus` thành **`Tiếp tục chuyển`** (manual-only theo ADR-007 §3) |
| `src/components/shield/GuardianCoSignDrawer.tsx` | `Modified` | Tự điền sẵn `Cô Hoa (Demo)` & `Anh Minh (Demo)` khi chạy preset (`presetDemo = true`) |
| `src/app/(consumer)/page.tsx` | `Modified` | Bỏ `setTimeout` tự mở Cooling-Off; truyền `verdict`/`channel`/`presetDemo`; thêm CTA chính `RECEIPT_CHECK` và ẩn Guardian + Cooling-Off khi kiểm tra biên lai |
| `src/components/shared/Navbar.tsx` | `Modified` | Sửa lỗi tràn ngang `640–901 px` bằng cách giữ layout 2 hàng đến `lg` (`lg:flex-nowrap`, `lg:order-2/3`) và ẩn telemetry pill ở `lg` (hiện ở `md` hàng 1 và `xl`) |
| `src/components/ops/AgentTraceStream.tsx` | `Modified` | Làm tròn chi phí AI (`formatOpsCostVnd`) và ghi rõ tên agent fallback + lý do (`phản hồi AI không hợp lệ hoặc quá thời gian`) |
| `src/app/(ops)/ops/page.tsx` | `Modified` | Đổi nhãn ô passcode sang `Mã truy cập trong Hướng dẫn sử dụng` và làm tròn `avgCostVnd` trên MetricCard |
| `tests/consumer/verdict-display.test.ts` | `Created` | 7 unit tests cho `T-030` UI & `T-032` (VISION_AI, policy-override, cost rounding, RECEIPT_CHECK, `/ops` fallback & passcode copy) |
| `tests/consumer/cooling-off.test.ts` | `Modified` | Cập nhật kiểm thử `shouldOfferCoolingOff` cho `RECEIPT_CHECK` / `FAKE_RECEIPT` và verdict `≥ CAUTION` |
| `tests/shared/navbar-theme.test.ts` | `Modified` | Thêm assertion chặn hồi quy `sm:flex-nowrap` trên `Navbar.tsx` |
| `.ai/lanes/lane-2-consumer.md`, `.ai/handoffs/20261127-1219_*`, `.ai/reports/20261127-1219_*` | `Created / Modified` | Cập nhật trạng thái Lane 2, Handoff và Báo cáo phiên |

---

## 3. Verification & Evidence (Bằng chứng kiểm chứng thực tế)

### 3.1. Automated Tests, Typecheck & Build
- `npm test` (`vitest run`) → **PASS `45/45` test files, `287/287` tests** (`12.66s`), gồm:
  - `tests/consumer/samples-validity.test.ts`: **7/7 PASS** (xác nhận `elaScore >= 65`, `img-ela-anomaly`, `bboxZone` trong `BILL_AMOUNT_ZONE`, EXIF Photoshop giữ nguyên, kích thước ≤ 1.5 MB).
  - `tests/consumer/verdict-display.test.ts`: **7/7 PASS**.
  - `tests/consumer/cooling-off.test.ts`: **3/3 PASS**.
  - `tests/shared/navbar-theme.test.ts`: **5/5 PASS**.
- `npm run typecheck` (`tsc --noEmit`) → **PASS (0 lỗi)**.
- `npm run build` (`next build`) → **PASS**, biên dịch đủ **20 routes** (`/` 28.1 kB, `/ops` 180 kB, `/developers` 11.5 kB, `/guardian/[token]` 6.78 kB).

### 3.2. Kiểm chứng trực quan trên trình duyệt Chrome thật (`next dev -p 3201`, in-memory)
Đã kiểm tra toàn diện qua Chrome Headless CDP ở nhiều kích thước màn hình và chạy lại cả 4 preset BGK (sau đó tắt server cổng `3201`, xác nhận cổng trống):

1. **Kiểm tra tràn ngang Navbar & trang (`/` và `/ops`):**
   - `375 px`: `scrollWidth = 375 === innerWidth = 375` (**PASS**)
   - `640 px`: `scrollWidth = 640 === innerWidth = 640` (**PASS**)
   - `768 px`: `scrollWidth = 768 === innerWidth = 768` (**PASS** — bố cục 2 hàng cân đối: hàng 1 gồm Logo + `4 luật đang bảo vệ` + `0/4` + nút Light/Dark; hàng 2 gồm pill 3 mục `Kiểm tra An toàn | Vận hành Ops | API Mở` dàn đều 100%)
   - `900 px`: `scrollWidth = 900 === innerWidth = 900` (**PASS**)
   - `1024 px`: `scrollWidth = 1024 === innerWidth = 1024` (**PASS** — bố cục 1 hàng thoáng, không chồng lấn)
   - `1366 px`: `scrollWidth = 1366 === innerWidth = 1366` (**PASS**)
   - Trang đang mở kết quả (`fake-bill-8m5`) ở `768 px` và `1366 px`: **0 px tràn ngang**.

2. **Mô tả ảnh chụp X-Ray có ô khoanh trên preset `fake-bill-8m5` (1366×980):**
   - **Cột trái — Khung `Soi pháp y hình ảnh (X-Ray)`:** Hiển thị biên lai `DEMO Bank` (`720×1280px · 107 KB · Nguyên byte ELA`) kèm thanh gạt `Vùng nghi vấn (1)` / `Ảnh gốc`. Trên nền ảnh biên lai, **ô khoanh đỏ-cam nổi bật với nhãn `#1 ELA 8×8`** (`left: 62.5%; top: 37.5%; width: 12.5%; height: 12.5%`) bám trực tiếp lên phần chữ số **`0 đ`** của hộp số tiền **`8.500.000 đ`**. Ngay dưới viewport là thẻ cảnh báo đỏ **`Phát hiện bất thường nhiễu nén ELA cục bộ (+45 điểm)`** — *"Điểm lệch ELA 8x8 đạt 75/100 tại vùng nghi ngờ chỉnh sửa"*, kèm chip `EXIF: Adobe Photoshop 2026 (Synthetic Sample)` và `SHA-256: 6811a7df694b…`.
   - **Cột phải — `VerdictHeroCard`:** Chấm **80/100 (`Rất nguy hiểm`)**, loại `Bill chuyển khoản / Biên lai giả mạo`, dòng `Khuyến nghị:` và nút CTA chính màu đen đều hiển thị **`Không hoàn tiền — mở app ngân hàng kiểm tra biến động số dư`**. Mục `Bằng chứng phát hiện (2)` liệt kê đủ EXIF + ELA `75/100`. **Không** có modal Phanh 15s tự bật, **không** hiển thị nút `Nhờ người thân duyệt` hay `Tiếp tục chuyển`, nút `Báo cáo ưu tiên cho Đội An ninh Ops` vẫn sẵn sàng, và dòng telemetry hiển thị gọn `Chi phí AI 0đ`.
   - *Ảnh chụp đối chứng lưu cục bộ ngoài repo tại artifact scratch (`xray-fake-bill-1366.png`, `navbar-768px.png`, `navbar-1024px.png`).*

3. **3 preset còn lại:**
   - **`shipper-4m-vneid`:** `AnalysisStreamCard` hiển thị nhãn **`Chặn ngay bằng luật phòng vệ — 0đ, không cần gọi AI`** (không còn `1 tầng · 0 ms`). Sau 1,2 giây modal Cooling-Off **không** tự bật; bấm **`Tiếp tục chuyển`** → mở ngay modal *"Hít thở chậm trước khi chuyển tiền"*. Bấm **`Nhờ người thân duyệt`** → drawer tự điền sẵn `Cô Hoa (Demo)` và `Anh Minh (Demo)`, nút *"Tạo link & mã đối chiếu Realtime"* sẵn sàng bấm ngay (`disabled: false`).
   - **`quishing-qr`:** Hiển thị nhãn chặn ngay bằng luật phòng vệ (`0đ`), không tự bật Cooling-Off, có nút `Tiếp tục chuyển`.
   - **`clean-lunch-250k`:** Hiển thị `SAFE` với `0đ chi phí AI`, không hiện `Tiếp tục chuyển` hay Guardian.
   - **`/ops`:** Không còn chuỗi `OPS_DEMO_PASSCODE` trên DOM; 0 px tràn ngang ở mọi bề rộng `640–1366 px`.

### 3.3. Trạng thái Git
- Nhánh: `feat/p4-antigravity-consumer-ux` (worktree `.worktrees/antigravity`, base `40942df`, chưa push, chưa merge):
  - `d3bd48f` — `[antigravity/lead-developer] fix: regenerate tampered bill sample for ELA >= 65 and X-Ray bbox (T-026)`
  - `166c7e3` — `[antigravity/lead-developer] feat: render VISION_AI explanation and policy fast-block label (T-030 UI)`
  - `b202b66` — `[antigravity/lead-developer] feat: refine cooling-off trigger, RECEIPT_CHECK UX, navbar wrap, and cost/ops copy (T-032)`
  - *(+ commit tài liệu closeout sau khi ghi báo cáo này)*

---

## 4. Key Findings, Decisions & Trade-offs
- **Vì sao kỹ thuật ELA mới ổn định và tự nhiên:** Trong `image-forensics.ts`, `computeGridEla` tái nén ảnh đầu vào bằng `sharp().jpeg({ quality: 90 })` (mặc định `4:2:0`) và tính độ lệch tuyệt đối trung bình trên lưới 8×8 (`elaScore = round((peak - median) * 4) >= 65`). Khi nền biên lai đã trải qua nén `4:2:0` đa thế hệ (Q45→Q60), tái nén Q90 hầu như không đổi; còn vùng số tiền dán mới lưu với sắc độ `4:4:4` trung tính độ sáng (nhìn bằng mắt thường gần như thẻ trắng mịn hơi ánh xanh ngọc, chữ `8.500.000 đ` sắc nét) tạo chênh lệch rõ khi hạ mẫu `4:2:0`, đẩy ELA lên `75/100` đúng vào vùng số tiền mà vẫn giữ ảnh gọn `107 KB`.
- **Phát hiện lỗi phụ trên `ReceiptForensicsOverlay`:** Trước đây badge ô khoanh chỉ kiểm tra `sig.layer === 'VISION_AI' ? 'ELA / Vision' : 'EXIF'`, khiến `img-ela-anomaly` (vốn thuộc `layer: 'DETERMINISTIC'`) bị gắn nhầm nhãn `#1 EXIF`. Đã sửa thành `#1 ELA 8×8` cho mọi tín hiệu `img-ela-*`.
- **Thiết kế Navbar `lg:flex-nowrap`:** Ở `640–901 px`, 3 cụm (`BrandLogo` + 3 pill điều hướng + cụm phải) rộng ~902 px nên ép `sm:flex-nowrap` gây tràn 134 px tại iPad dọc `768 px`. Chuyển breakpoint đơn hàng lên `lg` (1024px) và ẩn telemetry pill riêng ở dải `lg..xl` (1024–1279px) bảo đảm dư ~190 px lề thở tại `1024 px` trong khi `768 px` (2 hàng) và `1280/1366 px` (1 hàng) vẫn hiển thị đầy đủ badge `4 luật đang bảo vệ`.

---

## 5. Compliance & Risk Assessment (Thể lệ MoMo Tech Contest 2026)
- **Tuân thủ Thể lệ (Điều 10, 12, 28, 31):** Đạt 100%. Ảnh mẫu mới vẫn là dữ liệu tổng hợp 100% (`DEMO Bank`, `"Ảnh mẫu tổng hợp"`), không thêm thư viện ngoài, không lộ bí mật, không chạm file bị khóa ngoài phạm vi đã được Orchestrator phê duyệt (`Navbar.tsx` chỉ sửa lỗi tràn ngang theo `ADR-006` §1 + dispatch §7).
- **Rủi ro & Biện pháp giảm thiểu:**
  - *Phối hợp `T-030` UI ↔ Backend:* Khi nhánh Codex (`ai-reason`) chưa merge, `VerdictHeroCard` ẩn gọn khối `AI giải thích` mà không lỗi; ngay khi Codex merge + `T-034` sửa cắt JSON trên `deepseek-flash`, khối này sẽ hiện tự động cho mọi ca có `layer === 'VISION_AI'`.
  - *Câu `plainAdviceVi` ở chế độ deterministic cho `RECEIPT_CHECK`:* Do phạm vi nhánh không sửa `src/lib/ai/fallback.ts`, câu khuyên chung ở hộp trên vẫn giữ nguyên bản fallback, còn dòng `Khuyến nghị:` và nút CTA chính đã chỉ rõ *"Không hoàn tiền — mở app ngân hàng kiểm tra biến động số dư"*. Rủi ro thấp, dễ bổ sung 1 dòng ở `fallback.ts` nếu Orchestrator thấy cần.

---

## 6. Backlog & Timeline Status
- **Hoàn thành trong phiên (trên nhánh `feat/p4-antigravity-consumer-ux`, chờ Orchestrator merge):** `T-026`, `T-030` (UI), `T-032`.
- **Còn lại ở Phase 4b/5 (các lane khác & bước tiếp theo):** `T-024`, `T-028`, `T-030` backend (Codex), `T-034` (Claude), `T-015` live eval holdout, `T-016` Feature Freeze smoke `01/12`, deliverables `T-017..T-020`.
