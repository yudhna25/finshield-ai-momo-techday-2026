# LANE 2 BOARD — Consumer Shield (Hướng A)

- **Human Owner:** `Dương (M2)`
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-2-duong-consumer-shield-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-2-duong-consumer-shield-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-2-lane-2-duong-consumer-shield.md`](../../docs/superpowers/plans/2026-11-25-plan-2-lane-2-duong-consumer-shield.md)
- **AI Pair:** `Antigravity (Gemini 4 Neon — Lead Developer)` + `Gemini 4 Hydrogen (Worker)`
- **Exclusive Write Scope:** `src/app/(consumer)/`, `src/components/consumer/`, `src/components/shield/`, `src/app/api/shield/`, `deliverables/product-guide/`
- **Active Branch:** `feat/tierb-antigravity` *(Phase 4c Tier B UI — sẵn sàng Orchestrator review & merge cùng `feat/tierb-codex`)*
- **Current Lock:** **UNLOCKED (Worktree `.worktrees/antigravity` clean, chờ review/merge)**
- **Latest Lane Handoff:** [Tier B Antigravity UI (`20261127-1400`)](../handoffs/20261127-1400_consumer_tierb-antigravity.md) · [Báo cáo](../reports/20261127-1400_consumer_tierb-antigravity.md) · [Phase 4c Tier A UI (`20261127-1308`)](../handoffs/20261127-1308_consumer_p4c-antigravity.md)

---

## Checklist Nhiệm vụ của Lane 2

| ID | Task | Phase | Status | Ghi chú |
| :--- | :--- | :-: | :-: | :--- |
| `T-004B` | Thiết kế trải nghiệm "Human Centered": luồng Pre-Transfer Check, Cooling-Off 15s, Family Guardian Co-Sign 1-tap & Quick Nudges | P1 | **DONE** | Đã loại bỏ nút "an toàn", ưu tiên gọi điện + mã đối chiếu 4 số + 4 lời nhắn nhanh |
| `T-007B` | Review `SHARED_CONTRACTS_DRAFT.md` cho phần API `/api/shield/*` & `src/shared/mocks.ts` | P2 | **DONE** | — |
| `T-009` | Dựng giao diện Consumer Shield (`/`) với Mobile-First Web + nén ảnh client-side `< 1.5 MB` | P2 | **DONE** | Đã merge `main` cùng `ImageCompressor.ts` (magic bytes, EXIF, SHA-256, `jsqr`) |
| `T-011A` | Hiện thực hóa **1-Click Judge Demo Scenarios** + nhập tự do + `ReceiptForensicsOverlay` | P3 | **DONE** | Đã merge `main` kèm `ReceiptForensicsOverlay` từ `ADR-006` |
| `T-011B` | Hiện thực hóa Streaming Explainability UI + **Cognitive Cooling-Off 15s** + **Guardian Co-Sign & Nudges** + Realtime Policy Banner | P3 | **DONE** | Đã nối `getServerRepos()`, `getByVerdictId`, Private Broadcast JWT, Migration `003_guardian_nudges.sql` & ẩn `<nav>` trên `/guardian/*` |
| `T-012A` | Tạo bộ ảnh demo tổng hợp (`public/samples/*`: bill JPEG đa thế hệ + APP1 EXIF, chat mẫu, QR thật) | P3 | **DONE** | 100% dữ liệu giả lập hợp pháp (Điều 12.4) |
| `T-026` | Sinh lại `sample-bill-tampered.jpg` đạt ELA ≥ 65 (`img-ela-anomaly`) + `bboxZone` phủ vùng số tiền & xác minh X-Ray trên trình duyệt | P4b | **DONE** *(chờ merge)* | ELA `75/100`, `107 KB`, EXIF Photoshop giữ nguyên, ô khoanh `#1 ELA 8×8` phủ `8.500.000 đ` (`d3bd48f`) |
| `T-030` *(UI)* | Hiển thị signal `VISION_AI` (`ai-reason`) thành khối "AI giải thích" + nhãn `Chặn ngay bằng luật phòng vệ — 0đ, không cần gọi AI` | P4b | **DONE** *(chờ merge)* | Tương thích khi chưa có `VISION_AI`; thay `1 tầng · 0 ms` trên `AnalysisStreamCard` (`166c7e3`) |
| `T-032` | ADR-007 §3 Cooling-Off bật khi bấm "Tiếp tục chuyển" + `RECEIPT_CHECK` UX + prefill Guardian preset + sửa tràn Navbar `640–901 px` + làm tròn chi phí AI + copy `/ops` | P4b | **DONE** *(merged `main`)* | `scrollWidth === innerWidth` ở `375..1366 px`; 4 preset + `/ops` đã xác minh trình duyệt (`b202b66`) |
| `T-035` *(A1 UI)* | Khối nổi bật **Trí tuệ cộng đồng (Ẩn danh HMAC)** cho signal `community-cluster` trên `VerdictHeroCard` (tự ẩn êm khi backend chưa trả) | P4c | **DONE** *(chờ merge)* | `getCommunityClusterSignal`, badge cụm N cảnh báo + `HMAC · Không lộ STK` (`2922f0b`) |
| `T-036` *(A2)* | Thanh **Scam Kill-Chain 4 pha** (`Mồi nhử → Cô lập → Hối thúc → Chiếm quyền` từ `psych-*`) + đưa câu hỏi cuộc gọi/chia sẻ màn hình lên đầu form | P4c | **DONE** *(chờ merge)* | `ScamKillChainBar` + `kill-chain.ts` + `UniversalShieldBox` top Call-Guard (`2922f0b`) |
| `T-037` *(A3 UI)* | Consumer báo quyết định `STOPPED`/`PROCEEDED`/`GUARDIAN_REQUESTED` tới `POST /api/shield/decision` (bỏ qua lỗi êm) + thẻ KPI **"Tỉ lệ dừng lại"** trên `/ops` đọc `GET /api/ops/stop-rate` (hiện `—` khi `null`) | P4c | **DONE** *(chờ merge)* | Thêm nút `Dừng lại, không chuyển` + dedupe telemetry + 7-KPI grid `/ops` (`2f6e085`) |
| `T-039` *(A5)* | **Heatmap ELA X-Ray phía client** (canvas JPEG Q≈90, lưới 16×12 độ phân giải gốc, đường quét X-Ray, giữ nguyên contract server) | P4c | **DONE** *(chờ merge)* | `ela-heatmap.ts` + `ReceiptForensicsOverlay`: `82/100` sáng rõ đúng vùng `8.500.000 đ` khớp `#1 ELA 8×8` (`2f6e085`) |
| `T-040` *(A6)* | **Chế độ "Dễ đọc"** trên `Navbar`, lưu `localStorage`, lớp `.fs-easy-read` (additive-only trong `globals.css`) cho Light & Dark | P4c | **DONE** *(merged `main`)* | `ThemeProvider` + `Navbar` + `globals.css`, đã kiểm tra 375/768/1366 px không tràn ngang (`fafb5a6`) |
| `T-041` *(Tier B UI)* | **B1 `/story`** 5 chương scrollytelling + **B2 UI** ảnh mẫu & preset #5 mua bán online + **B4 Shield Pulse** + **B5 Khoá an toàn 30 phút (mô phỏng)** + **SIMO-ready** trên `/developers` | P4c | **DONE** *(chờ merge)* | `79953eb`, `0d34c6e`, `d015fef`, `4bf6d79`; `52/52` suites (`348/348` tests), `tsc`, `next build`, kiểm chứng 375/768/1366 px PASS |
| `T-019` | Biên soạn `Tài liệu hướng dẫn sử dụng` (`PDF <= 1 trang A4`) tại `deliverables/product-guide/` | P5 | `IN_PROGRESS` | Đã có bản `.md` + script `export-guide.mjs`; chờ điền link Vercel live và xuất PDF |
