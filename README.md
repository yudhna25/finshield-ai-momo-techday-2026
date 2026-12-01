# FinShield AI — Lá chắn Giao dịch & Workspace Điều tra Gian lận Agentic (MoMo Tech Contest 2026)

> **Chủ đề:** *Imagine The Future Workspace (Human Centered. AI Powered)*  
> **Chủ đề dự thi (`ADR-001`):** **Chống lừa đảo** × **Trợ lý AI (Thanh toán & Tài chính)** × **An ninh mạng**  
> **Mốc production (`28/11/2026`, lịch sử):** Hoàn tất **Phase 4** — sản phẩm **đang chạy production** tại https://finshield-ai-phi.vercel.app (Supabase + DeepSeek thật), đã qua Full-project review, live eval trên tập holdout độc lập, Phase 4c (Tier A), Tier B và **làm lại toàn bộ giao diện theo ngôn ngữ "Bằng chứng nổi khối"** (`ADR-009`, thay `ADR-006`; finish review độc lập kết luận *ship*, chuẩn thiết kế ở [`DESIGN.md`](./DESIGN.md)). Chiều `28/11`: **viết lại toàn bộ chữ trên màn người dùng bằng lời thường** cho sinh viên và người lớn tuổi (bỏ ELA, EXIF, HMAC, L1–L4, mã kỹ thuật…) và **tối ưu hiệu năng** (màn chờ trên điện thoại giả lập CPU chậm 4× từ 28 lên 60 khung hình/giây; JS tải lần đầu ở `/` từ 190 xuống 150 kB). Tối `28/11`: `/story` và `/trust` (đổi tên **Trang minh bạch**) cũng viết lại bằng lời thường, thuật ngữ kỹ thuật chỉ còn trong mục "Thuật ngữ kỹ thuật" thu gọn cho chuyên gia/BGK. `main`: 55 file / **375 test** đạt, `tsc` 0 lỗi, `next build` đạt. Thử nghiệm ngoài bản nộp: hàm đọc mã QR từ ảnh đã được port sang Rust bằng `rust-anything` trên nhánh riêng `exp/rust-anything` (khớp 229/229 ca hành vi, nhanh hơn 1,8×) nhưng **chưa bật và không thuộc mã nguồn nộp bài** — sản phẩm online vẫn chạy bản TypeScript. Việc còn lại: smoke test & Feature Freeze `01/12`, Slide / Video / Hướng dẫn sử dụng, nộp bài trước `18:00 03/12`.

> **Redesign đen trắng + review bước 3 (`01/12/2026`, ĐÃ LÊN PRODUCTION):** logo "Nếp lật", khung app kiểu Threads, navbar có gờ cong giữa ôm nút Quét QR tròn nổi (làm lại 01/12 sau video iPhone), hủy đồng tình / đăng lại, flow lần đầu hỏi "cần giúp gấp?", màn kết quả gọn, Dễ đọc sửa theo review `/impeccable` (critique 28/40, audit 15/20). Migration `005_community_unagree` đã chạy trên Supabase. Kiểm chứng: **91 file / 1100 test**, typecheck, production build. Production: deployment `dpl_52fULJ2zzuRzg3LZueSDaySbLkvV`, commit `f68a7b3` tại https://finshield-ai-phi.vercel.app; kiểm production đạt (flow lần đầu, đồng tình/đăng lại, kiểm tra mẫu AI thật, ops, hiệu năng, 0 lỗi runtime). Chi tiết: `.ai/reports/20261130-1610_orchestrator_logo-redesign-ui-fixes.md` mục 17–23 (mục 23: sửa lỗi từ video iPhone 01/12, chưa deploy).
>
> **Nâng cấp mobile (`30/11/2026`, ĐÃ LÊN PRODUCTION):** Khung app 2 chế độ, bảng tin cộng đồng chống lừa đảo, Trợ lý AI, quét QR bằng camera, kiểm tra quyên góp và tóm tắt bình luận đang chạy tại https://finshield-ai-phi.vercel.app (deployment `dpl_9tWZx9cM5ZdiA57S4aChVzs8snse`, commit `f2d55eb`). Supabase đã chạy migration `004_community` và nạp 12 bài mẫu mô phỏng (gắn nhãn "Bài mẫu", không có người/giao dịch thật). Kiểm chứng: **88 file / 1088 test**, typecheck, production build; smoke production 375/1366 phần chỉ đọc đạt — xem [báo cáo](./.ai/reports/20261130-1530_orchestrator_triage-migration-deploy.md). Orchestrator: Claude (từ 30/11 14:45). Trạng thái mới nhất ở `.ai/STATE.md`.

> **Thiết kế (`30/11/2026`, chưa deploy):** redesign đen trắng kiểu Threads (khung app, trang chủ + kéo làm mới, hai chế độ, micro-interaction, preloader) theo `docs/design/REDESIGN_STEP1_2_SPEC.md`; logo mới **"Nếp lật"** (đen trắng) — bộ nhận diện tại `deliverables/brand/logo/final/` và đã thay trong header + favicon; sửa 3 lỗi UI mobile (trang bị kéo rộng khi thêm ảnh, email tràn thẻ, nút chế độ/Trợ lý AI quá to); hướng redesign tại `docs/design/REDESIGN_DIRECTIONS_20261130.md`. Test: **89 file / 1092 test**.

---

## 1. Tổng quan sản phẩm & Link dùng thử trực tuyến

- **Tên sản phẩm:** **FinShield AI**
- **Ý tưởng cốt lõi (Closed-Loop 2 chiều):**
  1. **Consumer Pre-Transfer Shield (Hướng A):** Bảo vệ người dùng ngay *trước thời điểm chuyển tiền* bằng phân tích đa phương thức (ảnh chụp đoạn chat/cuộc gọi thao túng tâm lý, bill chuyển khoản giả, mã VietQR/link phishing), kích hoạt **Cognitive Cooling-Off 15s** và **1-Tap Family Guardian Co-Sign** (đồng kiểm duyệt từ người thân tin cậy).
  2. **Agentic Fintech Fraud & SecOps Investigation Workspace (Hướng B):** Nhận tín hiệu cảnh báo ẩn danh theo thời gian thực; đội ngũ **3 AI Agents** tự động truy vết đồ thị tài khoản mule (Entity Graph) và đề xuất chính sách phòng vệ; **Chuyên viên Fintech duyệt 1-click (Human-in-the-Loop)** để đẩy luật bảo vệ mới trực tiếp ngược về Consumer Shield qua Realtime channel.
- **Đối tượng người dùng mục tiêu:** Người dùng ví điện tử / thanh toán số tại Việt Nam (đặc biệt nhóm dễ tổn thương) **và** Đội ngũ Vận hành An ninh mạng / Chống gian lận (Fraud & SecOps) tại các tổ chức fintech.
- **Link sản phẩm trực tuyến (Live URL):** **https://finshield-ai-phi.vercel.app** (Vercel Hobby, region `sin1`, Supabase Singapore). Trang Chuyên viên `/ops` dùng mã truy cập ghi trong Hướng dẫn sử dụng (PDF) nộp kèm.
- **Chế độ dùng thử cho BGK:** Hỗ trợ **1-Click Demo Sandbox** (không cần đăng ký tài khoản phức tạp) + cho phép nhập/tải lên dữ liệu thực tế bất kỳ; nút **Tour 4 bước** trên thanh điều hướng dẫn qua toàn bộ vòng lặp trong ~3 phút.
- **Các trang của sản phẩm:**

  | Đường dẫn | Dành cho | Nội dung chính |
  | :--- | :--- | :--- |
  | `/kiem-tra` | Người dùng | Dán tin nhắn / thả ảnh bill, chat, mã VietQR → soi qua 4 tầng; vùng nghi vấn "nổi khối" trên bàn soi; phán quyết + bằng chứng theo tầng; thanh hành động *Dừng chuyển · Nhờ người thân · Báo Ops*; **Phanh nhận thức 15 giây** chỉ bật khi bấm "Tiếp tục chuyển"; **Khoá chuyển tiền 30 phút** (mô phỏng, chỉ khi CRITICAL + đang nghe máy lạ) |
  | `/` | Người dùng | Bảng tin theo mã máy, soạn cảnh báo, đồng tình; trợ lý nổi trong bản nâng cấp |
  | `/bai/[id]` | Người dùng | Chi tiết cảnh báo, thảo luận qua kiểm duyệt, trả lời nhanh và ô AI tóm tắt |
  | `/tu-ve` · `/toi` | Người dùng | Kế hoạch sau khi bị lừa, bài học/quiz; nhóm người dùng, lịch sử cục bộ, Dễ đọc |
  | `/guardian/[token]` | Người thân | Trang sáng, chữ lớn: xem đúng bằng chứng, khuyên dừng hoặc xác nhận đã gọi (Realtime) |
  | `/ops` · `/ops/{canh-bao,dieu-tra,luat,thong-ke}` | Chuyên viên Fraud/SecOps | Hàng đợi cảnh báo, điều tra 3 AI agent, đồ thị tài khoản mule, duyệt/thu hồi luật (phiên ký HttpOnly, mã truy cập trong Hướng dẫn sử dụng) |
  | `/developers` | Đối tác ví/ngân hàng | Public API v1 `POST /api/v1/shield/check`, bàn thử request thật, snippet cURL/TS/Python, định dạng tín hiệu liên ngân hàng **đề xuất (SIMO-ready, chưa tích hợp)** |
  | `/story` · `/trust` · `/status` | BGK & công chúng | Câu chuyện 5 chương · Trang minh bạch (kết quả thử nghiệm, AI, dữ liệu, giới hạn) · trạng thái hệ thống |
- **Kết quả đánh giá live trên tập holdout độc lập** (43 tình huống không dùng để tinh chỉnh, `27/11/2026`, chi tiết tại [`EVAL_RESULTS.holdout.md`](./docs/research/EVAL_RESULTS.holdout.md)): Recall CRITICAL **6/6** · báo nhầm ca an toàn **0/17** · nhóm HIGH nâng đúng mức **15/20 (75%)** · chống prompt injection **4/4** · bản nháp luật Ops hợp lệ **6/6** · chi phí AI ~**11 đ/ca**.

---

## 2. Kiến trúc & Công nghệ sử dụng (Đề xuất `ADR-002`)

- **Kiến trúc AI 5 tầng (không phải GPT Wrapper):**
  1. *Deterministic Fast-Filter & Forensics (`< 200ms`):* VietQR EMVCo parser, URL homograph/typosquatting analyzer, Image metadata/ELA check, Vietnamese psychological cue scorer, PII masker.
  2. *Hybrid Threat Pattern Retrieval (`$0` Embedding-Free):* Supabase Postgres Full-Text Search + `pg_trgm` truy hồi mẫu thủ đoạn lừa đảo Việt Nam.
  3. *Multi-Agent Streaming Orchestrator:* **DeepSeek-V4.1-Flash (`deepseek-flash`)** qua **DeepSeek API chính chủ** (native multimodal Vision + reasoning + tool calling + JSON mode + Prompt Caching) kết hợp Layer 1 Deterministic Fast-Filter (`< 200ms`, `$0`).
  4. *Deterministic Policy AST Engine & Human-in-the-Loop Gatekeeper:* Kiểm soát chặt chẽ, AI không tự khóa tài khoản hay phát hành rule khi chưa có con người phê duyệt.
  5. *Closed-Loop Realtime Propagation:* Supabase Realtime phát luật mới về Consumer Shield tức thì.
- **Hạ tầng:** Next.js (App Router, TypeScript, Tailwind CSS) trên **Vercel Hobby** (region `sin1`) + **Supabase Free** (Postgres + `pg_trgm` + Realtime + Daily Cron keep-alive). Không dùng vector embedding (`$0` Embedding-Free Threat KB).
- **Ngôn ngữ thiết kế (`ADR-009`, `27–28/11`):** *"Bằng chứng nổi khối"* — bàn soi pháp y dưới đèn UV: nền carbon, chanh `#C6FF3D` cho hành động chính, tím UV `#7B5CFF` cho tia quét; chữ Tektur / Be Vietnam Pro / JetBrains Mono; bàn soi isometric vẽ bằng canvas (anime.js), chuyển động lõi GSAP, tắt khi `prefers-reduced-motion`; `/guardian` luôn nền sáng; có chế độ **Dễ đọc**.
- **Lời thường cho người dùng phổ thông:** màn người dùng (`/`, kết quả, `/guardian`) không dùng thuật ngữ kỹ thuật; chữ do tầng phân tích sinh ra được chuyển sang lời thường qua `src/components/shared/plain-copy.ts` (có test `tests/shared/plain-copy.test.ts`). `/story` hiển thị qua lớp lời thường `src/components/consumer/story-plain.ts` (dữ liệu gốc `story-chapters.ts` giữ nguyên; test `tests/consumer/story-plain.test.ts`); `/trust` là **Trang minh bạch** viết bằng lời thường, cuối trang có bảng "Thuật ngữ kỹ thuật" thu gọn cho chuyên gia. Trang chuyên viên `/ops`, `/developers` vẫn giữ chi tiết kỹ thuật.
- **Tài liệu thiết kế & sản phẩm:** [PRODUCT.md](./PRODUCT.md) (sự thật sản phẩm & giọng văn) · [DESIGN.md](./DESIGN.md) + `.impeccable/design.json` (token & quy tắc giao diện, sinh từ code đã ship) · [UI_REDESIGN_BRIEF.md](./docs/design/UI_REDESIGN_BRIEF.md) · mockup HTML `docs/design/mockups/` · ảnh trước/sau `docs/design/baseline-20261127/`, `docs/design/after-20261128/`.
- **Tài liệu phối hợp & nghiên cứu:**
  - [TEAM_WORKFLOW.md](./docs/architecture/TEAM_WORKFLOW.md) — Chia việc 3 thành viên × 4 AI Agents không đè file
  - [R01_domain_vietnam_scam_and_ops.md](./docs/research/R01_domain_vietnam_scam_and_ops.md) — Nghiên cứu bối cảnh lừa đảo tại Việt Nam
  - [R02_tech_stack_cost_and_architecture_spike.md](./docs/research/R02_tech_stack_cost_and_architecture_spike.md) — Kiến trúc AI 5 tầng & dự toán `$20`
  - [SHARED_CONTRACTS_DRAFT.md](./docs/architecture/SHARED_CONTRACTS_DRAFT.md) — Bản nháp hợp đồng API & DB schema

---

## 3. Hướng dẫn cài đặt & chạy cục bộ (How to Run)

Yêu cầu: **Node.js ≥ 20.6** (khuyến nghị 22 LTS) và npm. Sản phẩm có 2 chế độ chạy; chế độ A không cần tài khoản hay khoá nào.

### 3.A. Chế độ demo in-memory (không cần Supabase / DeepSeek) — khuyến nghị để BGK chạy lại mã nguồn

```bash
npm ci
npm run dev          # mở http://localhost:3000
```

- Dữ liệu mẫu tổng hợp (4 luật nền, 20 mẫu Threat KB, 6 cảnh báo lịch sử, API key sandbox) được nạp sẵn trong bộ nhớ; dữ liệu mới mất khi tắt server.
- Không có `DEEPSEEK_API_KEY` thì AI chạy **chế độ dự phòng deterministic** (Layer 1 + Policy AST, nhãn "Chế độ dự phòng" trên giao diện).
- `/ops` vào ngay bằng phiên **Demo Analyst** (không cần mã) khi `.env.local` chưa có `OPS_DEMO_PASSCODE`.
- Chạy bản build production cục bộ (`npm run build && npm start`) cần thêm khoá ký phiên Ops: chạy `npm run env:init` (tạo `.env.local` với khoá ngẫu nhiên) trước khi build; khi đó `/ops` hỏi mã `OPS_DEMO_PASSCODE` ghi trong `.env.local`.

### 3.B. Chế độ đầy đủ (Supabase + DeepSeek, giống bản online)

1. **Tạo `.env.local`:** `npm run env:init` → sinh sẵn `FINSHIELD_HMAC_SECRET`, `FINSHIELD_OPS_SESSION_SECRET`, `OPS_DEMO_PASSCODE`; tự dán các khoá còn lại theo bảng dưới. **Không commit `.env.local`.**
2. **Supabase:** tạo project (region Singapore), mở SQL Editor và chạy **theo đúng thứ tự** `supabase/migrations/001_init.sql` → `002_ops_security_and_tx.sql` → `003_guardian_nudges.sql` → `004_community.sql` (bản nâng cấp) → `005_community_unagree.sql` (huỷ đồng tình); sau đó chạy `supabase/verify/post-migration-checks.sql` — mọi dòng phải `ok = true`.
3. **Kiểm tra DeepSeek:** `npm run smoke:deepseek` (2 lời gọi: JSON văn bản → Vision). Nếu báo Vision không dùng được, đặt `DEEPSEEK_VISION_ENABLED=false` (`ADR-007`).
4. **Chạy:** `npm run dev` → `http://localhost:3000/api/health` phải trả `"dbMode":"supabase"`. Vào `/ops` bằng `OPS_DEMO_PASSCODE`.

| Biến môi trường | Bắt buộc ở 3.B | Ý nghĩa |
| :--- | :-: | :--- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Có | Kết nối Supabase (anon chỉ đọc luật ACTIVE qua RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Có | Chỉ dùng phía server; thiếu thì app tự về in-memory (production trả `503` ở `/api/health`) |
| `SUPABASE_JWT_SECRET` | Nên có | Legacy JWT secret để ký kênh Realtime riêng của Người thân; thiếu thì trang Người thân dùng polling |
| `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL` | Có (cho AI live) | DeepSeek API chính chủ (`ADR-002`) |
| `DEEPSEEK_VISION_ENABLED` | Không | `false` để chỉ gửi văn bản cho LLM; ảnh vẫn soi EXIF/ELA/QR tại server |
| `DEEPSEEK_DAILY_CALL_CAP` | Không | Trần lượt gọi AI mỗi ngày UTC (mặc định `400`), giữ trong `audit_logs` |
| `FINSHIELD_HMAC_SECRET` | Có | Khoá HMAC băm số tài khoản/thiết bị (≥ 16 ký tự) cho Mule Graph & Policy |
| `FINSHIELD_OPS_SESSION_SECRET` | Có | Khoá ký cookie phiên `/ops` |
| `OPS_DEMO_PASSCODE` | Có | Mã vào `/ops` khi dùng Supabase (in trong Hướng dẫn sử dụng cho BGK) |
| `OPS_VERIFIED_ANALYST_NAME` | Không | Tên chuyên viên hiển thị trong nhật ký duyệt luật |
| `USE_MOCK_AI` | Không | `true` để chạy bộ phân tích mô phỏng tĩnh |

### 3.C. Kiểm thử & đánh giá

```bash
npm test                                   # Vitest — 89 file (thêm test chống tràn mobile 30/11) (máy yếu: thêm -- --no-file-parallelism)
npm run typecheck                          # tsc --noEmit
npm run build                              # next build
npm run eval -- --mode=deterministic       # Eval $0 trên data/eval-cases.json, ghi docs/research/EVAL_RESULTS.md
npx tsx --env-file=.env.local tests/evals/run-eval.ts --mode=live   # Eval live (cần DeepSeek + Supabase)
```

### 3.D. Triển khai Vercel (bản online)

Import repo vào Vercel (Framework Next.js; region `sin1` đã khai báo trong `vercel.json`), nạp các biến ở bảng 3.B cho môi trường **Production**, deploy, rồi mở `/api/health` bằng tab ẩn danh để xác nhận `dbMode: "supabase"`. Vercel Cron gọi `/api/health` hằng ngày để giữ Supabase hoạt động và dọn luật thử nghiệm hết hạn.

Bản online hiện tại không tự deploy khi push `main`: production chỉ đổi khi đội chủ động deploy (Vercel dashboard hoặc Vercel API) sau khi `npm test` / `npm run build` đạt; sau hạn nộp sẽ khoá hẳn (Freeze Mode, Điều 10.5 & 31.4).

---

## 4. Khai báo Tài sản có sẵn (Pre-existing Assets — Điều 12.5, 28.1 & 31.7 Thể lệ)

| Tên tài sản | Nguồn / Tác giả | Giấy phép | Phạm vi sử dụng trong dự án |
| :--- | :--- | :--- | :--- |
| Nguyên lý hệ thống thiết kế & cấu trúc token tham chiếu từ **ZEN Kaiz Design System** (`Designathon 2026`) | Dizai Studio / ZEN Kaiz (`https://zen-kaiz-ds.vercel.app`) | Free Reference / Tham khảo thiết kế | Chỉ dùng ở giao diện giai đoạn `26–27/11` (`ADR-006`): tham khảo triết lý hệ màu Light/Carbon Dark, cấu trúc mode token & chuyển động spring. Từ `27–28/11` giao diện được **làm lại hoàn toàn** theo ngôn ngữ riêng *"Bằng chứng nổi khối"* (`ADR-009`); trong mã chỉ còn tên một số lớp tiện ích kế thừa (`zen-card`, `zen-focus`). **100% mã nguồn CSS, React components, bàn soi canvas và Brand Mark trong `src/` do đội thi tự viết.** |
| Bảng tra mã BIN ngân hàng (`data/napas-bins.json`) | [VietQR Kit by Casso, danh sách BIN công khai](https://api.vietqr.io/v2/banks) | Nguồn công khai, điều khoản theo nhà cung cấp | 15 mã BIN và tên hiển thị để giải mã VietQR cục bộ (Layer 1 Deterministic Forensics). |

---

## 5. Thư viện mã nguồn mở & Công cụ nền tảng (Điều 28.3 Thể lệ)

| Thư viện / Framework | Phiên bản | Giấy phép | Mục đích sử dụng |
| :--- | :--- | :--- | :--- |
| `next` | `15.5.29` | MIT | Web framework full-stack (App Router, API Routes, SSR/SSE) |
| `react` / `react-dom` | `19.3.1` | MIT | Xây dựng giao diện tương tác người dùng |
| `typescript` | `5.9.3` | Apache-2.0 | Kiểm tra kiểu tĩnh toàn bộ mã nguồn |
| `tailwindcss` / `@tailwindcss/postcss` | `4.3.5` | MIT | Hệ token `--fs-*` của "Bằng chứng nổi khối": nền tối mặc định, `/guardian` & chủ đề sáng porcelain (`ADR-009`) |
| `@supabase/supabase-js` | `2.119.2` | MIT | Kết nối Postgres, Full-Text Search & Realtime Broadcast |
| `openai` | `4.104.0` | Apache-2.0 | SDK tương thích OpenAI gọi DeepSeek-V4.1-Flash chính chủ |
| `zod` | `3.25.76` | MIT | Xác thực dữ liệu đầu vào API & PolicyRuleAST |
| `sharp` | `0.34.5` | Apache-2.0 | Xử lý ảnh server-side cho kiểm định ELA & giải mã QR |
| `jsqr` | `1.4.0` | Apache-2.0 | Giải mã chuỗi QR từ pixel ảnh ở client & server |
| `qrcode` | `1.5.4` | MIT | Sinh mã QR quét thật cho link Người thân & ảnh mẫu tổng hợp |
| `lucide-react` | `0.511.0` | ISC | Bộ icon giao diện |
| Font **Tektur**, **Be Vietnam Pro** & **JetBrains Mono** (qua `next/font/google`) | Google Fonts | SIL OFL-1.1 | Tiêu đề / thân bài / số đo, đều có bộ tiếng Việt (tự host khi build, không gọi Google lúc chạy) — ADR-009 |
| `gsap` | `3.15.1` | GreenSock Standard License (miễn phí) | Lõi chuyển động: timeline trang, nhịp phán quyết, chuyển cảnh, cuộn — tôn trọng `prefers-reduced-motion` (ADR-009) |
| `animejs` | `4.5.0` | MIT | Minh hoạ: bàn soi "nổi khối" trên canvas, đồ thị SVG, đếm số (ADR-009) |
| `@xyflow/react` | `12.12.1` | MIT | Trực quan hóa Đồ thị Thực thể & Tài khoản Mule trên `/ops` |
| `recharts` | `2.15.4` | MIT | Biểu đồ thống kê vận hành & kết quả Eval trên `/ops` |
| `vitest` | `3.2.7` | MIT | Khung kiểm thử đơn vị (TDD) |
| `@vitejs/plugin-react` | `4.7.0` | MIT | Hỗ trợ biên dịch JSX/TSX cho kiểm thử React trong Vitest |
| `tsx` | `4.23.15` | MIT | Chạy script TypeScript cho Eval benchmark & sinh dữ liệu mẫu |
| [`@electric-sql/pglite`](https://pglite.dev/docs/) | `0.6.1` | Apache-2.0 | Công cụ kiểm chứng migration/RPC PostgreSQL offline trong workspace tạm, không thêm vào dependency runtime hay bản app |

---

## 6. Khai báo Công cụ & Mô hình AI đã sử dụng (Điều 28.4 Thể lệ)

### 6.1. Công cụ AI hỗ trợ phát triển (Development AI Agents)
| Công cụ / Mô hình AI | Vai trò trong quy trình phát triển | Ghi chú |
| :--- | :--- | :--- |
| Claude (`Opus 5.5`, `medium–xhigh`) qua Claude Code | Orchestrator & Independent Full-Project Reviewer; làm lại giao diện `T-042` (`ADR-009`) | Hết usage `25/11`–`27/11/2026` (Antigravity tạm thay); nhận lại vai trò từ `27/11/2026` |
| Impeccable (skill thiết kế cho Claude Code, kèm subagent *finish reviewer* & *documenter*) | Quy trình thiết kế giao diện `T-042` | Chọn hướng thị giác, rà soát độc lập bản build theo ảnh chụp, sinh `DESIGN.md` từ code đã ship; mọi quyết định thiết kế do Team Lead duyệt |
| Codex (`GPT Sol 6.1`, `xhigh`; lịch sử có `GPT Sol 6.2` / `Astra 6.2`; Astra đã dừng theo Team Lead) | Lead Engineer & Independent Reviewer | Thiết kế kiến trúc, review độc lập Plan 3 và các task `T-048`, security, evals |
| GPT Sol 6.2 (`xhigh`, subagent, Team Lead cho phép `29/11`) | Independent Reviewer; escalation implementer Task14B vòng4 | Review code GPT Sol 6.1; diff vòng4 do Sol6.2 viết được một reviewer Sol6.1 mới kiểm tra. Không tự review diff mình viết |
| Kimi Code CLI (`Kimi K3`, `high`) | Dự phòng chung khi agent khác hết usage (Acting Lead Engineer / Lead Developer / Independent Reviewer) | Dùng từ `29/11/2026` trong `T-048` |
| Antigravity (`Gemini 4 Neon`, `xhigh`) | Lead Developer & Acting Orchestrator | Điều phối tạm thời, nghiên cứu, UI/UX & full-stack |
| Gemini Pro (`Subagent Reviewer`) | Fresh-Context Branch Code Reviewer | Rà soát độc lập diff toàn nhánh cho Plan 0 và Plan 3 |
| Gemini 4 Hydrogen (`xhigh`) | Code Worker & Researcher | Nghiên cứu dữ liệu, sinh synthetic test cases & viết module |

### 6.2. Mô hình / Dịch vụ AI lõi trong sản phẩm (Runtime Product AI)
| Mô hình / Dịch vụ AI | Nhà cung cấp | Vai trò trong sản phẩm | Ghi chú tuân thủ |
| :--- | :--- | :--- | :--- |
| DeepSeek-V4.1-Flash (`deepseek-flash`) | DeepSeek (Official API) | Phân tích đa phương thức (ảnh bill/chat/QR) & 3-Agent Ops | Chốt chính thức trong `ADR-002` |

---

## 7. Nguồn dữ liệu, Phạm vi sử dụng & Căn cứ pháp lý (Điều 12.4 Thể lệ & FAQ)

| Tên bộ dữ liệu | Nguồn gốc | Phạm vi sử dụng | Căn cứ được phép sử dụng |
| :--- | :--- | :--- | :--- |
| Dữ liệu tổng hợp kịch bản lừa đảo, 20 mẫu Threat KB & 6 cảnh báo lịch sử (`supabase/migrations/001_init.sql`, `src/shared/mocks.ts`, `src/shared/in-memory-repos.ts`) | Đội thi tự tổng hợp dựa trên các hình thái lừa đảo do Bộ Công an (A05) & Hiệp hội An ninh mạng Quốc gia (NCA) công bố | Mô phỏng giao dịch, ảnh bill giả, QR/URL phishing, tra cứu Threat KB & đồ thị Mule trong cuộc thi | 100% dữ liệu hư cấu tự sinh, không chứa thông tin cá nhân (PII) hay dữ liệu giao dịch thật |
| File CSV mẫu tiếng Việt 5 dòng & 3 kịch bản diễn tập `SIMULATED_DRILL` (`src/components/ops/BatchUploadModal.tsx`, `src/app/api/ops/stress-test/route.ts`) | Đội thi tự biên soạn trong phiên Plan 3 | Kiểm thử tính năng tải lô CSV/JSON (`$0`) và diễn tập tải Đồ thị Mule (`MULE_RING`, `QUISHING_WAVE`, `ATO_BURST`) trên `/ops` | 100% dữ liệu hư cấu sử dụng tên miền `.example` chuẩn RFC 2606 và số tài khoản giả lập, không có PII thật |
| Bộ dữ liệu kiểm chuẩn AI **126 tình huống** (83 dev để tinh chỉnh / 43 holdout chỉ để công bố số liệu, `ADR-007`) & 6 mẫu tham khảo (`data/eval-cases.json`, `data/scam-patterns-seed.json`) | Đội thi tự biên soạn từ Plan 1 (Lane 1), mở rộng ở Phase 4 & Tier B | Đánh giá Recall, FPR, độ trễ Layer 1, khả năng chống prompt injection và mô phỏng tác động luật Policy AST | 100% tình huống hư cấu sử dụng tên miền `.example`, không lấy dữ liệu khách hàng hoặc giao dịch thật |
| Danh bạ liên hệ hỗ trợ khẩn cấp & cổng tiếp nhận báo cáo chính thức (`data/official-contacts.json`) | Đội thi tra cứu trực tiếp trên trang web chính thức của 10 ngân hàng thương mại Việt Nam, 5 ví điện tử, Cổng TTĐT Bộ Công an, Cục An ninh mạng (`nospam.vncert.vn`) và Trung tâm An ninh mạng Quốc gia (`tinnhiemmang.vn`) vào ngày `2026-11-28` | Phục vụ kế hoạch hành động sau khi bị lừa đảo ("Lỡ bị lừa?") và chỉ dẫn trình báo cho người dùng (`src/lib/official-data.ts`) | Thông tin công khai do chính đơn vị công bố (`https://` `sourceUrl` + ngày tra `checkedAt` từng mục); không kết nối API hay hệ thống thật của các đơn vị trên |
| Danh sách tài khoản quyên góp chính thức công bố công khai (`data/charity-official-accounts.json`) | Đội thi tra cứu trực tiếp từ cổng thông tin chính thức của Ủy ban Trung ương Mặt trận Tổ quốc Việt Nam (`mattran.org.vn`) và Trung ương Hội Chữ thập đỏ Việt Nam (`redcross.org.vn`) vào ngày `2026-11-28` | Đối chiếu mã BIN và số tài khoản khi người dùng kiểm tra lời kêu gọi quyên góp/từ thiện (`src/lib/official-data.ts`) | Thông tin công khai do chính đơn vị công bố (`https://` `sourceUrl` + ngày tra `checkedAt` + hạn chiến dịch `campaignEndsAt`); chỉ mang tính đối chiếu thông tin công bố, không xác nhận hay tích hợp với tổ chức thiện nguyện/ngân hàng |
| Bài học nhận biết và quiz (`data/awareness.json`) | Đội thi biên soạn 7 bài học và 5 câu hỏi từ hướng dẫn chính thức; nguồn và ngày tra trong dữ liệu | Tự vệ và nhận biết lừa đảo/quyên góp | Nội dung diễn giải, không chứa dữ liệu cá nhân |
| 12 cảnh báo cộng đồng mẫu (`src/shared/in-memory-repos.ts`) | Đội thi tự sinh, tên miền `.example`, nhãn Bài mẫu; số báo cáo mô phỏng | Bảng tin demo và smoke | Không cáo buộc người hay tổ chức thật |
| 10 ảnh biên lai tổng hợp cho bộ eval (`data/eval-receipts/receipt-1..10.jpg`) | Codex (Lead Engineer) tự sinh bằng mã trong phiên `27/11` | Đánh giá nhánh biên lai giả (EXIF/ELA + Vision) trong `data/eval-cases.json` | 100% hình ảnh hư cấu sinh bằng mã, không chụp từ ứng dụng hay giao dịch thật |
| 4 ảnh mẫu tổng hợp cho 1-Click Demo (`public/samples/sample-bill-tampered.jpg`, `sample-chat-shipper-4m.png`, `sample-quishing-qr.png`, `sample-marketplace-listing.png` — tin rao bán giá rẻ bất thường, Tier B) | Đội thi tự sinh bằng mã (`tests/consumer/generate-samples.ts`, dùng `sharp` + `qrcode`) | Kiểm thử soi EXIF/ELA, đọc QR và trải nghiệm demo 3 phút của BGK | 100% hình ảnh hư cấu (ngân hàng "DEMO Bank", tên/STK giả, domain `.example`), không chụp từ ứng dụng hay giao dịch thật |
