# LANE 2 BOARD — Consumer Shield (Hướng A)

- **Human Owner:** `Dương (M2)`
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-2-duong-consumer-shield-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-2-duong-consumer-shield-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-2-lane-2-duong-consumer-shield.md`](../../docs/superpowers/plans/2026-11-25-plan-2-lane-2-duong-consumer-shield.md)
- **AI Pair:** `Antigravity (Gemini 4 Neon — Lead Developer)` + `Gemini 4 Hydrogen (Worker)`
- **Exclusive Write Scope:** `src/app/(consumer)/`, `src/components/consumer/`, `src/components/shield/`, `src/app/api/shield/`, `deliverables/product-guide/`
- **Active Branch:** `feat/p4-antigravity-consumer-ux` *(Phase 4b hardening — sẵn sàng Orchestrator review & merge; trước đó `feat/consumer-shield-ui` đã merge vào `main`)*
- **Current Lock:** **UNLOCKED (Worktree `.worktrees/antigravity` clean, chờ review/merge)**
- **Latest Lane Handoff:** [Phase 4b Consumer UX (`20261127-1219`)](../handoffs/20261127-1219_consumer_antigravity-ux.md) · [Báo cáo](../reports/20261127-1219_consumer_antigravity-ux.md) · [Main Integration (18:32)](../handoffs/20261126-1832_orchestrator_main-integration-lanes2-3-ui.md)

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
| `T-032` | ADR-007 §3 Cooling-Off bật khi bấm "Tiếp tục chuyển" + `RECEIPT_CHECK` UX + prefill Guardian preset + sửa tràn Navbar `640–901 px` + làm tròn chi phí AI + copy `/ops` | P4b | **DONE** *(chờ merge)* | `scrollWidth === innerWidth` ở `375..1366 px`; 4 preset + `/ops` đã xác minh trình duyệt (`b202b66`) |
| `T-019` | Biên soạn `Tài liệu hướng dẫn sử dụng` (`PDF <= 1 trang A4`) tại `deliverables/product-guide/` | P5 | `IN_PROGRESS` | Đã có bản `.md` + script `export-guide.mjs`; chờ điền link Vercel live và xuất PDF |
