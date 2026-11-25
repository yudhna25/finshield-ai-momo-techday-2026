# Plan 2 (Lane 2 — Dương): Consumer & Family Shield UI + Product Guide Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng trọn vẹn sản phẩm B2C thật cho **Người dùng thanh toán số & Gia đình Việt Nam** tại `/` và `/guardian/[token]` với thẩm mỹ *Trustworthy Warm Light* đỉnh cao, hỗ trợ thả ảnh/link/VietQR thật, **Phanh nhận thức 15s**, **Người thân đồng duyệt Realtime**, tự đẩy tín hiệu ẩn danh sang `/ops`, 3 ảnh mẫu tổng hợp hợp pháp, và **Tài liệu Hướng dẫn 1 trang A4 PDF**.

**Architecture:** Next.js App Router route group `src/app/(consumer)/` gọi 4 API routes mỏng trong `src/app/api/shield/*`. Hoạt động độc lập 100% song song với Khanh nhờ cờ `USE_MOCK_AI=true` (`src/shared/mocks.ts`), sẵn sàng chuyển sang AI thật chỉ bằng 1 biến môi trường; kênh Người thân dùng **Server-Emitted Supabase Realtime Broadcast (`guardian:${token}`)** an toàn.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Tailwind CSS 4, `jsqr`, `lucide-react`, `@supabase/supabase-js` (Realtime), Vitest.

**Spec:** [`docs/superpowers/specs/2026-11-25-lane-2-duong-consumer-shield-spec.md`](../specs/2026-11-25-lane-2-duong-consumer-shield-spec.md)  
**Prerequisite:** Plan 0 (`src/shared/*`) đã merge lên `main`. Tạo nhánh `git checkout -b feat/consumer-shield-ui` trước Task 1.

## Global Constraints
- **Exclusive Write Scope:** Chỉ sửa trong `src/app/(consumer)/`, `src/components/consumer/`, `src/components/shield/`, `src/app/api/shield/`, `public/samples/`, `deliverables/product-guide/`, `tests/consumer/`. **Cấm sửa `src/lib/*` hoặc `src/app/(ops)/`.**
- **Real Product First:** Không làm khung điện thoại giả, không tường đăng nhập/OTP; phải chạy trên dữ liệu thật BGK tự tải lên; 4 nút mẫu chỉ là phụ trợ gọn phía dưới.
- **Vercel `4.5 MB` Limit & ELA Preservation:** Ảnh `<= 1.5 MB` và `<= 1600px` **truyền nguyên byte (`wasReencoded: false`)** để bảo toàn dấu vết ELA; chỉ nén Canvas (`wasReencoded: true`) khi lớn hơn ngưỡng.
- **Auto-Telemetry + No Duplicate:** Khi `risk >= 50`, `POST /api/shield/analyze` tự upsert `scam_alerts` (`source = 'AUTO_SIGNAL'`, đã che PII) theo `verdictId`; bấm *"Báo cáo"* chỉ gọi `POST /api/shield/report` gắn `user_reported = true` không tạo dòng trùng.
- **Guardian Security:** Trang `/guardian/[token]` dùng single-use decision + TTL 30 phút + Server Broadcast trên kênh `guardian:${token}`.
- **Product Guide Deliverable:** Đúng **<= 1 trang A4 PDF** (chứa link live + hướng dẫn test 3 phút cho BGK).

## Review Focus
1. **Large iPhone/Android photo (`6 MB`) uploaded on `/`:** `ImageCompressor.ts` phải đọc EXIF trước khi nén, nén xuống `< 1.5 MB`, gắn `wasReencoded: true`, không treo trình duyệt hay gây lỗi `413` trên Vercel. -> Pinned in **Task 1**.
2. **Small original tampered JPEG bill (`400 KB`) uploaded on `/`:** `ImageCompressor.ts` phải giữ nguyên byte gốc (`wasReencoded: false`), giải mã `jsqr` nếu có QR, tính `imageSha256`, giữ nguyên dấu vết ELA cho Lane 1. -> Pinned in **Task 1**.
3. **Guardian opens expired (`> 30 min`) or already-answered `/guardian/[token]` link:** API phải trả `409 Conflict` / `410 Gone` rõ ràng và UI hiện thông báo dễ hiểu bằng tiếng Việt thay vì nút bấm bị lỗi im lặng. -> Pinned in **Task 2 & Task 5**.
4. **User uploads malformed file type (e.g. `.pdf` or `.exe`) into image dropzone:** UI phải chặn ngay phía client với thông báo tiếng Việt thân thiện, không gửi rác lên API. -> Pinned in **Task 3**.
5. **Streaming SSE interrupted mid-way or slow network:** `AnalysisStreamCard` phải giữ trạng thái rõ ràng, hiện nút *"Thử lại"* sạch sẽ và không khóa cứng nút *"Kiểm tra ngay"*. -> Pinned in **Task 4**.

---

## File Structure

| File | Responsibility |
| :--- | :--- |
| `src/components/consumer/ImageCompressor.ts` | Đọc EXIF `softwareTag`, giải mã QR `jsqr`, tính `imageSha256`, pass-through `<= 1.5MB/1600px`, nén Canvas khi vượt ngưỡng, quản lý `clientSessionId` ẩn danh |
| `src/app/api/shield/analyze/route.ts` | POST SSE streaming gọi `analyzeShieldInput` (hoặc mock khi `USE_MOCK_AI=true`) + tự upsert `scam_alerts` khi `risk >= 50` |
| `src/app/api/shield/report/route.ts` | POST nâng cấp `user_reported = true` theo `verdictId` |
| `src/app/api/shield/guardian/route.ts` | POST tạo `guardian_requests` mới trả về `shareToken` & URL `/guardian/[token]` |
| `src/app/api/shield/guardian/[token]/route.ts` | GET chi tiết yêu cầu (kiểm tra TTL) & POST phản hồi 1 lần + phát Supabase Realtime Broadcast `guardian:${token}` |
| `src/app/api/shield/policies/active/route.ts` | GET danh sách & số lượng luật `ACTIVE` (chưa quá `6h`) để hiển thị huy hiệu `Lá chắn Trực tuyến` trên `/` |
| `src/components/consumer/UniversalShieldBox.tsx` | Khung nhập đa phương thức (text/link/VietQR + kéo-thả ảnh + khối tùy chọn chuyển tiền & công tắc đang nghe gọi) |
| `src/components/consumer/QuickSampleStrip.tsx` | 4 nút *"Thử nhanh tình huống phổ biến tại VN"* tải dữ liệu & ảnh mẫu thật |
| `src/components/consumer/RealtimePolicyBanner.tsx` | Lắng nghe Supabase Realtime `policy_rules` hiện thanh trượt khi Ops duyệt luật mới |
| `src/components/shield/AnalysisStreamCard.tsx` | Thanh tiến trình trực tiếp 4 tầng kèm `ms` và chi phí VNĐ thật |
| `src/components/shield/VerdictHeroCard.tsx` | Thẻ phán quyết trực quan (Điểm Khiên, mức độ, bằng chứng đỏ/xanh, huy hiệu khớp luật Ops) |
| `src/components/shield/ReceiptForensicsOverlay.tsx` | Hiển thị ảnh bill/chat đã tải kèm khung khoanh đỏ `bboxZone` & thông tin VietQR đã giải mã |
| `src/components/shield/CognitiveCoolingOffModal.tsx` | Phanh nhận thức 15 giây đếm ngược + 2 câu hỏi kiểm chứng thực tế |
| `src/components/shield/GuardianCoSignDrawer.tsx` | Tạo link thật `/guardian/[token]` + mã QR + Copy gửi Zalo + nút mở tab thử + trạng thái chờ Realtime |
| `src/components/shield/ReportToOpsButton.tsx` | Hiển thị `piiRedactedPreview` + nút 1 chạm nâng cấp ưu tiên báo cáo |
| `src/app/(consumer)/page.tsx` | Trang chủ `/` kết nối mượt toàn bộ trải nghiệm B2C |
| `src/app/(consumer)/guardian/[token]/page.tsx` | Trang di động cỡ chữ lớn cho người thân bấm 1 chạm Dừng/Duyệt |
| `public/samples/*` | 3 ảnh mẫu tổng hợp hợp pháp (`sample-chat-shipper-4m.png`, `sample-bill-tampered.jpg` JPEG đa thế hệ + EXIF, `sample-quishing-qr.png`) |
| `deliverables/product-guide/FinShield_AI_Huong_Dan_Su_Dung.md` | Nội dung chuẩn xuất PDF đúng 1 trang A4 |

---

### Task 1: Client-Side Image Pipeline (`ImageCompressor.ts`) with EXIF, Pass-Through ELA & `jsqr`

**Files:**
- Create: `src/components/consumer/ImageCompressor.ts`
- Test: `tests/consumer/image-compressor.test.ts`

**Interfaces:**
- Consumes: `jsqr`, `ClientImageMeta`, `MAX_CLIENT_IMAGE_BYTES` (`@/shared/*`)
- Produces:
  - `extractExifSoftwareTag(bytes: Uint8Array): string | undefined`
  - `shouldReencodeImage(meta: { bytes: number; width: number; height: number; mimeType: string }): boolean`
  - `processUploadedImage(file: File): Promise<{ imageBase64: string; clientImageMeta: ClientImageMeta; decodedQrPayload?: string }>`
  - `getOrCreateClientSessionId(): string`

- [ ] **Step 1: Write the failing test (`tests/consumer/image-compressor.test.ts`)**

```ts
import { describe, it, expect } from 'vitest';
import { extractExifSoftwareTag, shouldReencodeImage } from '@/components/consumer/ImageCompressor';

describe('ImageCompressor Pass-Through & EXIF Preservation (Review Focus #1 & #2)', () => {
  it('passes through untouched JPEG <= 1.5 MB and <= 1600px to preserve ELA (Review Focus #2)', () => {
    expect(shouldReencodeImage({ bytes: 420_000, width: 1080, height: 1440, mimeType: 'image/jpeg' })).toBe(false);
  });

  it('requires re-encoding when image exceeds 1.5 MB or 1600px (Review Focus #1)', () => {
    expect(shouldReencodeImage({ bytes: 6_000_000, width: 3024, height: 4032, mimeType: 'image/jpeg' })).toBe(true);
    expect(shouldReencodeImage({ bytes: 900_000, width: 2200, height: 1200, mimeType: 'image/png' })).toBe(true);
  });

  it('detects synthetic Photoshop/Canva ASCII software markers from raw JPEG bytes', () => {
    const sample = new TextEncoder().encode('\xff\xd8\xff\xe1...Adobe Photoshop 2026 (Synthetic Sample)...');
    expect(extractExifSoftwareTag(sample)).toContain('Adobe Photoshop');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/consumer/image-compressor.test.ts`
  Expected: FAIL (module not found).

- [ ] **Step 3: Implement `src/components/consumer/ImageCompressor.ts`**
  - Chặn mọi MIME ngoài `image/jpeg`, `image/png`, `image/webp` ngay đầu hàm với thông báo lỗi tiếng Việt rõ ràng.
  - Quét EXIF software tag (`Adobe Photoshop`, `Canva`, `PicsArt`, `Snapseed`, `GIMP`) trên byte gốc trước khi nén; tính `imageSha256` qua `crypto.subtle.digest('SHA-256', buffer)`; chạy `jsqr` trên pixel canvas ẩn để bóc sẵn `decodedQrPayload` (không thay thế byte gốc nếu `shouldReencodeImage === false`).

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/consumer/image-compressor.test.ts`
  Expected: PASS (3/3 tests).

- [ ] **Step 5: Commit**
  ```bash
  git add src/components/consumer/ImageCompressor.ts tests/consumer/image-compressor.test.ts
  git commit -m "[duong/lane-2] feat(consumer): add EXIF-preserving image pass-through, canvas compressor, and jsqr decoder"
  ```

---

### Task 2: Consumer & Family Guardian API Routes (`src/app/api/shield/*`)

**Files:**
- Create: `src/app/api/shield/analyze/route.ts`, `src/app/api/shield/report/route.ts`, `src/app/api/shield/guardian/route.ts`, `src/app/api/shield/guardian/[token]/route.ts`, `src/app/api/shield/policies/active/route.ts`
- Test: `tests/consumer/shield-api.test.ts`

**Interfaces:**
- Consumes: `AnalyzeRequestSchema`, `GuardianCreateSchema`, `GuardianRespondSchema`, `ReportEscalateSchema`, `getMockVerdict`, `FinShieldRepos`, (và `analyzeShieldInput` của Lane 1 khi `USE_MOCK_AI !== 'true'`)
- Produces: 5 Next.js API Route handlers + testable handler functions (`handleGuardianRespond`, `handleReportEscalate`).

- [ ] **Step 1: Write the failing test (`tests/consumer/shield-api.test.ts`)**

```ts
import { describe, it, expect, vi } from 'vitest';
import { handleGuardianRespond } from '@/app/api/shield/guardian/[token]/route';
import { handleReportEscalate } from '@/app/api/shield/report/route';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

describe('Consumer Shield & Guardian API Routes (Review Focus #3)', () => {
  it('returns 409 when a guardian link is answered twice and emits broadcast on first valid answer', async () => {
    const repos = createInMemoryRepos();
    const broadcast = vi.fn().mockResolvedValue(undefined);
    const created = await repos.guardian.createRequest({
      alertId: 'al-9', senderAlias: 'Cô Hoa', guardianName: 'Con trai Nam',
      amountVnd: 12_000_000, riskSummary: 'Giả danh Công an',
    });
    const r1 = await handleGuardianRespond(created.shareToken, { decision: 'REJECTED_STOP_TRANSFER' }, { repos, emitGuardianBroadcast: broadcast });
    expect(r1.status).toBe(200);
    expect(broadcast).toHaveBeenCalledWith(created.shareToken, 'REJECTED_STOP_TRANSFER');
    const r2 = await handleGuardianRespond(created.shareToken, { decision: 'APPROVED' }, { repos, emitGuardianBroadcast: broadcast });
    expect(r2.status).toBe(409);
  });

  it('escalates existing AUTO_SIGNAL alert by verdictId without creating duplicate row', async () => {
    const repos = createInMemoryRepos();
    await repos.alerts.upsertAlert({
      verdictId: 'vrd-dup-test', typology: 'FAKE_RECEIPT', riskScore: 88, riskLevel: 'CRITICAL',
      amountVnd: 8_500_000, maskedAccount: '***9911', signals: [], source: 'AUTO_SIGNAL', userReported: false,
    });
    const res = await handleReportEscalate({ verdictId: 'vrd-dup-test' }, { repos });
    expect(res.status).toBe(200);
    const rows = (await repos.alerts.listAlerts(50)).filter((a) => a.verdictId === 'vrd-dup-test');
    expect(rows).toHaveLength(1);
    expect(rows[0].userReported).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/consumer/shield-api.test.ts`
  Expected: FAIL (modules not found).

- [ ] **Step 3: Implement all 5 routes in `src/app/api/shield/`**
  - `analyze/route.ts`: `export const maxDuration = 60`; trả SSE stream (`text/event-stream`) các sự kiện `AnalyzeStreamEvent`; khi `verdict.riskScore >= 50`, tự động gọi `repos.alerts.upsertAlert({ ..., source: 'AUTO_SIGNAL', userReported: false })` với dữ liệu đã che PII.
  - `guardian/[token]/route.ts`: kiểm tra TTL 30 phút (hết hạn -> `410 Gone`), đã phản hồi -> `409 Conflict`; thành công -> phát Supabase Realtime Broadcast lên kênh `guardian:${token}`.
  - `policies/active/route.ts`: `GET` gọi `repos.policies.listActivePolicies()` trả `{ count, rules }` cho `RealtimePolicyBanner`.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/consumer/shield-api.test.ts`
  Expected: PASS (2/2 tests).

- [ ] **Step 5: Commit**
  ```bash
  git add src/app/api/shield/ tests/consumer/shield-api.test.ts
  git commit -m "[duong/lane-2] feat(consumer): add streaming analyze API, report upsert, and single-use guardian broadcast APIs"
  ```

---

### Task 3: Synthetic Sample Generator (`public/samples/*`) & Universal Input Surface (`UniversalShieldBox`, `QuickSampleStrip`)

**Files:**
- Create: `tests/consumer/generate-samples.ts`, `public/samples/sample-chat-shipper-4m.png`, `public/samples/sample-bill-tampered.jpg`, `public/samples/sample-quishing-qr.png`, `src/components/consumer/UniversalShieldBox.tsx`, `src/components/consumer/QuickSampleStrip.tsx`, `src/components/consumer/RealtimePolicyBanner.tsx`
- Test: `tests/consumer/samples-validity.test.ts`

**Interfaces:**
- Consumes: `ImageCompressor.ts`, `qrcode`, `sharp`, `jsqr`, `DEMO_PRESETS` (`@/shared/mocks`), `AnalyzeRequest`
- Produces: 3 tệp ảnh mẫu hợp pháp 100% + `<UniversalShieldBox onSubmit={...} isLoading={...} />`, `<QuickSampleStrip onSelectPreset={...} />`, `<RealtimePolicyBanner />`

- [ ] **Step 1: Write the failing test (`tests/consumer/samples-validity.test.ts`)**

```ts
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import jsQR from 'jsqr';
import { extractExifSoftwareTag } from '@/components/consumer/ImageCompressor';

describe('Synthetic Demo Samples Integrity (Review Focus #2 & #4)', () => {
  it('generates all 3 synthetic sample files with non-zero sizes', () => {
    for (const f of ['sample-chat-shipper-4m.png', 'sample-bill-tampered.jpg', 'sample-quishing-qr.png']) {
      expect(existsSync(join(process.cwd(), 'public/samples', f))).toBe(true);
    }
  });

  it('embeds synthetic Photoshop EXIF marker inside multi-generation sample-bill-tampered.jpg', () => {
    const bytes = new Uint8Array(readFileSync(join(process.cwd(), 'public/samples/sample-bill-tampered.jpg')));
    expect(extractExifSoftwareTag(bytes)).toContain('Adobe Photoshop');
  });

  it('embeds a real scannable phishing URL inside sample-quishing-qr.png decodable by jsqr', async () => {
    const { data, info } = await sharp(join(process.cwd(), 'public/samples/sample-quishing-qr.png'))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const decoded = jsQR(new Uint8ClampedArray(data), info.width, info.height);
    expect(decoded?.data).toContain('https://');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/consumer/samples-validity.test.ts`
  Expected: FAIL (sample files do not exist yet).

- [ ] **Step 3: Viết `tests/consumer/generate-samples.ts` sinh 3 ảnh mẫu tổng hợp (`sample-bill-tampered.jpg` xuất JPEG `Q=85` -> vá vùng số `8.500.000đ` ở `Q=98` -> chèn EXIF `Adobe Photoshop 2026 (Synthetic Sample)` bằng `sharp`; `sample-quishing-qr.png` dùng `qrcode` tạo mã QR thật giải mã ra URL phishing `.example`) và implement `UniversalShieldBox`, `QuickSampleStrip`, `RealtimePolicyBanner`**
  - Trong `UniversalShieldBox`: kiểm tra định dạng tệp ngay khi drop/pick (từ chối PDF/EXE bằng thông báo rõ ràng — Review Focus #4); thiết kế tông sáng sạch `#F8FAFC`, viền mảnh sắc nét, công tắc *"Tôi đang nghe điện thoại / chia sẻ màn hình với người lạ"* nổi bật dễ bật.

- [ ] **Step 4: Chạy generator & test**
  Run: `npx tsx tests/consumer/generate-samples.ts && npx vitest run tests/consumer/samples-validity.test.ts`
  Expected: PASS (3/3 tests).

- [ ] **Step 5: Commit**
  ```bash
  git add tests/consumer/generate-samples.ts public/samples/ src/components/consumer/ tests/consumer/samples-validity.test.ts
  git commit -m "[duong/lane-2] feat(consumer): generate synthetic multi-gen bill/QR/chat samples and universal shield input UI"
  ```

---

### Task 4: Streaming Verdict UI, Forensics Overlay & Cognitive Cooling-Off 15s (`src/components/shield/*`)

**Files:**
- Create: `src/components/shield/AnalysisStreamCard.tsx`, `src/components/shield/VerdictHeroCard.tsx`, `src/components/shield/ReceiptForensicsOverlay.tsx`, `src/components/shield/CognitiveCoolingOffModal.tsx`, `src/components/shield/ReportToOpsButton.tsx`
- Test: `tests/consumer/stream-parser.test.ts`

**Interfaces:**
- Consumes: `RiskVerdict`, `AnalyzeStreamEvent`, `ForensicsSignal` (`@/shared/types`)
- Produces: Pure helper `parseSseChunk(raw: string): AnalyzeStreamEvent[]` + 5 UI components hoàn chỉnh trong `src/components/shield/`.

- [ ] **Step 1: Write the failing test (`tests/consumer/stream-parser.test.ts`)**

```ts
import { describe, it, expect } from 'vitest';
import { parseSseChunk } from '@/components/shield/AnalysisStreamCard';

describe('SSE Stream Parser Resilience (Review Focus #5)', () => {
  it('parses valid SSE data frames and safely ignores truncated/malformed frames without throwing', () => {
    const raw = 'data: {"type":"stage","stage":"LAYER1","ms":42}\n\ndata: {broken-json\n\n';
    const events = parseSseChunk(raw);
    expect(events).toHaveLength(1);
    expect(events[0].type).toBe('stage');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/consumer/stream-parser.test.ts`
  Expected: FAIL (module not found).

- [ ] **Step 3: Implement 5 components trong `src/components/shield/`**
  - `AnalysisStreamCard`: hiện 4 bước streaming kèm độ trễ `ms` thật & nút *"Thử lại"* sạch sẽ nếu stream bị đứt (Review Focus #5).
  - `VerdictHeroCard`: đồng hồ Điểm Khiên `0–100`, màu Emerald (`#059669`) / Amber (`#D97706`) / Rose-Magenta (`#E11D48`), huy hiệu `Đã chặn theo Luật Ops: [...]` nếu `matchedPolicyIds.length > 0`, hiển thị chi phí VNĐ thật.
  - `ReceiptForensicsOverlay`: vẽ khung khoanh đỏ theo `bboxZone` trực tiếp lên ảnh bill/chat đã tải + thẻ thông tin VietQR đã giải mã (tên ngân hàng NAPAS, STK, số tiền).
  - `CognitiveCoolingOffModal`: đếm ngược 15 giây êm dịu kèm 2 câu hỏi tỉnh táo tiếng Việt đời thường.
  - `ReportToOpsButton`: hiển thị minh bạch `piiRedactedPreview` + thông báo tín hiệu đã gửi tự động + nút 1 chạm *"Đánh dấu Báo cáo Ưu tiên cho Đội An ninh"*.

- [ ] **Step 4: Run test & typecheck**
  Run: `npx vitest run tests/consumer/stream-parser.test.ts && npm run typecheck`
  Expected: PASS, 0 lỗi TypeScript.

- [ ] **Step 5: Commit**
  ```bash
  git add src/components/shield/ tests/consumer/stream-parser.test.ts
  git commit -m "[duong/lane-2] feat(consumer): add streaming verdict card, forensics overlay, cooling-off modal, and report button"
  ```

---

### Task 5: Assemble Main Consumer Page `/`, Family Guardian Co-Sign Flow (`/guardian/[token]`) & 1-Page Product Guide

**Files:**
- Create: `src/components/shield/GuardianCoSignDrawer.tsx`, `src/app/(consumer)/page.tsx`, `src/app/(consumer)/guardian/[token]/page.tsx`, `deliverables/product-guide/FinShield_AI_Huong_Dan_Su_Dung.md`

**Interfaces:**
- Consumes: Tất cả component trong `src/components/consumer/*` và `src/components/shield/*`, `supabase-browser.ts` (Realtime Broadcast kênh `guardian:${token}` & Postgres Changes `policy_rules`)
- Produces: 2 trang web thật `/` và `/guardian/[token]` + bản thảo Hướng dẫn sử dụng 1 trang A4.

- [ ] **Step 1: Implement `GuardianCoSignDrawer.tsx` & `src/app/(consumer)/guardian/[token]/page.tsx`**
  - Drawer tạo link thật qua `POST /api/shield/guardian`, sinh mã QR quét thật bằng điện thoại dùng gói `qrcode` (`QRCode.toDataURL` / `toString(..., { type: 'svg' })`), nút Copy gửi Zalo/Messenger, nút *"Mở thử góc nhìn Người thân ↗"*, và lắng nghe kênh Broadcast `guardian:${token}` để cập nhật Realtime ngay khi người thân bấm.
  - Trang `/guardian/[token]` tối ưu mobile cỡ chữ lớn (`18px–22px`), xử lý gọn trạng thái `404` / `409` (đã xác nhận) / `410` (hết hạn 30 phút).

- [ ] **Step 2: Assemble `src/app/(consumer)/page.tsx`**
  - Ghép `RealtimePolicyBanner` + Hero gọn + `UniversalShieldBox` + `QuickSampleStrip` + luồng `AnalysisStreamCard` -> `VerdictHeroCard` + `ReceiptForensicsOverlay` + `CognitiveCoolingOffModal` + `GuardianCoSignDrawer` + `ReportToOpsButton`.

- [ ] **Step 3: Viết `deliverables/product-guide/FinShield_AI_Huong_Dan_Su_Dung.md`**
  - Nội dung súc tích đúng chuẩn in ra **1 trang A4 PDF** (Link live, không cần đăng nhập, kịch bản test 3 phút trải nghiệm trọn vẹn `/` -> `/guardian/[token]` -> `/ops` -> `/developers`).

- [ ] **Step 4: Chạy kiểm thử toàn bộ Lane 2 & Next build check**
  Run: `npx vitest run tests/consumer/ && npm run typecheck && npm run build`
  Expected: PASS toàn bộ test & Next.js build thành công cho `/` và `/guardian/[token]`.

- [ ] **Step 5: Commit, Push `feat/consumer-shield-ui` & viết Handoff/Report Lane 2**
  ```bash
  git add src/app/\(consumer\)/ src/components/shield/GuardianCoSignDrawer.tsx deliverables/product-guide/
  git commit -m "[duong/lane-2] feat(consumer): complete / consumer shield, /guardian/[token] realtime flow, and 1-page A4 guide"
  ```
  Cập nhật `.ai/lanes/lane-2-consumer.md` và tạo `.ai/handoffs/YYYYMMDD-HHMM_consumer_<slug>.md` + `.ai/reports/...`.
