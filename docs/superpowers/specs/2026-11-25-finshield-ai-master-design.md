# FinShield AI — Master Product & System Design Specification

> **Ngày lập:** `2026-11-25` | **Phiên bản:** `1.0 (Draft for Builder Review & Approval)`  
> **Cuộc thi:** MoMo Tech Contest 2026 — *Imagine The Future Workspace (Human Centered. AI Powered)*  
> **Repository (Private):** `https://github.com/yudhna25/finshield-ai-momo-techday-2026`  
> **Chủ đề dự thi:** **Chống lừa đảo** × **Trợ lý AI (Thanh toán & Tài chính)** × **An ninh mạng**  
> **Tài liệu tách riêng theo Lane:**
> - Lane 1 (AI & Security Core — **Khanh**): [`2026-11-25-lane-1-khanh-ai-core-spec.md`](./2026-11-25-lane-1-khanh-ai-core-spec.md)
> - Lane 2 (Consumer & Family Shield — **Dương**): [`2026-11-25-lane-2-duong-consumer-shield-spec.md`](./2026-11-25-lane-2-duong-consumer-shield-spec.md)
> - Lane 3 (Ops Workspace, Developer API Portal, Infra & Deliverables — **Team Lead / yudhna25**): [`2026-11-25-lane-3-ops-workspace-spec.md`](./2026-11-25-lane-3-ops-workspace-spec.md)

---

## 1. Intent & The Why (Bài toán thật & Động lực cốt lõi)

Tại Việt Nam, các biện pháp bảo mật kỹ thuật như xác thực sinh trắc học (QĐ 2345) giúp ngăn chặn chiếm đoạt mật khẩu nhưng **bất lực khi chính nạn nhân bị thao túng tâm lý và tự tay quét mặt chuyển tiền**. Theo thống kê Bộ Công an (A05) và Hiệp hội An ninh mạng Quốc gia (NCA):
- Thiệt hại lừa đảo trực tuyến năm 2024 ước tính **~18.900 tỷ đồng** (`1/220` người dùng smartphone là nạn nhân), năm 2025 **> 8.000 tỷ đồng** (gần **40.000 tỷ đồng** giai đoạn 2020–2025), và 9 tháng đầu 2026 tiếp tục ghi nhận **> 1.800 vụ** với thủ đoạn tinh vi (giả danh Shipper + tổng đài "hủy gói hội viên 4 triệu/tháng", giả danh Công an/VNeID cài mã độc APK, dán đè QR "Quishing", và biên lai chuyển khoản giả).
- **~89% nạn nhân** có kể lại với người thân/bạn bè — nhưng thường là **sau khi đã mất tiền**.
- Chỉ **~45,69% nạn nhân** trình báo cơ quan chức năng — tạo ra điểm mù hơn **54%** khiến đội ngũ chống gian lận fintech phản ứng chậm hơn làn sóng lừa đảo mới.

**Sứ mệnh của FinShield AI:**
1. **Bảo vệ con người ngay trước khoảnh khắc tiền rời ví (Human Centered):** Cung cấp một công cụ dùng thật ngay hôm nay trên ảnh chụp chat Zalo/SMS thật, ảnh bill thật, mã VietQR thật và đường link thật; can thiệp vào tâm lý bằng **Phanh nhận thức 15 giây (Cognitive Cooling-Off)** và đưa thói quen hỏi người thân `89%` lên trước thời điểm chuyển tiền qua **Link Người thân Đồng duyệt 1 chạm (Family Guardian Co-Sign)**.
2. **Biến tín hiệu phòng vệ thành Không gian Điều tra Agentic cho Đội ngũ Fintech (Future Workspace):** Đưa báo cáo ẩn danh (đã che PII) từ người dùng về trung tâm `/ops`, nơi **3 AI Agents** tự động lần theo đồ thị tài khoản *mule ngủ đông*, soạn luật bảo vệ xác định (`PolicyRuleAST`), và **chờ chuyên viên con người duyệt 1 chạm** (*"Dẫn dắt AI, đừng để AI dẫn dắt mình"*) để luật mới tự động có hiệu lực Realtime bảo vệ toàn bộ người dùng và hệ thống tích hợp API.

---

## 2. Target Users (Định vị 1 — B2C Thật + Tuyến sau Fintech Ops & API Mở)

| Nhóm đối tượng | Vai trò trong sản phẩm | Cách dùng sản phẩm THẬT ngay hôm nay |
| :--- | :--- | :--- |
| **1. Người dùng thanh toán số & Gia đình Việt Nam** *(Đối tượng chính)* | Chủ tài khoản cá nhân, sinh viên, người mua sắm online, người lớn tuổi & người thân bảo hộ (Guardian). | Mở `/` trên điện thoại hoặc máy tính -> thả ảnh chat/bill/QR thật hoặc dán link thật -> nhận phán quyết rủi ro tức thì -> dùng Phanh nhận thức 15s -> gửi link `/guardian/[token]` qua Zalo/Messenger để người thân bấm duyệt/chặn thật Realtime -> bấm gửi báo cáo ẩn danh. |
| **2. Đội ngũ Vận hành Chống gian lận & An ninh mạng (Fraud & SecOps)** *(Đối tượng thứ cấp — Future Workspace)* | Chuyên viên Risk/Fraud Ops, SecOps, Quản trị cộng đồng an toàn số. | Mở `/ops` -> theo dõi báo cáo thật đổ về Realtime hoặc upload file CSV/JSON cảnh báo thật -> kích hoạt **3 AI Agents** điều tra + xem Đồ thị Thực thể -> bấm **Duyệt & Xuất bản Luật** đẩy thẳng về bảo vệ toàn bộ người dùng. |
| **3. Lập trình viên / Hệ sinh thái Fintech & Shop Online** *(Đối tượng mở rộng — Phương án B)* | Kỹ sư tích hợp tại ví điện tử, ngân hàng số, sàn TMĐT, hệ thống POS/shop. | Mở `/developers` -> lấy Sandbox API Key dùng thử -> gọi trực tiếp `POST /api/v1/shield/check` qua `curl`/JS/Python hoặc Live Playground để tích hợp bộ lọc + luật phòng vệ của FinShield AI vào app của họ. |

---

## 3. Goals, Non-Goals & Anti-Goals

### Goals (Phải đạt)
1. **100% Sản phẩm thật dùng được ngay trên dữ liệu thật:** BGK thả ảnh bill/chat/QR thật hoặc link thật bất kỳ của chính họ vào `/` -> chạy phân tích thật; gửi link `/guardian/[token]` mở trên thiết bị khác -> cập nhật Realtime thật; duyệt luật ở `/ops` -> áp dụng thật ở lượt quét kế tiếp trên `/` và `POST /api/v1/shield/check`.
2. **AI là thành phần cốt lõi (Không phải GPT Wrapper):** Kiến trúc 5 tầng kết hợp bộ kiểm định xác định `< 200ms` (`$0`) + `DeepSeek-V4.1-Flash` Vision/Agentic streaming + Policy Engine JSON AST xác định + bộ đo kiểm định lượng (`60–100` ca eval).
3. **4 kịch bản cấp bách nhất tại Việt Nam đạt độ hoàn thiện cực cao:** (1) Combo giả danh Shipper "hủy gói 4 triệu/tháng" & Công an VNeID/APK nối chùm Mule ngủ đông, (2) Quishing VietQR/link giả, (3) Bill chuyển khoản giả, (4) Giao dịch sạch `< 200ms` chống mệt mỏi cảnh báo.
4. **Thẩm mỹ Visual đỉnh cao & Zero-Friction 3 phút:** Không tường đăng ký/OTP rườm rà; có 4 nút *"Thử nhanh dữ liệu mẫu"* tinh tế bên cạnh khung nhập liệu thật; giao diện sáng–tối phân tách vai trò sắc sảo, typography & micro-interactions chuẩn sản phẩm thương mại.
5. **Vận hành bền vững tới `11/12/2026` trong ngân sách `<= $20`:** Không sleep DB, không lỗi payload quá `4.5 MB`, có fallback khi API nghẽn.

### Non-Goals (Chủ động loại bỏ để dồn lực 6 ngày)
- Không nghe lén/chặn cuộc gọi âm thanh cấp hệ điều hành (Android/iOS native dialer).
- Không tích hợp cổng thanh toán/chuyển tiền thật hoặc API nội bộ của MoMo/ngân hàng (BTC không cấp sandbox).
- Không xây hệ thống đăng ký tài khoản email/OTP phức tạp hay phân quyền RBAC doanh nghiệp nhiều tầng.
- Không dựng server Python/microservice riêng biệt (giữ 100% monorepo TypeScript trên Vercel).

### Anti-Goals (Những thứ coi như THẤT BẠI kể cả khi code chạy)
- **Bản trình diễn giả lập / Mockup đóng hộp:** Khung điện thoại giả hoặc dữ liệu hardcode chỉ chạy đúng với 3 nút bấm mẫu mà hỏng khi BGK nhập nội dung thật.
- **Alarm Fatigue (Báo động giả):** Giao dịch sạch `250.000đ` ăn trưa bị chặn nhầm hoặc bắt chờ 15 giây gây ức chế.
- **AI tự tung tự tác:** Agent tự khóa tài khoản hoặc tự kích hoạt luật chặn toàn hệ thống mà không qua bước duyệt của con người (trái triết lý *"Human Centered"* & *"Dẫn dắt AI"*).
- **Chết giữa tuần chấm (`04/12 – 11/12`):** Supabase Free bị auto-pause sau 7 ngày, hết credit API, hoặc ảnh upload `> 4.5 MB` văng lỗi `413`.
- **Vi phạm thể lệ MoMo:** Lộ repo Public, sửa code/live URL sau `23:59:59 03/12`, thiếu khai báo nguồn dữ liệu/AI/OSS trong `README.md`.

---

## 4. Hard Constraints (Ràng buộc Kỹ thuật, Ngân sách & Cuộc thi)

| Hạng mục | Ràng buộc cứng | Giải pháp bắt buộc trong thiết kế |
| :--- | :--- | :--- |
| **Thời gian** | Nộp trước `23:59:59, 03/12/2026` (mục tiêu `18:00 03/12`); chỉ có **6 ngày code (`26/11–01/12`)** cho 3 người. | Chia 3 Swimlanes độc lập hoàn toàn sau khi khóa `src/shared/` vào ngày `26/11`. |
| **Hosting** | **Vercel Hobby (Free):** Fluid Compute `maxDuration` tới `300s`, request body tối đa **`4.5 MB`**. | Nén & resize ảnh ở client xuống `<= 1600px`, JPEG `< 1.5 MB` (trích xuất EXIF cơ bản ở client trước khi nén). |
| **Database** | **Supabase Free:** `500 MB` Postgres, `1 GB` Storage, Realtime; **auto-pause sau 7 ngày không hoạt động**. | **Vercel Cron Job** (`0 1 * * *`) gọi `GET /api/health` (`SELECT count(*) FROM policy_rules`) mỗi ngày để DB thức 100% tới `11/12/2026`. |
| **Model AI** | **DeepSeek-V4.1-Flash (`deepseek-flash`):** Native Vision, `1M` context, tool calling, JSON mode, Prompt Caching (`$0.15–$0.30`/1M in, `$0.003–$0.006`/1M cache hit, `$0.60–$1.20`/1M out). **Không có endpoint embedding.** | Dùng duy nhất 1 API key DeepSeek; tầng tra cứu mẫu lừa đảo dùng **Supabase Postgres Full-Text + `pg_trgm` + cấu trúc typology** (`$0`, `< 30ms`). Bảo vệ API bằng rate limit per-IP + fallback xác định khi timeout. |
| **Ngân sách** | Tối đa `~$20 USD` (không có tài khoản AWS/Kiro). | Chi phí dự kiến cả mùa thi `$1–$3` cho DeepSeek API; giữ ngân sách còn lại làm dự phòng. |
| **Thể lệ MoMo** | Repo **Private** tới `11/12`; đóng băng code/slide/live URL sau `03/12`; Slide `<= 10` trang PDF cố định cho Chung kết; Video `<= 3` phút MP4; Guide `<= 1` trang A4 PDF; 100% dữ liệu tổng hợp hợp pháp (Điều 12.4). | Ghi sẵn danh mục OSS, AI tools, dữ liệu tổng hợp vào `README.md`; đóng băng deploy lúc `18:00 03/12`. |

---

## 5. Approaches Considered & Final Selection

Trong giai đoạn brainstorming, đội đã cân nhắc 3 phương án triển khai cho **Định vị 1**:
1. **Phương án A — Web App Sản phẩm Thật 3 Bề mặt (`/`, `/guardian/[token]`, `/ops`):** Gọn nhất trong 6 ngày, tập trung 100% thẩm mỹ B2C & Ops, nhưng thiếu đầu ra tích hợp hệ sinh thái cho doanh nghiệp/ví điện tử.
2. **Phương án B — Phương án A + Public Shield API (`/api/v1/shield/check`) & Developer Portal (`/developers`) *(ĐÃ CHỌN)*:** Giữ trọn vẹn 3 bề mặt sản phẩm thật, đồng thời đóng gói chính lõi kiểm định của Lane 1 thành REST API chuẩn có Sandbox Key và Live Playground trên `/developers`. Tốn thêm ~0.5 ngày công nhưng bứt phá mạnh ở tiêu chí *Tiềm năng tác động* và đáp ứng trọn vẹn cả *"ứng dụng, dịch vụ API, công cụ"* trong đề bài.
3. **Phương án C — B2C Gia đình tối giản `/ops`:** Nhẹ rủi ro tiến độ nhất nhưng làm mất sức mạnh của Hướng B (Agentic Fraud & SecOps Workspace) và vế *"thay đổi cách đội ngũ fintech làm việc"*.

**Quyết định đã chốt:** **Phương án B**.

---

## 6. High-Level System Architecture & Closed-Loop Data Flow

```text
                       ┌───────────────────────────────────────────────┐
                       │         FINSHIELD AI (Next.js on Vercel)      │
                       └───────────────────────────────────────────────┘
          ┌────────────────────────────┬───────────────────────────┬────────────────────────┐
          ▼                            ▼                           ▼                        ▼
┌────────────────────┐    ┌────────────────────────┐   ┌───────────────────────┐  ┌───────────────────┐
│  / (Consumer App)  │    │ /guardian/[token]      │   │ /ops (SecOps Hub)     │  │ /developers       │
│  Lane 2 — Dương    │    │ Lane 2 — Dương         │   │ Lane 3 — Team Lead    │  │ Lane 3 + Lane 1   │
│  - Upload thật     │    │ - Link gửi qua Zalo/QR │   │ - Realtime Alert Feed │  │ - API Key Sandbox │
│  - Phanh 15s       │◄──►│ - 1 chạm Dừng/Duyệt    │   │ - Batch CSV/JSON thật │  │ - Live Playground │
│  - Báo cáo ẩn danh │    │   (Supabase Realtime)  │   │ - 3-Agent Trace UI    │  │ - POST /api/v1/   │
└─────────┬──────────┘    └────────────────────────┘   │ - Entity/Mule Graph   │  │   shield/check    │
          │ POST /api/shield/analyze                   │ - 1-Click Approve Rule│  └─────────┬─────────┘
          ▼                                            └───────────┬───────────┘            │
┌──────────────────────────────────────────────────────────────────┼────────────────────────┘
│              LANE 1 — AI & SECURITY CORE (Khanh — src/lib/*)     │
│  [L1] Deterministic Fast-Filter (<200ms, $0):                    │
│       VietQR EMVCo | URL/APK/Homograph | Image EXIF+ELA |        │
│       VN Psychology Cues | PII Redactor | Active Policy AST      │
│  [L2] Threat Pattern Retrieval (Supabase Postgres FTS + pg_trgm) │
│  [L3] DeepSeek-V4.1-Flash Streaming (Vision + 3-Agent Ops Flow)  │
│  [L4] Human-in-the-Loop Policy Gatekeeper (AI chỉ tạo DRAFT)     │
└──────────────────────────────┬───────────────────────────────────┘
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│                 SUPABASE POSTGRES + REALTIME                     │
│  Tables: scam_alerts | guardian_requests | investigation_cases | │
│          policy_rules | scam_patterns_kb | api_keys_demo |       │
│          eval_runs | audit_logs                                  │
│  Realtime Channels: scam_alerts (Consumer->Ops)                  │
│                     policy_rules (Ops->Consumer & API v1)        │
│                     guardian_requests (Guardian<->Consumer)      │
└──────────────────────────────────────────────────────────────────┘
```

---

## 7. Shared Contracts & Database Schema (Frozen Boundary Between 3 Lanes)

Toàn bộ giao tiếp giữa **Khanh (Lane 1)**, **Dương (Lane 2)** và **Team Lead (Lane 3)** đi qua thư mục **`src/shared/`** (khóa ở đầu Phase 2, gồm `types.ts`, `schemas.ts`, `constants.ts`, `mocks.ts`):

### 7.1. Core TypeScript Interfaces (Tóm tắt chuẩn khóa)
- **`AnalyzeRequest`:** `{ channel: 'UNIVERSAL' | 'TRANSFER' | 'QR_SCAN' | 'CHAT_CHECK' | 'RECEIPT_CHECK', text?: string, url?: string, qrPayload?: string, amountVnd?: number, recipientName?: string, recipientAccount?: string, bankCode?: string, isOnSuspiciousCall?: boolean, clientSessionId?: string, imageBase64?: string, clientImageMeta?: { originalBytes: number, width: number, height: number, mimeType: string, softwareTag?: string, wasReencoded: boolean, imageSha256?: string }, presetId?: string }`
- **`ForensicsSignal`:** `{ id, layer: 'DETERMINISTIC' | 'THREAT_KB' | 'VISION_AI' | 'POLICY_ENGINE', category: 'VIETQR' | 'URL_APK' | 'IMAGE_FORENSICS' | 'PSYCHOLOGY' | 'MULE_GRAPH' | 'POLICY_MATCH', severity: 'SAFE' | 'CAUTION' | 'HIGH' | 'CRITICAL', title, evidence, scoreDelta, latencyMs, bboxZone?: { x: number, y: number, w: number, h: number } }`
- **`RiskVerdict`:** `{ verdictId, riskScore (0..100), riskLevel, typology, headline, plainAdviceVi, recommendedAction: 'PROCEED' | 'COOLING_OFF_15S' | 'REQUIRE_GUARDIAN_COSIGN' | 'BLOCK_RECOMMENDED', matchedPolicyIds, signals: ForensicsSignal[], coolingOffQuestions?: [string, string], piiRedactedPreview, decodedQr?: DecodedVietQR, telemetry: { fastFilterMs, totalMs, modelUsed, cacheHit?, estimatedCostVnd, fallbackUsed } }`
- **`PolicyRuleAST`:** `{ id, code, name, description, effect: 'WARN' | 'COOLING_OFF' | 'REQUIRE_GUARDIAN' | 'BLOCK', conditions: { typologies?, minAmountVnd?, domainPatterns?, accountHashes?, bankSuffixPatterns?, keywords?, imageHashes?, requireOnCall? }, status: 'DRAFT_BY_AI' | 'ACTIVE' | 'REVOKED', isProtected?: boolean, expiresAt?: string | null, createdByAgent, approvedByHuman?, estimatedImpact?: { caughtScams, falsePositives }, createdAt }` *(Logic khớp: `AND` giữa các trường có giá trị, `OR` trong từng mảng; mọi `*Patterns` chỉ dùng substring/glob không phân biệt hoa thường — cấm regex tự do để tránh ReDoS — [Engineering Call]).*
- **`OpsInvestigationResult`:** `{ caseId, alertId, campaignTitle, summaryVi, traces: AgentTraceStep[], graph: EntityGraphPayload, draftPolicy: PolicyRuleAST, telemetry }`

### 7.2. Supabase Schema (`8` Bảng — Migration `001_init.sql`) & Bảo mật Realtime `[Engineering Call]`
1. `scam_alerts` *(Realtime ON — chỉ chứa dữ liệu đã che PII)*: lưu `verdict_id` (unique chống trùng), `masked_account` (`***8821`), **`recipient_account_hash`** (HMAC-SHA256 dùng salt server `FINSHIELD_HMAC_SECRET` để gom cụm đồ thị Mule mà không lộ STK thật!), `domain_normalized`, `device_hash` (hash ẩn danh từ `clientSessionId`/dữ liệu lô), `account_age_days` (tín hiệu mule ngủ đông), `source` (`AUTO_SIGNAL` | `USER_REPORT` | `BATCH_IMPORT` | `SIMULATED_DRILL`), `user_reported` (`boolean`). *(Quyết định đã chốt: `/` tự động ghi `AUTO_SIGNAL` khi `risk >= 50` kèm thông báo minh bạch; bấm nút Báo cáo chỉ upsert `user_reported = true` theo `verdict_id` không tạo trùng; riêng `/api/v1/shield/check` chỉ ghi `audit_logs`.)*
2. `guardian_requests` *(**KHÔNG** mở `anon` `SELECT` RLS để chống lộ token người khác!)*: dùng **Server-Emitted Supabase Realtime Broadcast** trên kênh riêng `guardian:${token}` phát từ server sau khi ghi DB, kèm cơ chế **1 lần bấm bất biến (single-use)** + **TTL 30 phút**.
3. `investigation_cases` — hồ sơ điều tra 3-Agent, trace từng bước và đồ thị thực thể.
4. `policy_rules` *(Realtime ON — `anon` chỉ được `SELECT` luật `ACTIVE` chưa hết hạn)* — luật phòng vệ xác định (`DRAFT_BY_AI` -> `ACTIVE` khi chuyên viên duyệt; 4 luật nền có `is_protected = true, expires_at = NULL` không thể xóa; **mọi luật thử nghiệm mới được duyệt trên `/ops` có `expires_at = now() + 6 hours`** tự hết hạn sau 6 giờ và được Cron dọn sạch để nhiều Giám khảo chấm nối tiếp không bị ảnh hưởng lẫn nhau).
5. `scam_patterns_kb` *(GIN Full-Text + `pg_trgm` index)* — kho mẫu thủ đoạn lừa đảo Việt Nam (tổng hợp hợp pháp).
6. `api_keys_demo` — sandbox API key dùng thử và thống kê lượt gọi cho `/developers` & `/api/v1/shield/check`.
7. `eval_runs` — lưu kết quả benchmark định lượng của Lane 1 để hiển thị minh bạch trên `/ops` và đưa vào Slide.
8. `audit_logs` — nhật ký bất biến mọi hành động (`CONSUMER`, `GUARDIAN`, `AI_AGENT`, `HUMAN_ANALYST`, `API_CLIENT`).

---

## 8. Unified Visual Aesthetic Direction (Thẩm mỹ Visual Nổi bật)

Để đáp ứng yêu cầu **"ấn tượng về thẩm mỹ visual là đẹp nhất"**, toàn hệ thống áp dụng **Dual-Surface Cohesive Design Language** dùng chung 1 bộ nhận diện thương hiệu **FinShield AI** (Logo khiên kết hợp xung nhịp sóng bảo vệ, font chữ hiện đại hỗ trợ tiếng Việt hoàn hảo như **`Be Vietnam Pro`** / **`Plus Jakarta Sans`** cho giao diện và **`JetBrains Mono`** cho mã giao dịch, VietQR, Policy AST, JSON API):
1. **Bề mặt Người dùng & Gia đình (`/` & `/guardian/[token]` — *Trustworthy Warm Light*):**
   - Nền trắng ngà/xám lạnh cực sạch (`#F8FAFC`), card nổi viền mảnh tinh tế, màu chủ đạo **Emerald Shield (`#059669`)** cho trạng thái An toàn, **MoMo-inspired Magenta/Rose Accent (`#D82D8B` / `#E11D48`)** cho hành động trọng tâm & cảnh báo nguy kịch, **Amber (`#D97706`)** cho Thận trọng.
   - Không nhồi nhét bảng biểu phức tạp; phân cấp thị giác rõ trong 3 giây (Điểm Khiên -> 3 Lý do bằng chứng -> Hành động bảo vệ 1 chạm).
2. **Bề mặt Vận hành & Lập trình viên (`/ops` & `/developers` — *Precision Obsidian Command*):**
   - Nền tối sâu (`#090D16` / `#0F172A`), viền kính sắc nét (`1px solid rgba(148,163,184,0.16)`), đồ thị Mule phát sáng theo mức rủi ro, dòng **3-Agent Trace** chảy trực tiếp kiểu telemetry chuyên nghiệp, thanh duyệt **Human-in-the-Loop** nổi bật rõ ràng để nhấn mạnh quyền kiểm soát của con người.
3. **Thanh điều hướng hợp nhất (Unified Top Bar):** Mảnh, tinh tế, chuyển mượt giữa `Kiểm tra An toàn (/)`, `Cổng Vận hành (/ops)`, và `API Mở (/developers)` kèm huy hiệu trạng thái trực tiếp (*"Realtime Shield Active · X Luật đang bảo vệ"*).

---

## 9. Exclusive File Ownership (Zero-Collision Map cho 3 Thành viên)

| Phạm vi | Chủ sở hữu | Đường dẫn độc quyền |
| :--- | :--- | :--- |
| **Shared Foundation** *(Khóa ngày `26/11`)* | Cả đội chốt, Team Lead merge | `src/shared/*`, `supabase/migrations/*`, `src/app/layout.tsx`, `src/components/shared/Navbar.tsx`, `vercel.json`, `package.json` |
| **Lane 1 — AI & Security Core** | **Khanh** | `src/lib/ai/*`, `src/lib/detectors/*`, `src/lib/policy/*`, `src/lib/graph/*`, `src/app/api/v1/*`, `data/*`, `tests/evals/*` |
| **Lane 2 — Consumer & Family Shield** | **Dương** | `src/app/(consumer)/*`, `src/components/consumer/*`, `src/components/shield/*`, `src/app/api/shield/*`, `deliverables/product-guide/*` |
| **Lane 3 — Ops Workspace, Dev Portal & Deliverables** | **Team Lead (`yudhna25`)** | `src/app/(ops)/*`, `src/app/(developers)/*`, `src/components/ops/*`, `src/components/developers/*`, `src/app/api/ops/*`, `src/app/api/health/*`, `src/lib/db/*`, `deliverables/pitch-deck/*`, `deliverables/demo-video/*`, `scripts/*` |

---

## 10. What's Left to the Builder (Phần để kỹ sư từng Lane tự tối ưu khi triển khai)

- Chi tiết thuật toán tính điểm cộng gộp nội bộ trong từng detector của Lane 1 (miễn đạt chỉ tiêu Recall `>= 90%`, FPR `<= 5%`, p95 `< 250ms` ở Layer 1).
- Thư viện vẽ đồ thị thực thể cụ thể trên `/ops` (`@xyflow/react` hoặc SVG/D3 tương tác nhẹ — ưu tiên gói nhỏ, render mượt, ít lỗi hydration trên Next.js App Router).
- Micro-animations cụ thể (CSS transitions / Framer Motion nhẹ) miễn không làm nặng bundle hay chậm trên mobile.
- Định dạng lưu trữ nội bộ của rate-limiter trên Vercel (in-memory sliding window theo instance kết hợp kiểm đếm nhẹ trong Supabase cho `api_keys_demo`).
