# Brief làm lại UI — FinShield AI (chuẩn bị 27/11/2026)

> Đọc file này **trước khi** vẽ hay code. Quyết định khung: [ADR-009](../../.ai/DECISIONS.md) (PROPOSED). Ảnh hiện trạng: [`baseline-20261127/`](./baseline-20261127/). Spec UI cũ (ADR-006): [`2026-11-26-worldclass-ui-zenkaiz-design.md`](../superpowers/specs/2026-11-26-worldclass-ui-zenkaiz-design.md).

## 0. Thời gian và điểm khôi phục

| Mốc | Thời hạn |
| :--- | :--- |
| Merge UI mới vào `main` + deploy | **trước 01/12 18:00** (chừa thời gian smoke `T-016`) |
| Feature Freeze | 01/12 23:59 |
| Nộp bài | 03/12 18:00 (cứng 23:59:59) — Slide/Video sẽ chụp UI mới |

- **Điểm khôi phục:** tag git `pre-ui-redesign-20261127`; deploy production `dpl_2gdLqJvYJfxdfPeamiGMMrTEUnL9` (`f16fb51`) — có thể promote lại trên Vercel nếu UI mới hỏng.
- Production chỉ đổi khi chủ động deploy (Vercel MCP `create_deployment` từ `main`). Push `main` **không** tự deploy.

## 1. Ai chấm và điều gì gây ấn tượng

- BGK: 7 lãnh đạo kỹ thuật/AI của MoMo. Tiêu chí: **Sáng tạo · Chất lượng & hoàn thiện · Tiềm năng tác động**.
- Họ chấm chiều sâu AI và độ đo lường kỹ hơn trang trí. UI phải **làm lộ ra** thứ đã có: bằng chứng từng tầng, Kill-Chain, heatmap ELA, AI giải thích, vòng lặp Ops có người duyệt, số liệu holdout live.
- Hướng đã nghiên cứu (R03 §5, Awwwards mục Security): **"bằng chứng là nhân vật chính"**, chuyển động mang nghĩa (an toàn = nhịp chậm, nguy hiểm = nhịp gấp), scrollytelling, con người là trung tâm. Tham chiếu: Orchid Security, Deceptive Security, Prime/Symbiotic Security.
- Luồng BGK xem trong 3 phút (tour 4 bước `scan_consumer` → `guardian_or_brake` → `ops_investigate_approve` → `api_v1_test`): bấm preset trên `/` → xem kết quả → nhờ người thân / phanh 15 giây → `/ops` điều tra 3 agent và duyệt luật → `/developers` gọi API v1.

## 2. Hiện trạng — vì sao trông "chưa ấn tượng" (xem ảnh baseline)

| Trang | Vấn đề |
| :--- | :--- |
| Chung / Navbar | Thanh trên có 4 pill bên phải (luật · Dễ đọc · Trải nghiệm 3p · giao diện) tranh nhau. **Mobile: navbar chiếm 3 dòng (~170 px)**, đẩy ô nhập xuống dưới màn hình đầu. |
| `/` (trang chính) | Bố cục form SaaS chung chung: một cột hẹp giữa trang, nửa dưới trống. Hero không có điểm nhấn hình ảnh. Nhiều chip nhỏ (trạng thái, câu chuyện, Shield Pulse) cùng cấp. Nút chính "Kiểm tra an toàn ngay" màu xám trông như bị vô hiệu. 5 thẻ preset phẳng, giống nhau. |
| Kết quả phân tích | Thông tin đúng nhưng dày: điểm số, nhãn, AI giải thích, cộng đồng, Kill-Chain, 5 bằng chứng, nút hành động xếp dọc như tài liệu. "Khoảnh khắc wow" (heatmap, Kill-Chain) chưa được dàn dựng. |
| `/story` | Nặng chữ, thẻ lồng thẻ, nhãn mono nhỏ khắp nơi; đọc như tài liệu, chưa có khoảnh khắc hình ảnh/chuyển động. |
| `/ops` | Trước đăng nhập: một hộp passcode giữa nền đen trống. Sau đăng nhập dày đặc (cần xem lại khi vào phiên Ops). |
| `/developers`, `/trust`, `/status` | Đúng chức năng, trình bày chung chung. |
| `/guardian/[token]` | Trang người thân nhận link — cần rất rõ và dễ bấm cho người lớn tuổi. Baseline chụp với token sai (trạng thái lỗi). |

Ghi chú: ảnh baseline chỉ có bản desktop 1440 px. Chrome headless không thu cửa sổ dưới ~500 px nên không chụp được mobile; kiểm tra mobile bằng Browser pane (preset `mobile` 375 px) — hiện **không tràn ngang**.

## 3. Bất biến — không được phá

**Mã và dữ liệu**
- Không sửa `src/shared/*`, `supabase/migrations/*`, `src/lib/**` (AI, detectors, policy, db), `src/app/api/**` (trừ khi ADR mới cho phép).
- Giữ nguyên **các module logic** trong `src/components` (đã có test): `consumer/{ImageCompressor,build-request,extra-presets,sample-image,shield-pulse,story-chapters,useShieldAnalysis}.ts`, `developers/{simo-mapping,snippets}.ts`, `ops/{graph-layout,stop-rate,useDialogA11y}.ts`, `shared/surface-theme.ts`, `shield/{cooling-off,ela-heatmap,guardian-message,guardian-nudges,kill-chain,policy-names,safety-lock,shield-decision,sse,useActivePolicies,useGuardianStatus,verdict-display}.ts`, cùng `src/lib/typology-display.ts`. Làm lại các file `.tsx` trình bày và gọi lại các hàm này.

**Hành vi sản phẩm**
- Phanh nhận thức 15 giây **chỉ bật khi bấm "Tiếp tục chuyển"** (ADR-007 §3), không che bằng chứng.
- Khoá 30 phút chỉ hiện khi CRITICAL **và** đang nghe máy lạ; luôn ghi "Mô phỏng".
- SIMO-ready ghi rõ "định dạng đề xuất, chưa tích hợp". **Không dùng thương hiệu MoMo**, không tuyên bố tích hợp thật.
- Số liệu chỉ lấy từ live holdout (CRITICAL 6/6 · FPR 0/17 · HIGH 15/20 · injection 4/4 · ~11đ/ca) hoặc có nguồn (NCA, BioCatch…).
- `/guardian/*` luôn nền sáng, tương phản cao. Giữ chế độ **Dễ đọc** (`.fs-easy-read`) và `prefers-reduced-motion`.
- Giữ 4 bước tour BGK (`markTourStep`), luồng passcode `/ops` (cookie HttpOnly), focus trap của dialog, nhãn ARIA.
- Không đưa ảnh người dùng ra khỏi trình duyệt; vẫn hiển thị lời nhắc che PII.

## 4. Ràng buộc kỹ thuật

- Next.js 15 App Router · React 19 · Tailwind v4 · token màu `--fs-*` trong `src/app/globals.css` (ADR-006) · font Inter + JetBrains Mono qua `next/font` · icon `lucide-react` · đồ thị `@xyflow/react`, `recharts`.
- **Chưa có thư viện chuyển động.** Nếu thêm (vd. `motion` hoặc GSAP) phải ghi vào ADR-009 và README; tôn trọng reduced-motion.
- Ngân sách tải hiện tại (First Load JS): `/` 147 kB · `/story` 117 kB · `/ops` 291 kB · `/developers` 120 kB. Không để `/` vượt ~200 kB.
- Vercel Hobby, vùng `sin1`; ảnh mẫu trong `public/samples/` (hư cấu, có nhãn Demo).
- **Test đọc trực tiếp mã nguồn UI** (sẽ vỡ khi làm lại — sửa có chủ đích, không xoá bừa): `tests/shared/zen-design-system.test.ts`, `tests/shared/navbar-theme.test.ts`, `tests/shared/easy-read.test.ts`, `tests/workspace/p2-quality-hardening.test.ts` (#11 navbar 390 px).
- Kiểm chứng mỗi trang ở **375 / 768 / 1366 px**, sáng/tối, Dễ đọc, reduced-motion; `npm test`, `tsc`, `next build` xanh trước merge.

## 5. Quyết định cần chốt ở đầu phiên mới

1. **Hướng thị giác:** nâng cấp "Evidence Noir × ZEN Kaiz" hiện có, hay đổi hẳn ngôn ngữ thiết kế (màu, font, hình khối)?
2. **Phạm vi và thứ tự:** đề xuất `/` + màn kết quả (khoảnh khắc BGK nhìn lâu nhất) → Navbar/mobile → `/story` → `/guardian` → `/ops` → `/developers` `/trust` `/status`.
3. **Màu thương hiệu:** giữ magenta `#D82D8B` hay đổi?
4. **Thư viện chuyển động:** có cho thêm không?
5. **Cách làm:** dựng mockup trước (Artifact/Figma) để duyệt, hay code thẳng từng trang?

## 6. Quy trình đề xuất

1. Chốt §5 → viết `docs/design/DESIGN.md` (token, typography, khoảng cách, chuyển động, component) và chuyển ADR-009 sang ACCEPTED.
2. Làm trên nhánh `feat/ui-redesign` (worktree riêng), từng trang một; mỗi trang: code → test → xem ở 3 kích thước → commit.
3. Merge `--no-ff` vào `main`, deploy qua Vercel MCP, chạy lại tour BGK trên production, chụp ảnh "sau" cạnh baseline.
4. Cập nhật handoff/report/STATE/BACKLOG (`T-042`).
