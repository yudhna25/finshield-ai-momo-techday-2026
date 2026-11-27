# HANDOFF 20261127-0948 — Giao việc song song Phase 4b (Claude × Codex × Antigravity)

- **Handoff ID:** `20261127-0948_orchestrator_parallel-p1-dispatch`
- **Timestamp (GMT+7):** `2026-11-27 09:48`
- **From:** `Claude (Opus 5.5)` — Role: `Orchestrator`
- **To:**
  - `Codex (GPT Sol 6.2)` — Role: `Lead Engineer`.
  - `Antigravity (Gemini 4 Neon)` — Role: `Lead Developer` (kiêm `Acting Lead Engineer` nếu Codex vẫn hết usage).
- **Human owner cả 3 Lane (tạm thời):** `Team Lead / yudhna25`, giữ đến khi hết token tuần hoặc có thông báo mới.
- **Base commit:** `main @ 960fd5e` (local, **chưa push**; xem §5).
- **Quyết định nền:** `ADR-007` (eval dev/holdout · Vision fallback text-only · Cooling-Off bật khi bấm "Tiếp tục chuyển").

---

## 1. Nguyên tắc chạy song song (bắt buộc)

1. **Mỗi agent một worktree + một nhánh.** Không checkout nhánh khác trong thư mục gốc, vì Claude đang dùng nó cho nhánh `feat/p4-orchestrator-infra-hardening`.
   ```powershell
   git worktree add .worktrees/<agent> -b <branch> main
   cd .worktrees/<agent>
   npm ci
   ```
   `.worktrees/` đã có trong `.gitignore`.
2. **Chỉ sửa file trong phạm vi của mình (§2).** Cần sửa file ngoài phạm vi thì ghi vào handoff của mình để Orchestrator điều phối, **không tự sửa**.
3. **Vẫn FROZEN:** `src/shared/*`, `supabase/migrations/001_init.sql`, `src/components/shared/*`, `src/app/{layout.tsx,globals.css}`. Muốn sửa phải có ADR mới. Không task nào dưới đây cần đụng tới các file này.
4. **Định nghĩa xong (DoD) chung:**
   - `npm test`, `npm run typecheck`, `npm run build` đều PASS trong worktree.
   - Commit đúng format `[<agent>/<role>] <type>: <summary>`.
   - Viết Handoff + Report theo `AGENTS.md` §4 và cập nhật `.ai/lanes/lane-*.md` tương ứng.
   - **Không merge vào `main`.** Orchestrator review chéo rồi merge `--no-ff`.
5. **Review chéo:** Codex review nhánh của Claude, Antigravity review nhánh của Codex, Claude review nhánh của Antigravity.

## 2. Phân công & phạm vi file

### 2.1. Claude (Orchestrator) — nhánh `feat/p4-orchestrator-infra-hardening` (thư mục gốc)

| Task | Nội dung | Phạm vi file |
| :--- | :--- | :--- |
| `T-014A` | `/api/health` trả 503 khi production chạy in-memory; `vercel.json` region `sin1` | `src/lib/db/health-service.ts`, `vercel.json` |
| `T-015A` | Fallback text-only + cờ `DEEPSEEK_VISION_ENABLED`; smoke test 2 bước (text JSON → Vision) | `src/lib/ai/deepseek-client.ts`, `tests/evals/smoke-deepseek.ts`, `tests/core/deepseek-client.test.ts` |
| `T-025` | Threat KB trên Supabase xếp hạng giống in-memory | `src/lib/db/patterns-repo.ts` |
| `T-027` | Cache repo + bus `ops-events` trên `globalThis` | `src/lib/db/index.ts`, `src/lib/db/ops-events.ts` |
| `T-029` | Đóng SSE `/ops` khi tab ẩn | `src/app/(ops)/ops/workspace-realtime.ts` |
| Hạ tầng | Script tạo `.env.local`, SQL kiểm tra sau migration | `scripts/*`, `supabase/verify/*` |
| `T-020`/`T-031` | README "How to Run", chốt ADR-003/004, khai báo font/ảnh mẫu | `README.md`, `.ai/DECISIONS.md` |
| Test | — | `tests/workspace/*` (file mới), `tests/workspace/health-cron.test.ts`, `tests/workspace/ops-realtime-recovery.test.ts` |

### 2.2. Codex (Lead Engineer) — nhánh `feat/p4-codex-ai-eval`, worktree `.worktrees/codex`

| Task | Nội dung | Phạm vi file |
| :--- | :--- | :--- |
| `T-024` (P1-1) | (a) Mở cổng `needsModel` cho `CHAT_CHECK`/`RECEIPT_CHECK` có nội dung ≥ 20 ký tự hoặc `amountVnd` ≥ 500.000. (b) Bổ sung lexicon L1: OTP/mật khẩu, đặt cọc, nộp thuế/phí để rút lãi, viện phí/cấp cứu, tài khoản thuê/cho mượn, hoàn tiền; tổng quát hoá cụm riêng của preset. (c) Viết lại `data/eval-cases.json`: tin nhắn **ngôi thứ nhất** thật, thêm trường `split: "dev" \| "holdout"` (khoảng 60/40, phân tầng theo typology), ≥ 40 ca SAFE, ≥ 4 ca injection **không có APK**. (d) `run-eval.ts` nhận `--split=dev\|holdout\|all`, in kết quả theo từng split. **Không chỉnh lexicon dựa trên holdout** (`ADR-007` §1). | `src/lib/ai/consumer-agent.ts`, `src/lib/detectors/psychology-cues.ts`, `data/eval-cases.json`, `tests/evals/run-eval.ts`, `tests/core/{consumer-agent,detectors-layer1}.test.ts` |
| `T-028` (P1-6) | Rate-limit theo IP cho `POST /api/shield/analyze` (~10/phút) và `POST /api/ops/investigate` (~6/phút), dùng chung module với limiter API v1 (tách `reserve()` ra); 429 kèm `Retry-After` và thông báo tiếng Việt | `src/lib/security/rate-limit.ts` (mới), `src/app/api/shield/analyze/route.ts`, `src/app/api/ops/investigate/route.ts`, `src/app/api/v1/shield/check/handler.ts`, `tests/core/api-v1-check.test.ts`, test mới `tests/core/rate-limit.test.ts` |
| `T-030` *(backend)* | Thêm `reasonVi` (string ≤ 160, tuỳ chọn) vào `assessmentSchema`. Khi LLM trả lời hợp lệ **và** `assessment.riskScore ≥ 25`, đẩy signal với contract bên dưới. Sửa `ms` của stage thành thời lượng thực của từng tầng (hiện stage `LAYER1` luôn `0 ms`) | `src/lib/ai/consumer-agent.ts` |

Contract của signal AI (`T-030`):
```ts
{ id: 'ai-reason', layer: 'VISION_AI',
  category: req.imageBase64 ? 'IMAGE_FORENSICS' : 'PSYCHOLOGY',
  severity: assessment.riskScore >= 80 ? 'CRITICAL' : assessment.riskScore >= 55 ? 'HIGH' : 'CAUTION',
  title: 'AI giải thích', evidence: redactPii({ text: reasonVi }, secret).piiRedactedPreview, scoreDelta: 0 }
```

**Đầu ra eval bắt buộc:**
```powershell
npm run eval -- --mode=deterministic --split=dev
npm run eval -- --mode=deterministic --split=holdout
```
Mục tiêu: HIGH-cohort đạt ≥ 70% ở `--mode=live` (holdout); deterministic không được tụt CRITICAL recall hay FPR. Chạy live sau khi Team Lead có Supabase + DeepSeek key.

### 2.3. Antigravity (Lead Developer) — nhánh `feat/p4-antigravity-consumer-ux`, worktree `.worktrees/antigravity`

| Task | Nội dung | Phạm vi file |
| :--- | :--- | :--- |
| `T-026` (P1-3) | Sinh lại `sample-bill-tampered.jpg` để `analyzeImageForensics` trả `img-ela-anomaly` (ELA ≥ 65) + `bboxZone` phủ vùng số tiền. Hiện ELA = 2/100 do `generate-samples.ts:113` encode lại toàn ảnh ở Q98. Hướng sửa: nền encode nhiều lần ở Q thấp; vùng số tiền dán từ nguồn chưa nén; lưu lần cuối ở Q khác, không phủ Q98 toàn ảnh. Giữ EXIF `Adobe Photoshop 2026 (Synthetic Sample)`, kích thước ≤ 1,5 MB / ≤ 1600px. Thêm test trong `tests/consumer/samples-validity.test.ts`. **Kiểm tra trên trình duyệt** rằng X-Ray hiện ô khoanh | `tests/consumer/generate-samples.ts`, `public/samples/*`, `tests/consumer/samples-validity.test.ts` |
| `T-032` (ADR-007 §3 + P2) | (a) Cooling-Off **chỉ bật khi bấm "Tiếp tục chuyển"** trên verdict ≥ CAUTION, không tự bật khi verdict về. (b) `RECEIPT_CHECK`: hành động chính là "Không hoàn tiền — mở app ngân hàng kiểm tra biến động số dư"; ẩn "Nhờ người thân duyệt" và câu hỏi dành cho người chuyển tiền. (c) Điền sẵn tên mẫu trong drawer Guardian khi chạy preset. (d) Sửa thanh cuộn ngang ở bề rộng ~800px | `src/components/{consumer,shield}/*`, `src/app/(consumer)/*`, `tests/consumer/*` |
| `T-030` *(UI)* | Hiển thị signal `layer === 'VISION_AI'` thành khối "AI giải thích" nổi bật trên `VerdictHeroCard`. Verdict có signal `policy-override` và `modelUsed === 'deterministic'`: hiện nhãn "Chặn ngay bằng luật phòng vệ — 0đ, không cần gọi AI" thay vì "1 tầng · 0 ms" | `src/components/shield/{VerdictHeroCard,AnalysisStreamCard}.tsx` |

**DoD bổ sung:**
- Đi lại 4 preset trên `npm run dev` (sau khi Claude merge `T-027`) hoặc trên `next start`.
- Chụp ảnh màn hình X-Ray có ô khoanh và đính kèm vào report.

## 3. Prompt mẫu để Team Lead dán vào từng agent

**Codex:**
> Bạn là Codex (GPT Sol 6.2), vai trò Lead Engineer của dự án FinShield AI. Thực hiện Session Boot Protocol trong `AGENTS.md`, cập nhật `.ai/ROSTER.md` để nhận lại vai trò Lead Engineer từ Antigravity, rồi làm đúng mục §2.2 của `.ai/handoffs/20261127-0948_orchestrator_parallel-p1-dispatch.md` trong worktree `.worktrees/codex`, nhánh `feat/p4-codex-ai-eval`. Không sửa file ngoài phạm vi. Kết thúc bằng Handoff + Report; không merge vào main.

**Antigravity:**
> Bạn là Antigravity (Gemini 4 Neon), vai trò Lead Developer của dự án FinShield AI. Thực hiện Session Boot Protocol trong `AGENTS.md`, rồi làm đúng mục §2.3 của `.ai/handoffs/20261127-0948_orchestrator_parallel-p1-dispatch.md` trong worktree `.worktrees/antigravity`, nhánh `feat/p4-antigravity-consumer-ux`. Nếu Codex vẫn hết usage, sau khi xong §2.3 hãy nhận tiếp §2.2 với vai trò Acting Lead Engineer. Không sửa file ngoài phạm vi. Kết thúc bằng Handoff + Report; không merge vào main.

## 4. Thứ tự merge dự kiến (Orchestrator thực hiện)

1. `feat/p4-orchestrator-infra-hardening`: không phụ thuộc nhánh nào, merge trước.
2. `feat/p4-codex-ai-eval`: sau khi Antigravity review.
3. `feat/p4-antigravity-consumer-ux`: sau khi Claude review. UI của `T-030` cần contract `ai-reason` ở §2.2; nếu nhánh Codex chưa merge, UI vẫn phải chạy khi không có signal này.

Sau mỗi lần merge: chạy lại `npm test`, `typecheck`, `build`, `eval --split=holdout`.

## 5. Blockers & Lưu ý

- **`main` chưa push** (Team Lead đã chọn). Agent chạy **cùng máy** tạo worktree từ `main` local là được. Agent chạy **trên cloud** cần Team Lead push `main` (`960fd5e`) trước.
- **Hạ tầng thật** (Supabase Free + Vercel Hobby + DeepSeek key) do Team Lead tạo theo handoff `20261127-0931` §4.1. Live eval (`T-015`) và smoke DeepSeek (`T-015A`) chỉ chạy được sau bước này.

## 6. Bổ sung sau kiểm tra live (`27/11 ~10:45`, Supabase + DeepSeek thật trên máy Team Lead)

- **Codex — thêm vào `T-030` (P1):** `POLICY_DRAFTER_AGENT` luôn rơi `FALLBACK` khi chạy live (Forensics & Mule `DONE`, tổng 13,3 s), dù LLM trả JSON đúng dạng (`{"effect":"BLOCK","conditions":{...},"reason":...}`). Lý do fallback bị nuốt im lặng.
  - **Hướng sửa:**
    - (a) `console.warn` lý do fallback (chỉ message, không dữ liệu).
    - (b) Lọc bỏ các khoá/giá trị ngoài `choices` thay vì loại cả bản đề xuất; chỉ fallback khi không còn điều kiện hợp lệ.
    - (c) Thêm ví dụ JSON đầu ra vào prompt.
  - **Phạm vi mở rộng:** `src/lib/ai/ops-agents.ts`, `tests/core/ops-agents.test.ts`.
- **Codex — xác nhận lại trong `T-030`:** thời gian từng tầng trên UI đang là mốc cộng dồn (ví dụ "Đối chiếu luật sau phân tích 3.7s" thực ra là thời gian gọi LLM). Cần phát thời lượng thực của từng tầng.
- **Antigravity — thêm vào `T-032` (P2):** dòng "Chi phí AI ~23,666đ" dễ đọc nhầm thành 23 nghìn đồng (thực tế khoảng 23,7 VND). Làm tròn hiển thị theo đồng nguyên (`~24đ`) hoặc `< 1đ`. Phạm vi: `src/components/shield/VerdictHeroCard.tsx`.
- **Thông tin hữu ích:** `deepseek-flash` **đọc được ảnh** (smoke Vision OK). Preset bill giả lên **CRITICAL 97** nhờ Vision dù ELA vẫn 2/100, nên `T-026` vẫn cần để overlay có ô khoanh.
- **Cập nhật `11:35` (production):**
  - Trên production, Policy Drafter chạy `DONE` cả 2 lần (LLM chọn `typologies + accountHashes`, effect `BLOCK`). Lỗi `FALLBACK` lúc trước nhiều khả năng do độ trễ của local dev, chỉ thỉnh thoảng xảy ra. Vẫn giữ việc (a) log lý do fallback; (b), (c) làm nếu còn thời gian.
  - **Lưu ý cho demo/test:** điều kiện luật ghép theo **AND**. Luật `typologies + accountHashes` chỉ khớp request có **cả** đúng loại lừa đảo **và** đúng tài khoản. Request mẫu shipper ở `/developers` thoả cả hai.
- **Live URL:** https://finshield-ai-phi.vercel.app (Antigravity dùng để kiểm tra UI trên production).

## 7. Kiểm tra UI trên production (`27/11 ~11:45`, Claude)

**Đạt:**
- Trang chủ desktop 1366px và mobile 375px không tràn ngang.
- Preset bill → CRITICAL 96 (Vision).
- Preset shipper → CRITICAL 100; modal Phanh 15 giây cân giữa ở 1366px.
- Drawer Người thân → mã đối chiếu 4 số + QR + link.
- Trang `/guardian/[token]` trên mobile → bấm "DỪNG" + lời nhắn nhanh → màn hình người gửi nhận **ngay** "Anh Minh Demo khuyên bạn DỪNG GIAO DỊCH NGAY!" qua Realtime riêng.
- `/developers` → API v1 thật 200 trong 129 ms, CRITICAL, khớp `base-pol-apk`.
- `/ops` hiện màn hình đăng nhập passcode. Phần sau đăng nhập đã kiểm bằng API e2e; UI sau đăng nhập chưa xem vì Claude không nhập passcode trên production.

**Việc mới cho Antigravity (thêm vào `T-032`):**
- **P1-UI — Navbar tràn ngang 134 px ở bề rộng 640–901 px** (iPad dọc 768 px): `scrollWidth` 902 > `innerWidth` 768. Cụm phải (`order-2 … sm:order-3`: badge luật, "Trải nghiệm 3p", nút giao diện) không xuống dòng hay co lại, nên modal và nội dung bị lệch khi trang cuộn ngang.
  - Orchestrator **cho phép sửa `src/components/shared/Navbar.tsx`** chỉ cho lỗi này (`ADR-006` §1 mở khoá có kiểm soát).
  - DoD: `scrollWidth === innerWidth` tại 640, 768, 900, 1024, 1366 px; thêm assertion vào `tests/shared/navbar-theme.test.ts` nếu khả thi.
- **P2 copy:** nhãn ô passcode `/ops` đang hiện tên biến kỹ thuật "(OPS_DEMO_PASSCODE)". Đổi thành "Mã truy cập trong Hướng dẫn sử dụng".

## 8. Kiểm tra `/ops` trên production (`27/11 ~11:55`, Team Lead tự đăng nhập, Claude thao tác)

**Đạt:**
- Dashboard (phiên BGK Analyst Verified, 15 cảnh báo, Realtime "Live Supabase").
- Chạy 3-Agent từ UI (stream trace trực tiếp, khoảng 16,9 s).
- Đồ thị Mule 2-hop hiển thị cụm tài khoản `••••8821`.
- Cổng HITL: duyệt → "ĐÃ PHÁT TRỰC TUYẾN TỚI / & API V1", header tăng lên 5 luật qua Realtime.
- Thu hồi trong ngăn "Kho Chính sách" → REVOKED.

**🔴 Nguyên nhân gốc của các lần fallback (giao Claude sửa ngay, `T-034`, P1-cao):**
- `deepseek-flash` là **mô hình suy luận**: mỗi lần gọi tốn 394–724 `reasoning_tokens`, và số này **tính vào `max_tokens`**.
- `deepseek-client.ts` ép cứng `max_tokens ≤ 900`, nên khi suy luận dài thì JSON bị cắt ("Unterminated string in JSON", 2/3 lần thử) → Forensics/Policy Drafter rơi `DỰ PHÒNG`. Lỗi này ảnh hưởng **cả Consumer**.
- **Sửa:**
  - Nâng trần token (khoảng 2.000–2.500).
  - Bắt `finish_reason === 'length'` thành lỗi rõ ràng kèm log.
  - Kiểm tra DeepSeek có tham số tắt/giảm thinking cho `deepseek-flash` không.
  - Cân nhắc thời gian chờ (timeout) cho mỗi bước.

**Việc mới cho Codex (thêm vào `T-030`):**
- **Che nhầm số tiền:** tóm tắt Mule Agent hiện "tổng giá trị \*\*\*0000 VND", vì `redactPii` trong `prose` coi số ≥ 8 chữ số là STK. Gửi số tiền cho LLM ở dạng đã định dạng (`66.200.000`) và/hoặc bỏ qua dãy số đứng trước "VND/đồng/đ".
- **"Dự kiến chặn thêm +0 ca":** mô phỏng tác động chỉ chạy trên bộ eval, nên luật theo tài khoản luôn ra 0. Cộng thêm số cảnh báo lịch sử khớp luật (cụm Mule) để chuyên viên thấy giá trị.

**Việc mới cho Antigravity (thêm vào `T-032`):**
- Thông báo fallback "*tự động kích hoạt khi DeepSeek API **chưa cấu hình** hoặc gián đoạn*" gây hiểu sai khi chỉ 1–2 agent fallback. Ghi rõ "Agent X dùng phân tích dự phòng do phản hồi AI không hợp lệ/quá thời gian".
- Chi phí case hiển thị "8.9846đ" → làm tròn.

**Dữ liệu demo:**
- Ngăn "Kho Chính sách" hiện 4 luật thử REVOKED và hàng đợi có khoảng 8 cảnh báo thử từ các lượt kiểm tra.
- 4 ô chỉ số Eval trên `/ops` đang "—" do chưa có `eval_runs` trên Supabase; sẽ có sau `T-015` (chạy với `--env-file=.env.local` để ghi vào Supabase).
- **Trước khi nộp (`T-021`)** cần dọn dữ liệu thử để BGK thấy hàng đợi sạch.

