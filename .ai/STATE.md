# Project Live State — MoMo Tech Contest 2026

> **Cập nhật lần cuối:** `2026-11-28 21:05 +07:00` bởi `Claude (Opus 5.5)` — *Orchestrator* (`T-045` thử rust-anything trên nhánh `exp/rust-anything` + tư vấn hướng đi; production không đổi `dpl_ByagQuCzxx5tqmx2W7ec7W5EhrLk` @ `d03af16`)

---

## 1. Current Phase & Sprint Status

- **Current Phase:** `Phase 5 — Feature Freeze & Deliverables` *(Phase 4 DONE: production live `27/11`, live eval holdout, Phase 4c Tier A, Tier B, UI redesign `T-042` / `ADR-009` live + finish review `ship` `28/11 13:45`)*
- **Next Gate:** Team Lead chạy bước tour `/ops` trên production → **`T-016`** smoke toàn vòng lặp + Feature Freeze `01/12` → **`T-021`** dọn dữ liệu thử production → **`T-017`/`T-018`/`T-019`** Slide PDF, Video MP4, Hướng dẫn sử dụng (ảnh `docs/design/after-20261128/`) → **`T-022`** nộp Google Form trước `18:00 03/12` → **`T-023`** Freeze Mode. Lịch sử hợp nhất các lane:
  - **Lane 1 (Khanh / M1):** `feat/lane-1-ai-core` (`d733ea3`) — **MERGED ON `main` (`7362230`) & WIRED END-TO-END**
  - **Lane 2 (Dương / M2):** `feat/consumer-shield-ui` (`e89351b`) — **MERGED ON `main` (`c76098e`)**
  - **Lane 3 (Team Lead / M3):** `feat/lane-3-ops-workspace` (`19d1085`) — **MERGED ON `main` (`54dc891`)**
  - **UI Redesign (`ADR-006`):** `feat/ui-zenkaiz-worldclass` (`678b205`) — **MERGED ON `main` (`fe83e04`)**
- **Locked Identity (`ADR-001` & `ADR-002` & `ADR-006`):** **FinShield AI** — **Định vị 1** (B2C thật cho Người dùng & Gia đình VN tại `/` + `/guardian/[token]`, nối Realtime với `/ops`), triển khai theo **Phương án B** (có thêm Public API `POST /api/v1/shield/check` & `/developers`), dùng **Next.js 15 TS + Tailwind v4 + ZEN Kaiz UI + Vercel Hobby + Supabase Free + DeepSeek-V4.1-Flash (`deepseek-flash` chính chủ)**.
- **Private GitHub Repo:** `https://github.com/yudhna25/finshield-ai-momo-techday-2026` (**Private**)
- **🌐 Production Live URL (`T-014` DONE `27/11 11:35`):** **https://finshield-ai-phi.vercel.app** — Vercel project `finshield-ai` (Hobby, `sin1`), Supabase project Singapore, DeepSeek `deepseek-flash` (Vision OK). Health `ok`/`supabase`/`warnings: []`; mở ẩn danh 200 (các URL `*-duys-projects-*.vercel.app` bị Vercel Authentication chặn — **chỉ nộp domain `finshield-ai-phi.vercel.app`**). E2E production **17/17**. **Quy tắc deploy:** push lên `main` **không** tự cập nhật production — Vercel Hobby chặn (`BLOCKED`) deploy Git từ tác giả `MoMo TechDay Team <…@momo-techday.local>`. Production chỉ đổi khi **chủ động deploy** (Claude qua Vercel MCP `create_deployment` từ `main`, hoặc Team Lead trên dashboard), sau khi `npm test`/`build` xanh. Vẫn bật Freeze-mode (ngắt Git) ở `T-023`.
- **Handoff toàn dự án gần nhất:** [Phase 4b Infra Hardening](./handoffs/20261127-1001_orchestrator_phase4b-infra-hardening.md) và [báo cáo](./reports/20261127-1001_orchestrator_phase4b-infra-hardening.md) · giao việc: [dispatch 0948](./handoffs/20261127-0948_orchestrator_parallel-p1-dispatch.md) · review gốc: [Full-Project Review 0931](./reports/20261127-0931_orchestrator_full-project-review.md).
- **🦀 T-045 rust-anything + tư vấn hướng đi (`28/11 21:05`):** `decodeQrFromImageBase64` port sang Rust trên nhánh **`exp/rust-anything @ d111427`** (worktree `.worktrees/rust-anything`): gate PASS, 229/229 ca, 1,8× nhanh hơn — **chưa `enable`, không merge trước `03/12`** (module chỉ build cho Windows; Vercel chạy Linux). `main` chỉ đổi docs. Đề đọc lại: `exam.json` không đổi, **BGK trên web 11 người**, trọng số tiêu chí không công bố. Tư vấn: giữ sản phẩm, thêm quét QR bằng camera (`T-046`) + trợ lý "Tôi vừa bị lừa" (`T-047`), tối đa 1 cảnh 3D ở `/story`, ưu tiên video/slide — **chờ Team Lead quyết**. Handoff: [rust-anything-and-direction](./handoffs/20261128-2105_orchestrator_rust-anything-and-direction.md) · [report](./reports/20261128-2105_orchestrator_rust-anything-and-direction.md).
- **📖 T-044 Lời thường `/story` & `/trust` (`28/11 20:15`):** production **`dpl_ByagQuCzxx5tqmx2W7ec7W5EhrLk`** @ **`main d03af16`**. `/story` hiển thị qua `src/components/consumer/story-plain.ts` (cùng số chương/chỉ số/nguồn, số liệu holdout giữ nguyên; `story-chapters.ts` không đổi); sơ đồ vòng lặp thành danh sách bước trên điện thoại. `/trust` đổi thành **Trang minh bạch** bằng lời thường, thuật ngữ (L1–L5, HMAC-SHA256, Recall/FPR, holdout, DRAFT_BY_AI…) chỉ còn trong bảng thu gọn cuối trang. Link "Trust Center" ở `/`, `/developers`, `/status` → "Trang minh bạch". `main`: **375/375 test**, build PASS. Handoff: [plain-story-trust](./handoffs/20261128-2015_orchestrator_plain-story-trust.md) · [report](./reports/20261128-2015_orchestrator_plain-story-trust.md).
- **🗣️ T-043 Lời thường + hiệu năng (`28/11 15:15`):** production **`dpl_3D1Mxjd9SVMopqK9iXZagVpZ7mCa`** @ **`main 666add8`**. Chữ trên `/`, màn kết quả và `/guardian` viết lại cho sinh viên/người lớn tuổi (không còn ELA, EXIF, HMAC, PII, L1–L4, Vision AI, mã luật…) qua `src/components/shared/plain-copy.ts`; dữ liệu gốc & module đóng băng giữ nguyên. Hiệu năng (CPU chậm 4×): màn chờ điện thoại 28→60 fps, cuộn 17→~48 fps, máy tính 26→53 fps; JS `/` 190→150 kB. `main`: **372/372 test**, build PASS. Handoff: [plain-language-perf](./handoffs/20261128-1515_orchestrator_plain-language-perf.md) · [report](./reports/20261128-1515_orchestrator_plain-language-perf.md).
- **🎨 T-042 UI redesign DONE (`28/11 13:45`):** production **`dpl_4nd2uqHQwTxXyqa5A9ZSY69KTK7i`** @ **`main 341a014`** (trước đó `dpl_8VUsWcHRGccfT389KFvwSsJQLnWB` @ `d3e3c57`) (alias `finshield-ai-phi.vercel.app`). Thế giới "Bằng chứng nổi khối" (`ADR-009`); finish review Impeccable vòng cuối **ship** (8 mục sửa: nút chính trong màn đầu, thanh hành động dính đáy, phanh số đếm UV lớn, cột phải trung tính, cột độ nổi sổ vật chứng, nhãn bằng chứng, `/ops` một nút chính). Team Lead quyết 28/11: giữ "Bỏ qua đếm ngược" 3 giây; Shield Pulse bỏ số "s/nhịp". **`DESIGN.md` + `.impeccable/design.json` là chuẩn thiết kế cho mọi màn mới.** `main`: 369/369 test (tuần tự), build PASS (`/` 190 kB). Còn: Team Lead chạy bước tour `/ops`, lệch nhỏ ghi trong report, `T-021`. Handoff: [ui-finish-review-designmd](./handoffs/20261128-1345_orchestrator_ui-finish-review-designmd.md) · [report](./reports/20261128-1345_orchestrator_ui-finish-review-designmd.md).
- **(Cũ) Chuẩn bị làm lại UI (`T-042`, chuẩn bị `27/11`):** Team Lead mở phiên UI riêng. Đọc [UI Redesign Brief](../docs/design/UI_REDESIGN_BRIEF.md) trước (bất biến, ràng buộc, 5 quyết định cần chốt), ảnh hiện trạng `docs/design/baseline-20261127/`. Điểm khôi phục: tag `pre-ui-redesign-20261127` (`f16fb51`) + deploy `dpl_2gdLqJvYJfxdfPeamiGMMrTEUnL9`. Merge + deploy UI mới trước `01/12 18:00`; Slide/Video làm sau khi UI xong.
- **Tier B DONE (`T-041`, `27/11 14:10`):** B1 `/story` 5 chương · B2 lừa đảo mua bán online (5 tín hiệu L1 + preset #5 + ảnh mẫu) · B3 Policy Drafter ngưỡng QĐ 2345 (≥ 10 triệu → `REQUIRE_GUARDIAN`, `requireOnCall`) · B4 Shield Pulse · B5 Khoá chuyển tiền 30 phút (mô phỏng) · SIMO-ready trên `/developers` (đề xuất, chưa tích hợp). `main` 364/364 test. **Live holdout mới (số chính thức cho Slide):** CRITICAL 6/6 · FPR 0/17 · **HIGH 15/20 (75%)** · injection 4/4 · Ops drafts 6/6 · ~11 VND/ca. Handoff: [tier-b-closeout](./handoffs/20261127-1410_orchestrator_tier-b-closeout.md) · [report](./reports/20261127-1410_orchestrator_tier-b-closeout.md).
- **Phase 4c Tier A DONE & LIVE (`27/11 14:15`, `865474d`):** A1 cộng đồng HMAC · A2 Kill-Chain + câu hỏi cuộc gọi · A3 Stop Rate · A4 `/trust` `/status` `security.txt` · A5 heatmap ELA · A6 Dễ đọc. `main` 338/338 test. Handoff: [phase4c-closeout](./handoffs/20261127-1415_orchestrator_phase4c-closeout.md).
- **Nghiên cứu benchmark (`27/11 ~13:00`):** [R03](../docs/research/R03_benchmark_antiscam_and_ui_upgrade.md) — MoMo đã có Receiver Label/AI hành vi/"Kiểm trước tin sau"; đề xuất Phase 4c Tier A (A1–A6) theo `ADR-008` (**PROPOSED**, chờ Team Lead chọn).
- **Production hiện tại `e10813c` (`27/11 12:32`):** gồm T-034 + Antigravity + Codex. Xác minh: health `ok`, AI giải thích hiển thị, ô ELA trên preset bill, `/ops` KPI từ `shield-live-holdout`. **Phase 4 coi như xong phần kỹ thuật** → tiếp theo `T-016` smoke 01/12, `T-017`..`T-019` deliverables, dọn dữ liệu thử (`T-021`).
- **Phase 4b hợp nhất (`27/11 12:30`):** merge Antigravity (`e4d4afb`) + Codex (`b610de1`) sau review chéo của Claude; `main` **46/46 suites, 308/308 tests**, `tsc`, build xanh. **Live eval holdout (ADR-007):** CRITICAL 6/6 · FPR 0/17 · **HIGH 14/20 (70%)** · injection 4/4 · Ops drafts 6/6 · ~11 VND/ca — *đã được thay bằng lần chạy sau Tier B (HIGH 15/20).*
- **Kiểm tra live trên máy Team Lead (`27/11 ~10:45`):** Supabase 22/22 (migration/seed/RLS/RPC ACL), DeepSeek smoke văn bản + **Vision OK**, end-to-end `next dev` 17/17 (Consumer → Guardian → Report → Ops passcode → 3-Agent → Duyệt → API v1 → Thu hồi → Realtime). Còn: Policy Drafter luôn `FALLBACK` (giao Codex), ELA ảnh bill (Antigravity), deploy Vercel (`T-014`).
- **`main @ 7898848` (đã push GitHub `27/11 ~10:55`):** đã merge `--no-ff` nhánh `feat/p4-orchestrator-infra-hardening` (`cc4b1b2`) + sửa shebang CRLF; `44/44` suites (`278/278` tests), `tsc` 0 lỗi, `next build` PASS. Codex/Antigravity tạo worktree từ `main` mới này. **Tiếp theo:** Team Lead import repo vào Vercel (`T-014`).
- **Tái xác minh độc lập (Claude, `27/11 09:2x`, `main @ fb80722`):** `41/41` suites (`261/261` tests) PASS, `tsc --noEmit` 0 lỗi, eval deterministic 5/5 (HIGH-cohort `5/48`), `next build` 20 routes PASS, repo GitHub **PRIVATE** (đã kiểm tra `gh repo view`). Phát hiện chính: ảnh `fake-bill-8m5` ELA 2/100 (không bbox), 28/48 ca HIGH không bao giờ gọi LLM, Threat KB Supabase gần như không khớp, `npm run dev` làm Guardian/Report 404.
- **Trạng thái xác minh trên `main`:** **41/41 test suite (261/261 test) PASS**, **5/5 tiêu chí Eval deterministic PASS** (`14/14` CRITICAL Recall `100.0%`, `1/20` Legit FPR `5.0%`, `0.23 ms` Layer 1 p95, `6/6` Prompt Injection `100%`, `6/6` Ops drafts `100%`), `tsc --noEmit` 0 lỗi, `next build` đạt đủ **20 route** (bao gồm `ƒ /api/v1/shield/check`, `ƒ /api/shield/analyze`, `ƒ /api/ops/investigate`), `package-submission.ps1 -VerifyBuild` đạt (`278` file sạch, `1521.1 KB`, `0` vi phạm). Đã nối thông 100% khép kín: `POST /api/shield/analyze` -> `analyzeShieldInput` (Lane 1), `POST /api/ops/investigate` -> `runOpsInvestigation` (Lane 1), `POST /api/v1/shield/check` -> `getServerRepos()` + `resolveRuntimeHmacSecret()`, đồng nhất HMAC `recipientAccountHash` & mask `••••XXXX` xuyên suốt Consumer `/` ↔ Ops `/ops` ↔ API v1.

---

## 2. Active Agent Roles & 3-Human Swimlanes

### AI Agents
| Vai trò | Agent đang giữ | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Orchestrator** | **Claude** (`Opus 5.5`, `medium–xhigh`) | **ACTIVE** | Nhận lại từ Antigravity `2026-11-27 09:19` (ROSTER #3) |
| **Lead Engineer** | **Antigravity** (`Gemini 4 Neon`, `xhigh`) — *Acting* | **ACTIVE** | Tạm tiếp quản thay **Codex (GPT Sol 6.2)** hết usage đến `19:41` (`2026-11-26`) |
| **Lead Developer** | **Antigravity** (`Gemini 4 Neon`, `xhigh`) | **ACTIVE** | Kiêm nhiệm Acting Lead Engineer + Lead Developer; review PR sửa P1 |
| **Code Worker & Researcher** | **Gemini 4 Hydrogen** (`xhigh`) | STANDBY | Sẵn sàng sinh `eval-cases.json` & ảnh mẫu tổng hợp |

### 3-Human Swimlane Trackers (Zero-Collision)
| Swimlane | Human Owner | Spec riêng | Board riêng |
| :--- | :--- | :--- | :--- |
| **Lane 1: AI & Security Core + API v1** | **Team Lead / yudhna25** *(tạm giữ thay Khanh từ `27/11 09:48`)* | [lane-1-khanh-ai-core-spec.md](../docs/superpowers/specs/2026-11-25-lane-1-khanh-ai-core-spec.md) | [.ai/lanes/lane-1-core.md](./lanes/lane-1-core.md) |
| **Lane 2: Consumer & Guardian Shield** | **Team Lead / yudhna25** *(tạm giữ thay Dương từ `27/11 09:48`)* | [lane-2-duong-consumer-shield-spec.md](../docs/superpowers/specs/2026-11-25-lane-2-duong-consumer-shield-spec.md) | [.ai/lanes/lane-2-consumer.md](./lanes/lane-2-consumer.md) |
| **Lane 3: Ops Workspace, Dev Portal & Deliverables** | **Team Lead / yudhna25 (M3)** | [lane-3-ops-workspace-spec.md](../docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md) | [.ai/lanes/lane-3-workspace.md](./lanes/lane-3-workspace.md) |

---

> **🤖 Agent đang chạy (khởi động bởi Orchestrator `27/11 12:00`):** **Codex** qua `codex exec` (`gpt-6.2-sol` xhigh, `--approve-for-me`) tại `.worktrees/codex` nhánh `feat/p4-codex-ai-eval` — log `.worktrees/codex-run.log`, kết quả cuối `.worktrees/codex-last.md`; **Antigravity** qua `agy -p` (`gemini-4-neon-xhigh`, default mode vì máy không có terminal sandbox) tại `.worktrees/antigravity` nhánh `feat/p4-antigravity-consumer-ux` — log `.worktrees/antigravity-run.log`. Prompt: `.worktrees/{codex,antigravity}-prompt.md`. Không agent nào được push/merge; Orchestrator review chéo rồi merge.

> **Phân công AI song song Phase 4b (`27/11 09:48`, `ADR-007`):** Claude → `T-014A`, `T-015A`, `T-025`, `T-027`, `T-029`, `T-020`, `T-031` (nhánh `feat/p4-orchestrator-infra-hardening`, thư mục gốc) · Codex → `T-024`, `T-028`, `T-030` backend (`.worktrees/codex`) · Antigravity → `T-026`, `T-032`, `T-030` UI (`.worktrees/antigravity`). Chi tiết & prompt khởi động: [dispatch 0948](./handoffs/20261127-0948_orchestrator_parallel-p1-dispatch.md).

---

## 3. Countdown & Critical Milestones (GMT+7)

| Mốc sự kiện | Thời hạn | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Kiểm tra email xác nhận đăng ký từ BTC** | **`26/11/2026 (24h sau ĐK)`** | **DONE** | Đã nhận email xác nhận từ BTC cho đội **HooCsGang** (`26/11/2026`) |
| Duyệt 4 bản Spec & 4 bản Plan cho Khanh, Dương, Team Lead | `25/11` | **DONE** | Đã phê duyệt Spec + Plan; chọn Native cho Plan 0 |
| Plan 0: Shared Foundation (`src/shared/`, `001_init.sql`, Dual-Surface Shell) | `26/11` | **DONE (Merged `main`)** | Merged & pushed to Private `origin/main` — 26/26 tests PASS, `tsc --noEmit` 0 errors |
| Chạy song song 3 Lane (Plan 1 / Plan 2 / Plan 3) | `26/11 – 30/11` | **DONE (Merged `main`)** | Cả 3 Lane + ZEN UI đã merge `--no-ff` vào `main` và nối thông end-to-end (`261/261` tests PASS) |
| **Full-Project Review độc lập (Claude Orchestrator)** | `27/11` | **DONE** | 3 cổng P0 + 9 P1 + 11 P2; kế hoạch Phase 4–6 tại handoff `20261127-0931` |
| Supabase + Vercel + DeepSeek smoke (`T-007C`, `T-014`, `T-015A`) | `27/11 – 28/11` | **NEXT** | Cần Human M3 cấp tài khoản/key |
| Sửa P1 song song + live eval holdout (`T-024`..`T-030`, `T-015`) | `28/11 – 30/11` | TODO | Mỗi lane nhánh riêng, Antigravity review |
| Đóng băng tính năng cốt lõi (Feature Freeze) | `01/12/2026 23:59` | UPCOMING | Smoke 8 bước `T-016` trên Production URL |
| **Hạn nộp nội bộ / Hạn chót chính thức (Hard Freeze)** | **`03/12 18:00` / `23:59:59`** | HARD DEADLINE | Slide `<= 10` trang cố định cho Chung kết `11/12`; uptime tới `11/12` |

---

## 4. Active Task Locks
- `src/shared/*`, `supabase/migrations/001_init.sql`, `src/components/shared/*`, `src/app/{layout.tsx,globals.css}`: **FROZEN on `main`** (chỉ sửa qua ADR mới).
- 3 Swimlanes đã mở khóa chạy song song trên 3 nhánh riêng theo `docs/architecture/TEAM_WORKFLOW.md`.
- `main @ fb80722` đã tích hợp đầy đủ Plan 0 + 3 Lane + ZEN UI + Migration 001..003 và đã qua Full-Project Review của Claude (`27/11`). **Không có lock đang mở.** Việc sửa P1 mở theo lane: L1 → `T-024`, `T-028`, `T-030` (`src/lib/ai/*`, `src/lib/detectors/*`, `data/eval-cases.json`); L2 → `T-026`, `T-032` (`tests/consumer/generate-samples.ts`, `public/samples/*`, `src/components/{consumer,shield}/*`, `src/app/api/shield/*`); L3 → `T-014A`, `T-025`, `T-027`, `T-029` (`src/lib/db/*`, `src/app/(ops)/*`); Orchestrator → `T-031`, `T-020` (`README.md`, `.ai/DECISIONS.md`). `src/shared/*` & `001_init.sql` vẫn FROZEN — không task nào ở trên cần sửa chúng.
