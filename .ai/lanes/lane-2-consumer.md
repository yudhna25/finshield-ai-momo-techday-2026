# LANE 2 BOARD — Consumer Shield (Hướng A)

- **Human Owner:** `Dương (M2)`
- **Spec:** [`docs/superpowers/specs/2026-11-25-lane-2-duong-consumer-shield-spec.md`](../../docs/superpowers/specs/2026-11-25-lane-2-duong-consumer-shield-spec.md)
- **Implementation Plan:** [`docs/superpowers/plans/2026-11-25-plan-2-lane-2-duong-consumer-shield.md`](../../docs/superpowers/plans/2026-11-25-plan-2-lane-2-duong-consumer-shield.md)
- **AI Pair:** `Antigravity (Gemini 4 Neon — Lead Developer)` + `Gemini 4 Hydrogen (Worker)`
- **Exclusive Write Scope:** `src/app/(consumer)/`, `src/components/consumer/`, `src/components/shield/`, `src/app/api/shield/`, `deliverables/product-guide/`
- **Active Branch:** `main` *(chuẩn bị tách `feat/consumer-*` khi bắt đầu code)*
- **Current Lock:** *(None)*
- **Latest Lane Handoff:** *(Chưa có — bắt đầu từ Phase 1/2)*

---

## Checklist Nhiệm vụ của Lane 2

| ID | Task | Phase | Status | Ghi chú |
| :--- | :--- | :-: | :-: | :--- |
| `T-004B` | Thiết kế trải nghiệm "Human Centered": luồng Pre-Transfer Check, Cooling-Off 15s, Family Guardian Co-Sign 1-tap | P1 | `TODO` | Đảm bảo người lớn tuổi/sinh viên hiểu ngay trong 5 giây |
| `T-007B` | Review `SHARED_CONTRACTS_DRAFT.md` cho phần API `/api/shield/*` & `src/shared/mocks.ts` | P2 | `TODO` | Đảm bảo đủ field cho UI hiển thị bằng chứng & trace |
| `T-009` | Dựng giao diện Consumer Shield (`/`) với Mobile-First Web + nén ảnh client-side `< 1.5 MB` | P2 | `TODO` | Tránh trần `4.5 MB` payload của Vercel |
| `T-011A` | Hiện thực hóa **1-Click Judge Demo Scenarios** (3–4 nút bấm thử ngay: Giả danh Công an, Bill giả, QR/Link độc hại, Giao dịch sạch) + cho phép nhập tự do | P3 | `TODO` | BGK mở link ẩn danh test được ngay không cần đăng nhập |
| `T-011B` | Hiện thực hóa Streaming Explainability UI + **Cognitive Cooling-Off** + **Guardian Co-Sign Link/Modal** + nhận Realtime Policy Banner từ Ops | P3 | `TODO` | Hiển thị trực tiếp luật mới vừa được Ops duyệt từ Hướng B |
| `T-012A` | Tạo bộ ảnh demo tổng hợp (bill chuyển khoản giả giả lập, đoạn chat lừa đảo mẫu, QR mẫu an toàn) | P3 | `TODO` | 100% dữ liệu giả lập hợp pháp (Điều 12.4) |
| `T-019` | Biên soạn `Tài liệu hướng dẫn sử dụng` (`PDF <= 1 trang A4`) tại `deliverables/product-guide/` | P5 | `TODO` | Kèm link live + luồng test 3 phút cho BGK |
