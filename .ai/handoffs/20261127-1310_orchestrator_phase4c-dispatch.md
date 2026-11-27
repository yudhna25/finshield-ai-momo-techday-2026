# HANDOFF 20261127-1310 — Dispatch Phase 4c (ADR-008 Tier A)

- **From:** Claude (Opus 5.5), Orchestrator.
- **To:** Codex (Lead Engineer), Antigravity (Lead Developer).
- **Base:** `main` @ commit chứa file này.
- **Nguồn:** [R03](../../docs/research/R03_benchmark_antiscam_and_ui_upgrade.md) §6, `ADR-008`.
- **Hạn:** xong và bàn giao trong ngày `27–28/11`. Feature Freeze `01/12 23:59`.

## Quy tắc chung (giống Phase 4b)

- Mỗi agent làm trong worktree/nhánh riêng; **không push, không merge**.
- Chỉ sửa file trong phạm vi của mình.
- `npm test` / `typecheck` / `build` phải PASS.
- Viết Handoff + Report + cập nhật lane board.
- `src/shared/*`, `supabase/migrations/*` **FROZEN**.

## Contract giữa Codex (backend) và Antigravity (UI)

**A1 — Trí tuệ cộng đồng.**
Khi `recipientAccountHash` của verdict khớp với ≥ 1 cảnh báo khác trong `alerts.listAlerts(500)` (loại trừ chính verdict), `analyzeShieldInput` đẩy signal:
```ts
{ id: 'community-cluster', layer: 'THREAT_KB', category: 'MULE_GRAPH',
  severity: n >= 3 ? 'HIGH' : 'CAUTION',
  title: 'Cộng đồng đã cảnh báo tài khoản này',
  evidence: `Tài khoản nhận nằm trong cụm ${n} cảnh báo ẩn danh (định danh HMAC, không lộ số tài khoản).`,
  scoreDelta: n >= 3 ? 25 : 10 }
```
Không làm lộ STK, chỉ đếm. Lỗi đọc alerts không được làm hỏng verdict.

**A3 — Stop Rate.**
- `POST /api/shield/decision` nhận `{ verdictId, decision: 'STOPPED' | 'PROCEEDED' | 'GUARDIAN_REQUESTED' }`.
  - Validate bằng zod, rate-limit theo IP.
  - Ghi `audit.append({ actor: 'CONSUMER', action: 'CONSUMER_DECISION', targetId: verdictId, metadata: { decision } })`.
  - Trả `204`.
- `GET /api/ops/stop-rate` (yêu cầu Ops session) trả `{ decisions, stopped, proceeded, guardian, stopRate }`, tính từ `audit.listRecent(2000)`. `stopRate = (stopped + guardian) / decisions`, `null` khi `decisions = 0`.

## Phân công & phạm vi file

| Agent | Việc | File được sửa |
| :--- | :--- | :--- |
| **Codex** (`feat/p4c-codex`) | A1 backend + A3 backend; test; chạy lại `eval --mode=deterministic --split=holdout`, không để tụt chỉ số | `src/lib/ai/consumer-agent.ts`, `src/lib/db/*` (file mới được phép), `src/app/api/shield/decision/route.ts` (mới), `src/app/api/ops/stop-rate/route.ts` (mới), `tests/core/*`, `tests/workspace/*` (file mới), `.ai/lanes/lane-1-core.md` |
| **Antigravity** (`feat/p4c-antigravity`) | **A2** Scam Kill-Chain 4 pha (Mồi nhử → Cô lập → Hối thúc → Chiếm quyền, ánh xạ từ signal `psych-*`) trên verdict + đưa câu hỏi "Bạn đang nghe điện thoại/chia sẻ màn hình?" lên đầu form. **A5** heatmap ELA phía client (canvas encode lại JPEG ~Q90, lưới sai khác, đường quét), không đổi server. **A6** chế độ "Dễ đọc" (toggle trên Navbar, lưu `localStorage`, lớp `.fs-easy-read`). **A1 UI:** khối nổi bật cho signal `community-cluster`. **A3 UI:** consumer gọi `POST /api/shield/decision` khi bấm Dừng / Tiếp tục / Nhờ người thân (bỏ qua lỗi êm); thẻ KPI "Tỉ lệ dừng lại" trên `/ops` đọc `GET /api/ops/stop-rate` (hiện "—" khi `null`) | `src/components/{consumer,shield,ops}/*`, `src/app/(consumer)/*`, `src/app/(ops)/ops/page.tsx`, `src/components/shared/{ThemeProvider,Navbar}.tsx`, `src/app/globals.css` (**chỉ thêm** lớp `.fs-easy-read`), `tests/consumer/*`, `tests/shared/*`, `.ai/lanes/lane-2-consumer.md` |
| **Claude** (`main`) | **A4** `/trust` (Trust Center + AI Model Card), `/status`, `public/.well-known/security.txt`, link từ `/developers` | `src/app/(developers)/{trust,status}/*`, `src/app/(developers)/developers/page.tsx`, `public/.well-known/*` |

Thứ tự merge: Codex → Antigravity (UI A1/A3 phải chạy cả khi backend chưa có). Claude review chéo cả hai.
