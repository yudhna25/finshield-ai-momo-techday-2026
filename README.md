# FinShield AI

Lá chắn chống lừa đảo trước khi chuyển tiền, kèm phòng điều tra gian lận có AI hỗ trợ. Bài dự thi MoMo Tech Contest 2026, chủ đề *Imagine The Future Workspace (Human Centered. AI Powered)*; hướng dự thi: Chống lừa đảo × Trợ lý AI tài chính × An ninh mạng (`ADR-001`).

**Dùng thử:** https://finshield-ai-phi.vercel.app (mở trên điện thoại cho trải nghiệm đúng nhất). Trang Chuyên viên `/ops` cần mã truy cập ghi trong Hướng dẫn sử dụng (PDF) nộp kèm.

**Trạng thái (02/12/2026)** · [Bản ứng dụng đã xác nhận trên production](https://vercel.com/duys-projects-52841bf0/finshield-ai/FWoV3hymsDev5X8Kn3LpKPbN9yKV) chạy mã nguồn `c7b1815` qua commit `6975658`, dùng Supabase và DeepSeek. Bản này hỗ trợ kiểm tra tới 10 ảnh và trợ lý AI trả lời theo ngữ cảnh. Lượt phát hành đã qua typecheck, build và 1.132 test. [Slide PDF v3.3](./deliverables/pitch-deck/pdf/FinShield_AI_Pitch_MoMo_Tech_Contest_2026.pdf) · [Slide HTML có hiệu ứng](./deliverables/pitch-deck/html/deck.html) · [Nhật ký dự án](./.ai/STATE.md). Hướng dẫn sử dụng 1 trang (02/12, có QR) xuất bằng `deliverables/product-guide/export-guide.mjs`; kịch bản video 2:55 ở `deliverables/demo-video/`.

---

## 1. Sản phẩm

- **Người dùng:** dán tin nhắn, đính kèm tối đa 10 ảnh bill / ảnh chat trong một lượt hoặc quét mã QR. FinShield chỉ ra dấu hiệu lừa đảo bằng lời thường, cho bấm *Dừng chuyển*, bật **Phanh 15 giây** trước khi chuyển tiếp, và **nhờ người thân xem giúp** qua một đường dẫn.
- **Cộng đồng:** bảng tin cảnh báo lừa đảo ẩn danh (mỗi máy một bí danh *Ẩn danh #XXXX*), chọn mức độ Thảo luận / Cảnh báo / Nghiêm trọng, đính kèm tới 30 ảnh (bài có ảnh chờ chuyên viên duyệt), đồng tình / đăng lại / báo cáo vi phạm (đủ 5 máy báo cáo thì bài tạm ẩn). Bình luận qua lớp lọc AI trước khi hiện (AI gắn cờ thì không đăng và nói lý do), có trả lời bình luận và thả 6 cảm xúc; AI tóm tắt bình luận.
- **Chuyên viên:** nhận tín hiệu ẩn danh theo thời gian thực; 3 trợ lý AI truy vết đồ thị tài khoản mule và soạn luật chặn; **con người duyệt** rồi luật mới được đẩy ngay về phía người dùng.

| Đường dẫn | Dành cho | Nội dung |
| :--- | :--- | :--- |
| `/` | Người dùng | Bảng tin cộng đồng, Trợ lý AI để kiểm tra, trò chuyện và tìm bước xử lý; lần đầu hỏi nhóm người dùng và "Bạn đang cần giúp gấp?" |
| `/kiem-tra` | Người dùng | Kiểm tra tin nhắn / ảnh / QR, kết quả và lý do, Phanh 15 giây, nhờ người thân, các bước sau khi dừng |
| `/bai/[id]` | Người dùng | Chi tiết cảnh báo, bình luận, trả lời và thả cảm xúc, báo cáo vi phạm |
| `/tu-ve` · `/toi` | Người dùng | Kế hoạch khi lỡ bị lừa, bài học và quiz; hồ sơ trên máy, chế độ Dễ đọc |
| `/guardian/[token]` | Người thân | Xem đúng bằng chứng, khuyên dừng hoặc xác nhận đã gọi |
| `/ops/*` | Chuyên viên | Duyệt bài (tab Tất cả có nhãn trạng thái, Chờ duyệt, Bị báo cáo, Đang hiển thị, Đã xác minh, Đã ẩn; duyệt, xác minh, ẩn, hiện lại, xóa hẳn), hàng đợi cảnh báo, chọn hồ sơ và điều tra 3 AI, đồ thị mule, duyệt / thu hồi luật, bảng thống kê |
| `/developers` | Ví / ngân hàng | API `POST /api/v1/shield/check`, bàn thử request, định dạng tín hiệu liên ngân hàng (đề xuất, chưa tích hợp) |
| `/story` · `/trust` · `/status` | BGK, công chúng | Câu chuyện sản phẩm, trang minh bạch, trạng thái hệ thống |

**Kết quả trên tập holdout độc lập** (43 tình huống, 01/12, [chi tiết](./docs/research/EVAL_RESULTS.holdout.md)): bắt đúng ca nguy hiểm nhất 6/6 (100%), báo nhầm ca an toàn 0/17 (0%), nâng đúng mức ca rủi ro cao 19/20 (95%), chống prompt injection 4/4 (100%), chi phí AI khoảng 14 đ/ca.

## 2. Kiến trúc

- **AI 5 tầng (`ADR-002`):** (1) lọc nhanh tất định dưới 200 ms: đọc VietQR, soi tên miền giả, EXIF/ELA của ảnh, dấu hiệu thao túng tâm lý, che thông tin cá nhân; (2) tra mẫu thủ đoạn bằng Postgres Full-Text Search + `pg_trgm`, không dùng embedding; (3) DeepSeek-V4.1-Flash đọc ảnh và lập luận; (4) bộ luật tất định + con người duyệt, AI không tự khoá hay phát hành luật; (5) Supabase Realtime đẩy luật mới về người dùng.
- **Hạ tầng:** Next.js 15 (App Router, TypeScript, Tailwind v4) trên Vercel Hobby (`sin1`) + Supabase Free (Singapore).
- **Giao diện:** đen trắng kiểu Threads, ưu tiên điện thoại, 2 chế độ Người dùng / Chuyên viên, logo "Nếp lật", có chế độ Dễ đọc và tôn trọng giảm chuyển động. Chuẩn thiết kế: [DESIGN.md](./DESIGN.md); sự thật sản phẩm và giọng văn: [PRODUCT.md](./PRODUCT.md).
- **Tài liệu khác:** quyết định kiến trúc `.ai/DECISIONS.md`, nghiên cứu `docs/research/`, hợp đồng API `docs/architecture/`.

## 3. Chạy cục bộ

Cần Node.js ≥ 20.6 (khuyên dùng 22 LTS).

**A. Chế độ demo, không cần khoá nào** (khuyên dùng để BGK chạy lại):

```bash
npm ci
npm run dev        # http://localhost:3000
```

Dữ liệu mẫu nạp sẵn trong bộ nhớ (mất khi tắt server). Không có `DEEPSEEK_API_KEY` thì AI chạy chế độ dự phòng tất định. `/ops` vào thẳng bằng phiên Demo Analyst khi chưa đặt `OPS_DEMO_PASSCODE`. Muốn chạy `npm run build && npm start` thì chạy `npm run env:init` trước để có khoá ký phiên.

**B. Chế độ đầy đủ (giống bản online):**

1. `npm run env:init` tạo `.env.local` với các khoá ngẫu nhiên, rồi điền các khoá ở bảng dưới. Không commit `.env.local`.
2. Trên Supabase (region Singapore), chạy lần lượt `supabase/migrations/001` → `008`, sau đó `supabase/verify/post-migration-checks.sql` (mọi dòng `ok = true`) và `supabase/verify/community-checks.sql` (bảng cộng đồng bật RLS, `anon` không đọc trực tiếp, hàm `community_*` chỉ `service_role` gọi). Nạp 12 bài mẫu cộng đồng: `node --import tsx scripts/prepare-community-seed.ts > community-seed.sql`, xem lại rồi chạy file này trên Supabase (gắn nhãn `is_seed`, chạy lại không ghi đè).
3. `npm run smoke:deepseek` để kiểm DeepSeek; nếu không đọc được ảnh thì đặt `DEEPSEEK_VISION_ENABLED=false`.
4. `npm run dev`, mở `/api/health` phải thấy `"dbMode":"supabase"`.

| Biến | Bắt buộc | Ý nghĩa |
| :--- | :-: | :--- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Có | Kết nối Supabase (service role chỉ ở server) |
| `SUPABASE_JWT_SECRET` | Nên có | Kênh Realtime riêng cho trang người thân; thiếu thì dùng polling |
| `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL` | Có | DeepSeek API chính chủ |
| `FINSHIELD_HMAC_SECRET`, `FINSHIELD_OPS_SESSION_SECRET`, `OPS_DEMO_PASSCODE` | Có | Băm số tài khoản, ký phiên `/ops`, mã vào `/ops` |
| `FINSHIELD_PAUSE_PUBLIC_INGEST` | Không | Đặt `1` để tạm dừng API phân tích, API v1 và đăng bài cộng đồng, mặc định `0` |
| `DEEPSEEK_VISION_ENABLED`, `DEEPSEEK_DAILY_CALL_CAP`, `OPS_VERIFIED_ANALYST_NAME`, `USE_MOCK_AI` | Không | Tắt đọc ảnh, trần lượt gọi AI/ngày (mặc định 400), tên chuyên viên, AI mô phỏng |
| `PII_HASH_SALT`, `SUPABASE_REALTIME_PRIVATE` | Không | Tên cũ của khoá băm, chỉ dùng khi thiếu `FINSHIELD_HMAC_SECRET`; đặt `false` để dùng kênh Realtime công khai |

**Kiểm thử:** `npm test` · `npm run typecheck` · `npm run build` · `npm run eval -- --mode=deterministic`.

**Triển khai:** import repo vào Vercel, nạp biến môi trường Production, deploy rồi mở `/api/health`. Kiểm tra trạng thái Vercel sau khi cập nhật `main`; đội xác nhận bản production sau khi test và build đạt. Sau hạn nộp sẽ khoá (Điều 10.5 & 31.4).

---

## 4. Tài sản có sẵn (Điều 12.5, 28.1 & 31.7)

| Tài sản | Nguồn | Giấy phép | Phạm vi |
| :--- | :--- | :--- | :--- |
| Nguyên lý token tham khảo từ ZEN Kaiz Design System | Dizai Studio (`zen-kaiz-ds.vercel.app`) | Tham khảo thiết kế | Chỉ ở giao diện 26–27/11; giao diện sau đó làm lại hoàn toàn, trong mã chỉ còn tên lớp `zen-card`, `zen-focus`. Toàn bộ CSS, component và logo trong `src/` do đội tự viết |
| Bảng mã BIN ngân hàng (`data/napas-bins.json`) | [VietQR, danh sách công khai](https://api.vietqr.io/v2/banks) | Theo nhà cung cấp | 15 mã BIN để đọc VietQR cục bộ |

## 5. Thư viện mã nguồn mở (Điều 28.3)

| Thư viện | Phiên bản | Giấy phép | Dùng cho |
| :--- | :--- | :--- | :--- |
| `next` | 15.5.29 | MIT | Framework full-stack |
| `react`, `react-dom` | 19.3.1 | MIT | Giao diện |
| `typescript` | 5.9.3 | Apache-2.0 | Kiểm tra kiểu |
| `tailwindcss`, `@tailwindcss/postcss` | 4.3.5 | MIT | Token `--fs-*` và giao diện |
| `@supabase/supabase-js` | 2.119.2 | MIT | Postgres, Full-Text Search, Realtime |
| `openai` | 4.104.0 | Apache-2.0 | SDK gọi DeepSeek |
| `zod` | 3.25.76 | MIT | Kiểm tra dữ liệu vào và luật |
| `sharp` | 0.34.5 | Apache-2.0 | Xử lý ảnh, ELA, đọc QR ở server |
| `jsqr` | 1.4.0 | Apache-2.0 | Đọc QR |
| `qrcode` | 1.5.4 | MIT | Sinh QR cho link người thân và ảnh mẫu |
| `lucide-react` | 0.511.0 | ISC | Icon |
| `gsap` | 3.15.1 | GreenSock Standard (miễn phí) | Chuyển động trang câu chuyện và kết quả |
| `animejs` | 4.5.0 | MIT | Minh hoạ, đếm số |
| `@xyflow/react` | 12.12.1 | MIT | Đồ thị tài khoản mule trên `/ops` |
| `recharts` | 2.15.4 | MIT | Biểu đồ trên `/ops` |
| Font Be Vietnam Pro, JetBrains Mono (`next/font/google` và slide HTML) | Google Fonts | SIL OFL-1.1 | Font giao diện và trình chiếu. [Giấy phép Be Vietnam Pro](./deliverables/pitch-deck/html/fonts/OFL-BeVietnamPro.txt) · [Giấy phép JetBrains Mono](./deliverables/pitch-deck/html/fonts/OFL-JetBrainsMono.txt) |
| `vitest`, `@vitejs/plugin-react`, `tsx` | 3.2.7, 4.7.0, 4.23.15 | MIT | Kiểm thử, chạy script eval |
| `@electric-sql/pglite` | 0.6.1 | Apache-2.0 | Kiểm migration offline trong workspace tạm, không vào bản app |

## 6. Công cụ và mô hình AI (Điều 28.4)

**Hỗ trợ phát triển:**

| Công cụ | Vai trò |
| :--- | :--- |
| Claude (Opus 5.5) qua Claude Code, kèm skill Impeccable | Orchestrator, reviewer độc lập, thiết kế và làm lại giao diện; quyết định thiết kế do Team Lead duyệt |
| Codex (GPT Sol 6.1 / 6.2, lịch sử có Astra 6.2) | Lead Engineer, review độc lập, bảo mật, eval |
| Kimi Code CLI (Kimi K3) | Dự phòng khi agent khác hết usage (từ 29/11) |
| Antigravity (Gemini 4 Neon), Gemini 4 Hydrogen | Lead Developer / điều phối tạm; nghiên cứu, sinh dữ liệu thử, viết module |
| Gemini Pro (subagent) | Review độc lập diff toàn nhánh |

**Trong sản phẩm:** DeepSeek-V4.1-Flash (`deepseek-flash`, API chính chủ) phân tích ảnh / tin nhắn và chạy 3 trợ lý điều tra (`ADR-002`).

## 7. Nguồn dữ liệu (Điều 12.4)

Mọi dữ liệu mẫu là hư cấu do đội tự tạo, dùng tên miền `.example` và số tài khoản giả, không có thông tin cá nhân hay giao dịch thật.

| Dữ liệu | Nguồn | Dùng cho |
| :--- | :--- | :--- |
| Kịch bản lừa đảo, 20 mẫu thủ đoạn, 6 cảnh báo lịch sử (`supabase/migrations/001_init.sql`, `src/shared/`) | Đội tự tổng hợp theo các hình thái do Bộ Công an (A05) và NCA công bố | Mô phỏng, tra mẫu, đồ thị mule |
| CSV mẫu và 3 kịch bản diễn tập `SIMULATED_DRILL` (`src/components/ops/BatchUploadModal.tsx`, `src/app/api/ops/stress-test/route.ts`) | Đội tự soạn | Thử tải lô và diễn tập trên `/ops` |
| 126 tình huống eval (83 dev / 43 holdout) và mẫu tham khảo (`data/eval-cases.json`, `data/scam-patterns-seed.json`) | Đội tự soạn | Đo độ chính xác, chống prompt injection |
| Danh bạ hỗ trợ khẩn cấp (`data/official-contacts.json`) | Tra trên trang chính thức của 10 ngân hàng, 5 ví, Bộ Công an, Cục An ninh mạng (`nospam.vncert.vn`), Trung tâm An ninh mạng Quốc gia (`tinnhiemmang.vn`) ngày 28/11/2026; mỗi mục có `sourceUrl`, `checkedAt` | Kế hoạch khi lỡ bị lừa |
| Tài khoản quyên góp chính thức (`data/charity-official-accounts.json`) | Tra trên `mattran.org.vn`, `redcross.org.vn` ngày 28/11/2026 | Đối chiếu khi kiểm tra lời kêu gọi quyên góp |
| Bài học và quiz (`data/awareness.json`) | Đội biên soạn từ hướng dẫn chính thức, có nguồn | Trang Tự vệ |
| 12 cảnh báo cộng đồng mẫu (`src/shared/in-memory-repos.ts`) | Đội tự sinh, gắn nhãn "Bài mẫu, số liệu mô phỏng" | Bảng tin demo |
| Ảnh Kết quả, Phanh 15 giây, Cộng đồng, Tự vệ | Chụp giao diện FinShield trong chế độ demo ở vùng 428 × 860, DPR 3. Khung do đội tự dựng theo [thông số iPhone 16 Pro Max](https://support.apple.com/en-us/121032) | [Slide v3.3](./deliverables/pitch-deck/pdf/FinShield_AI_Pitch_MoMo_Tech_Contest_2026.pdf) và [phương án Khoan chuyển.](./deliverables/pitch-deck/khoan-chuyen/FinShield_Khoan_Chuyen.pdf) |
| 5 bài cộng đồng thử nghiệm trên production (không nhãn Bài mẫu, 01/12) | Đội tự viết, nội dung hư cấu, mỗi bài một mã máy thử | Thử luồng đăng, duyệt, bình luận. Đã xóa sau khi kiểm tra |
| 10 ảnh biên lai eval (`data/eval-receipts/`) và 4 ảnh mẫu demo (`public/samples/`) | Sinh bằng mã (`sharp`, `qrcode`; ngân hàng "DEMO Bank") | Eval biên lai giả, demo 1 chạm |
