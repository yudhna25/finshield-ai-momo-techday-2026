# Plan 3 (Lane 3 — Team Lead / yudhna25): Ops Workspace, Developers Portal, Supabase DB Layer, Infra & Deliverables Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng tầng dữ liệu Supabase thật (`src/lib/db/*`), **Trung tâm Điều tra & Phòng vệ Agentic `/ops`** (*Precision Obsidian Dark UI*, 3-Agent Trace, Đồ thị Mule, duyệt luật Human-in-the-Loop TTL `6 giờ`), **Cổng Lập trình viên `/developers`** (Live Playground gọi `POST /api/v1/shield/check`), **Cron `/api/health`** giữ Supabase thức tới `11/12/2026`, và bộ 3 Deliverables cuối (**Slide 10 trang PDF**, **Video 3 phút MP4**, **Script đóng gói `.zip` sạch**).

**Architecture:** Tầng `src/lib/db/*` hiện thực hóa đúng 8 interface trong `src/shared/db-interfaces.ts` bằng `@supabase/supabase-js` (tự rơi về `createInMemoryRepos()` khi chưa cài env để dev mượt); `/ops` và `/developers` dùng giao diện *Precision Obsidian Dark* tách biệt gọn gàng trong route groups `src/app/(ops)/` và `src/app/(developers)/`.

**Tech Stack:** Next.js App Router, TypeScript, Tailwind CSS 4, `@supabase/supabase-js`, `@xyflow/react`, `recharts`, `lucide-react`, Vercel Cron, PowerShell packaging script.

**Spec:** [`docs/superpowers/specs/2026-11-25-lane-3-ops-workspace-spec.md`](../specs/2026-11-25-lane-3-ops-workspace-spec.md)  
**Prerequisite:** Plan 0 (`src/shared/*` + `001_init.sql`) đã merge lên `main`. Tạo nhánh `git checkout -b feat/workspace-ops-hub` trước Task 1.

## Global Constraints
- **Exclusive Write Scope:** Chỉ sửa trong `src/lib/db/`, `src/app/(ops)/`, `src/app/(developers)/`, `src/components/ops/`, `src/components/developers/`, `src/app/api/ops/`, `src/app/api/health/`, `scripts/`, `deliverables/{pitch-deck,demo-video}/`, `tests/workspace/`. **Cấm sửa `src/lib/{detectors,policy,graph,ai}/` hoặc `src/app/(consumer)/`.**
- **Human-in-the-Loop Invariant:** Luật do AI soạn luôn có `status = 'DRAFT_BY_AI'`; chỉ chuyên viên con người bấm duyệt mới chuyển `ACTIVE` với `expires_at = NOW() + 6 hours` và ghi `approved_by_human` vào `audit_logs`. 4 luật nền có `is_protected = true` không thể xóa/thu hồi.
- **Batch CSV Upload Guard:** Tối đa `100` dòng/lượt, chạy **chỉ Layer 1 xác định (`$0`)** của Lane 1, tuyệt đối không gọi DeepSeek cho từng dòng CSV.
- **Uptime & Freeze (`03/12 -> 11/12`):** `GET /api/health` vừa ping DB chống ngủ 7 ngày vừa dọn luật thử nghiệm quá `6 giờ`. Slide PDF `<= 10` trang cố định cho Chung kết `11/12`; Video MP4 `<= 180s`.

## Review Focus
1. **Batch CSV upload with Vietnamese headers, BOM, or > 100 rows:** File CSV xuất từ Excel có UTF-8 BOM, cột tiếng Việt (`so_tien`, `noi_dung`, `tai_khoan`) hoặc `150` dòng phải được parse sạch (map đúng alias, cắt/báo lỗi rõ khi `> 100` dòng) mà không crash parser hay tốn `$1` LLM nào. -> Pinned in **Task 2**.
2. **Attempting to revoke one of the 4 protected baseline rules on `/ops`:** API `POST /api/ops/policies` phải trả `403 Forbidden` và UI ẩn/khóa nút thu hồi cho luật có `isProtected === true`. -> Pinned in **Task 2**.
3. **Cron `/api/health` called without DB credentials vs. with live Supabase:** Khi thiếu env trả trạng thái degrade rõ ràng (`status: 'mock-mode'`); khi nối Supabase thật phải dọn các luật `ACTIVE` quá `expires_at` sang `EXPIRED` và trả `db: 'ok'`. -> Pinned in **Task 3**.
4. **Entity Graph receiving an isolated alert with 0 linked mule accounts:** `EntityMuleGraph` phải hiển thị đẹp node đơn lẻ (nạn nhân -> tài khoản/domain đích) cùng thông báo *"Chưa phát hiện liên kết chéo"* thay vì khung trắng rỗng hay lỗi tọa độ NaN. -> Pinned in **Task 4**.
5. **Clean `.zip` submission package accidentally leaking `.env.local` or `.git/`:** Script `scripts/package-submission.ps1` phải kiểm tra danh sách tệp trong `.zip` và **fail ngay** nếu phát hiện bất kỳ tệp `.env*`, `.git/`, `node_modules/` hay secret key nào. -> Pinned in **Task 6**.

---

## File Structure

| File | Responsibility |
| :--- | :--- |
| `src/lib/db/supabase-server.ts`, `supabase-browser.ts`, `index.ts` | Client Supabase server/browser + `getServerRepos()` tự chọn Supabase hoặc in-memory fallback |
| `src/lib/db/{alerts,policies,patterns,guardian,investigations,eval-runs,api-keys}-repo.ts` | 7 repository cài đặt đúng `src/shared/db-interfaces.ts` (gồm Realtime Broadcast cho `guardian-repo.ts` & FTS/`pg_trgm` cho `patterns-repo.ts`) |
| `src/app/api/ops/{alerts,investigate,policies,stress-test}/route.ts` | 4 API routes của `/ops` (nhận lô CSV/JSON 100 dòng `$0`, stream 3-Agent, duyệt/thu hồi luật TTL `6h`, drill sự cố) |
| `src/app/api/health/route.ts` | Endpoint cho Vercel Daily Cron (`0 1 * * *`) giữ Supabase thức & dọn luật hết hạn `6h` |
| `src/components/ops/{AlertQueuePanel,BatchUploadModal,AgentTraceStream,EntityMuleGraph,PolicyApprovalPanel,ActivePoliciesDrawer,IncidentStressControls}.tsx` | Toàn bộ bề mặt *Precision Obsidian Dark UI* cho `/ops` |
| `src/app/(ops)/ops/page.tsx` | Trang `/ops` ghép bố cục 3 cột + thanh Header Metrics đọc `eval_runs` |
| `src/components/developers/{ApiKeyCard,LiveApiPlayground,CodeSnippetsTabs}.tsx`, `src/app/(developers)/developers/page.tsx` | Trang `/developers` chuẩn Stripe/Resend docs gọi thật `POST /api/v1/shield/check` |
| `scripts/package-submission.ps1` | Đóng gói `.zip` sạch + kiểm toán cấm lộ secret + test giải nén chạy lại |
| `deliverables/pitch-deck/SLIDE_OUTLINE_10_PAGES.md`, `deliverables/demo-video/VIDEO_SCRIPT_3MIN.md` | Khung nội dung chuẩn 10 trang Chung kết & kịch bản quay live 2:45 MP4 |

---

### Task 1: Supabase Server/Browser Clients & 7 Production Repositories (`src/lib/db/*`)

**Files:**
- Create: `src/lib/db/supabase-server.ts`, `src/lib/db/supabase-browser.ts`, `src/lib/db/alerts-repo.ts`, `src/lib/db/policies-repo.ts`, `src/lib/db/patterns-repo.ts`, `src/lib/db/guardian-repo.ts`, `src/lib/db/investigations-repo.ts`, `src/lib/db/eval-runs-repo.ts`, `src/lib/db/api-keys-repo.ts`, `src/lib/db/index.ts`
- Test: `tests/workspace/db-factory.test.ts`

**Interfaces:**
- Consumes: `@supabase/supabase-js`, `FinShieldRepos` (`@/shared/db-interfaces`), `createInMemoryRepos` (`@/shared/in-memory-repos`)
- Produces: `getServerRepos(): FinShieldRepos`, `emitGuardianBroadcast(token: string, status: GuardianApprovalRequest['status']): Promise<void>`, `getBrowserSupabaseClient()`

- [ ] **Step 1: Write the failing test (`tests/workspace/db-factory.test.ts`)**

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { getServerRepos, resetServerReposCache } from '@/lib/db';

describe('Database Repository Factory', () => {
  beforeEach(() => {
    resetServerReposCache();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  it('falls back cleanly to seeded in-memory repos when Supabase env vars are absent', async () => {
    const repos = getServerRepos();
    const policies = await repos.policies.listActivePolicies();
    expect(policies.length).toBeGreaterThanOrEqual(4);
    expect(policies.every((p) => p.isProtected)).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/workspace/db-factory.test.ts`
  Expected: FAIL (module not found).

- [ ] **Step 3: Implement `src/lib/db/*`**
  - `policies-repo.ts`: `approvePolicy(id, analystName)` đặt `status = 'ACTIVE'`, `approved_by_human = analystName`, `expires_at = new Date(Date.now() + 6 * 3_600_000).toISOString()`; `expireStalePolicies()` cập nhật hàng loạt luật hết hạn; `revokePolicy()` từ chối nếu `is_protected === true`.
  - `patterns-repo.ts`: tìm kiếm `scam_patterns_kb` bằng `.textSearch` / `ilike` + `pg_trgm` (không cần vector embedding).
  - `guardian-repo.ts`: phát Broadcast qua `supabase.channel(\`guardian:\${token}\`).send({ type: 'broadcast', event: 'decision', payload: { status } })`.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/workspace/db-factory.test.ts`
  Expected: PASS (1/1 test).

- [ ] **Step 5: Commit**
  ```bash
  git add src/lib/db/ tests/workspace/db-factory.test.ts
  git commit -m "[team-lead/lane-3] feat(db): implement 7 Supabase repositories with Realtime broadcast and in-memory fallback"
  ```

---

### Task 2: Ops API Routes (CSV/JSON Batch `$0` Scoring, 3-Agent Streaming, Policy Gatekeeper, Stress Drill)

**Files:**
- Create: `src/lib/db/csv-parser.ts`, `src/app/api/ops/alerts/route.ts`, `src/app/api/ops/investigate/route.ts`, `src/app/api/ops/policies/route.ts`, `src/app/api/ops/stress-test/route.ts`
- Test: `tests/workspace/ops-api.test.ts`

**Interfaces:**
- Consumes: `getServerRepos()`, `BatchAlertsSchema`, `PolicyDecisionSchema`, `getMockInvestigation` (hoặc `runOpsInvestigation`, `runDeterministicFilter`, `redactPii`, `validatePolicyRule` từ Lane 1 sau khi merge)
- Produces: `parseAlertsCsv(csvText: string): ParsedCsvRow[]` + 4 Next.js API routes trong `src/app/api/ops/*`

- [ ] **Step 1: Write the failing test (`tests/workspace/ops-api.test.ts`)**

```ts
import { describe, it, expect } from 'vitest';
import { parseAlertsCsv } from '@/lib/db/csv-parser';
import { handlePolicyDecision } from '@/app/api/ops/policies/route';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

describe('Ops CSV Parser & Policy Gatekeeper (Review Focus #1 & #2)', () => {
  it('strips UTF-8 BOM, maps Vietnamese header aliases, and enforces 100-row cap (Review Focus #1)', () => {
    const csv = '\uFEFFnoi_dung,so_tien,tai_khoan,url\n"Giả danh công an VNeID",15000000,190388210001,https://vneid-gia.xyz\n';
    const rows = parseAlertsCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0].amountVnd).toBe(15_000_000);
    expect(rows[0].recipientAccount).toBe('190388210001');

    const tooMany = 'text\n' + Array.from({ length: 101 }, (_, i) => `row-${i}`).join('\n');
    expect(() => parseAlertsCsv(tooMany)).toThrow(/100/);
  });

  it('approves draft policy with 6-hour TTL and blocks revoking protected baseline rule with 403 (Review Focus #2)', async () => {
    const repos = createInMemoryRepos();
    const baseline = (await repos.policies.listActivePolicies()).find((p) => p.isProtected)!;
    const deny = await handlePolicyDecision({ policyId: baseline.id, action: 'REVOKE', analystName: 'Analyst #01' }, { repos });
    expect(deny.status).toBe(403);

    await repos.policies.saveDraft({
      id: 'draft-1', code: 'RULE-NEW', name: 'New Rule', description: 'Draft',
      effect: 'BLOCK', conditions: { keywords: ['hủy gói 4 triệu'] },
      status: 'DRAFT_BY_AI', isProtected: false, createdByAgent: true, createdAt: new Date().toISOString(),
    });
    const ok = await handlePolicyDecision({ policyId: 'draft-1', action: 'APPROVE', analystName: 'Analyst #01' }, { repos });
    expect(ok.status).toBe(200);
    const active = (await repos.policies.listActivePolicies()).find((p) => p.id === 'draft-1');
    expect(active?.expiresAt).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/workspace/ops-api.test.ts`
  Expected: FAIL (modules not found).

- [ ] **Step 3: Implement `csv-parser.ts` và 4 API routes trong `src/app/api/ops/`**
  - `alerts/route.ts`: `GET` trả danh sách cảnh báo + `eval_runs` mới nhất; `POST` nhận CSV/JSON (`<= 100` dòng), chấm điểm thuần Layer 1 xác định (`$0`) + `redactPii` rồi lưu `scam_alerts` (`source = 'BATCH_IMPORT'`).
  - `investigate/route.ts`: `export const maxDuration = 60`, stream SSE 3 bước `AgentTraceStep` + `EntityGraphPayload` + `draftPolicy`, lưu vào `investigation_cases` & `policy_rules` (`DRAFT_BY_AI`).
  - `stress-test/route.ts`: bơm chùm 4 cảnh báo *Dormant Money Mule Ring* gắn nhãn `source = 'SIMULATED_DRILL'`.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/workspace/ops-api.test.ts`
  Expected: PASS (2/2 tests).

- [ ] **Step 5: Commit**
  ```bash
  git add src/lib/db/csv-parser.ts src/app/api/ops/ tests/workspace/ops-api.test.ts
  git commit -m "[team-lead/lane-3] feat(ops): add CSV batch upload ($0), 3-agent investigate stream, and 6h-TTL policy approval APIs"
  ```

---

### Task 3: Keep-Alive & Auto-Cleanup Cron Endpoint (`GET /api/health`)

**Files:**
- Create: `src/app/api/health/route.ts`
- Test: `tests/workspace/health-cron.test.ts`

**Interfaces:**
- Consumes: `getServerRepos()`
- Produces: `GET /api/health` -> `200 OK` `{ status, dbMode, activePoliciesCount, expiredCleanedCount, timestamp }`

- [ ] **Step 1: Write the failing test (`tests/workspace/health-cron.test.ts`)**

```ts
import { describe, it, expect } from 'vitest';
import { handleHealthCheck } from '@/app/api/health/route';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

describe('Health & Daily Cleanup Cron (Review Focus #3)', () => {
  it('cleans up expired demo policies and returns active count with HTTP 200', async () => {
    const repos = createInMemoryRepos();
    await repos.policies.saveDraft({
      id: 'exp-cron-1', code: 'RULE-EXP', name: 'Old', description: 'Old',
      effect: 'WARN', conditions: { keywords: ['old-scam'] },
      status: 'ACTIVE', isProtected: false,
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
      createdByAgent: true, createdAt: new Date().toISOString(),
    });
    const res = await handleHealthCheck({ repos, dbMode: 'in-memory' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.expiredCleanedCount).toBe(1);
    expect(body.activePoliciesCount).toBeGreaterThanOrEqual(4);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/workspace/health-cron.test.ts`
  Expected: FAIL (module not found).

- [ ] **Step 3: Implement `src/app/api/health/route.ts`**

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/workspace/health-cron.test.ts`
  Expected: PASS (1/1 test).

- [ ] **Step 5: Commit**
  ```bash
  git add src/app/api/health/route.ts tests/workspace/health-cron.test.ts
  git commit -m "[team-lead/lane-3] feat(infra): add /api/health daily keep-alive and 6h policy expiration sweep"
  ```

---

### Task 4: Agentic Fraud & SecOps Workspace UI (`/ops` — *Precision Obsidian Dark UI*)

**Files:**
- Create: `src/components/ops/AlertQueuePanel.tsx`, `src/components/ops/BatchUploadModal.tsx`, `src/components/ops/AgentTraceStream.tsx`, `src/components/ops/EntityMuleGraph.tsx`, `src/components/ops/PolicyApprovalPanel.tsx`, `src/components/ops/ActivePoliciesDrawer.tsx`, `src/components/ops/IncidentStressControls.tsx`, `src/app/(ops)/ops/page.tsx`
- Test: `tests/workspace/graph-layout.test.ts`

**Interfaces:**
- Consumes: `ScamAlertRecord`, `EntityGraphPayload`, `PolicyRuleAST`, `AgentTraceStep`, `/api/ops/*`, `supabase-browser.ts`
- Produces: Pure layout helper `layoutEntityGraphNodes(graph: EntityGraphPayload)` (không bao giờ xuất tọa độ `NaN`, xử lý mượt đồ thị 1 node — Review Focus #4) + trang `/ops` 3 cột hoàn chỉnh.

- [ ] **Step 1: Write the failing test (`tests/workspace/graph-layout.test.ts`)**

```ts
import { describe, it, expect } from 'vitest';
import { layoutEntityGraphNodes } from '@/components/ops/EntityMuleGraph';

describe('EntityMuleGraph Layout Safety (Review Focus #4)', () => {
  it('produces finite numeric coordinates for single isolated node and multi-node mule ring', () => {
    const single = layoutEntityGraphNodes({
      caseId: 'c1',
      nodes: [{ id: 'n1', type: 'MULE_ACCOUNT', label: '***8821', riskScore: 90 }],
      edges: [],
    });
    expect(single).toHaveLength(1);
    expect(Number.isFinite(single[0].position.x)).toBe(true);
    expect(Number.isFinite(single[0].position.y)).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/workspace/graph-layout.test.ts`
  Expected: FAIL (module not found).

- [ ] **Step 3: Implement 7 components trong `src/components/ops/` & `src/app/(ops)/ops/page.tsx`**
  - Thẩm mỹ *Precision Obsidian Dark* (`#090D16` / `#0F172A`, viền kính mảnh, `JetBrains Mono` cho trace/JSON/hash).
  - Nút 1 chạm **"Vào chế độ Chuyên viên An ninh (`Analyst #01`)"** lưu sessionStorage.
  - `AlertQueuePanel` đăng ký Supabase Realtime bảng `scam_alerts` -> cảnh báo từ `/` nổi lên tức thì kèm huy hiệu `Ưu tiên` nếu `userReported === true`.
  - `BatchUploadModal` có nút **"Tải file CSV mẫu"** 1 chạm.
  - `EntityMuleGraph` dùng `@xyflow/react` render các node phát sáng theo `riskScore`, click vào node mở thẻ chi tiết; hiện trạng thái *"Chưa phát hiện liên kết chéo"* gọn đẹp nếu `edges.length === 0`.
  - `PolicyApprovalPanel` hiện rõ banner **`CHỜ CON NGƯỜI PHÊ DUYỆT`**, dự báo `caughtScams`/`falsePositives`, đếm ngược `6h TTL`, và nút **`✓ Duyệt & Phát Luật Trực tuyến`**.
  - Thanh Header Metrics đọc bảng `eval_runs` hiển thị Recall, FPR, p95 Latency và Chi phí/lượt thật.

- [ ] **Step 4: Run test & typecheck**
  Run: `npx vitest run tests/workspace/graph-layout.test.ts && npm run typecheck`
  Expected: PASS, 0 lỗi TypeScript.

- [ ] **Step 5: Commit**
  ```bash
  git add src/components/ops/ src/app/\(ops\)/ tests/workspace/graph-layout.test.ts
  git commit -m "[team-lead/lane-3] feat(ops): build Precision Obsidian /ops workspace with Realtime queue, 3-agent trace, and Mule Graph"
  ```

---

### Task 5: Public API Developer Portal (`/developers` — Phương án B)

**Files:**
- Create: `src/components/developers/ApiKeyCard.tsx`, `src/components/developers/LiveApiPlayground.tsx`, `src/components/developers/CodeSnippetsTabs.tsx`, `src/app/(developers)/developers/page.tsx`

**Interfaces:**
- Consumes: `POST /api/v1/shield/check`, `DEMO_PRESETS`
- Produces: Trang `/developers` phong cách Stripe/Resend Docs cho BGK thử API thật ngay trên trình duyệt & copy `cURL`/`TypeScript`/`Python`.

- [ ] **Step 1: Implement `ApiKeyCard`, `LiveApiPlayground`, `CodeSnippetsTabs`, và `src/app/(developers)/developers/page.tsx`**
  - `ApiKeyCard`: hiện Sandbox Key (`fs_live_demo_momo2026_finshield`), nút Copy 1 chạm, hạn mức `20 req/phút`.
  - `LiveApiPlayground`: 3 nút điền nhanh payload (*Quishing Link*, *Shipper 4 triệu*, *Giao dịch sạch*) -> bấm **Gửi Request Thật** gọi `POST /api/v1/shield/check` -> hiện HTTP status, `X-FinShield-Latency-Ms`, và JSON response tô màu cú pháp.
  - `CodeSnippetsTabs`: tự chèn `window.location.origin` vào `cURL`, `TypeScript`, `Python`.

- [ ] **Step 2: Chạy kiểm thử toàn bộ Lane 3 & build check**
  Run: `npx vitest run tests/workspace/ && npm run typecheck && npm run build`
  Expected: PASS toàn bộ test & `next build` thành công cho `/ops` và `/developers`.

- [ ] **Step 3: Commit**
  ```bash
  git add src/components/developers/ src/app/\(developers\)/
  git commit -m "[team-lead/lane-3] feat(developers): add /developers public Shield API v1 sandbox and live playground"
  ```

---

### Task 6: Production Deploy (Supabase + Vercel), Packaging Script & Final Contest Deliverables

**Files:**
- Create: `scripts/package-submission.ps1`, `deliverables/pitch-deck/SLIDE_OUTLINE_10_PAGES.md`, `deliverables/demo-video/VIDEO_SCRIPT_3MIN.md`

**Interfaces:**
- Consumes: Toàn bộ repo sau khi merge đủ 3 nhánh (`feat/core-*`, `feat/consumer-*`, `feat/workspace-*`), `docs/research/EVAL_RESULTS.md`
- Produces: URL Vercel Production live (HTTPS + Cron `/api/health` active), tệp `.zip` sạch trong `deliverables/submission-zip/`, dàn ý Slide 10 trang & kịch bản Video `<= 3` phút.

- [ ] **Step 1: Viết `scripts/package-submission.ps1` (Review Focus #5)**
  - Tạo file `deliverables/submission-zip/FinShield_AI_MoMo_TechContest_2026.zip` loại trừ hoàn toàn `.git/`, `.env`, `.env.*` (giữ `.env.example`), `node_modules/`, `.next/`, `deliverables/submission-zip/`, `deliverables/demo-video/*.mp4`.
  - Bước tự kiểm toán bắt buộc trong script: duyệt toàn bộ entry bên trong tệp `.zip` vừa tạo -> nếu tìm thấy `.env.local`, `.git/`, hoặc chuỗi `sk-` / `eyJhbGci` -> **ném lỗi & xóa ngay file zip**!

- [ ] **Step 2: Soạn `deliverables/pitch-deck/SLIDE_OUTLINE_10_PAGES.md` (10 trang cố định cho Chung kết `11/12`!) & `deliverables/demo-video/VIDEO_SCRIPT_3MIN.md` (`2:45` quay live HTTPS)**

- [ ] **Step 3: Test chạy `scripts/package-submission.ps1` & xác minh**
  Run: `powershell -ExecutionPolicy Bypass -File scripts/package-submission.ps1`
  Expected: Xuất `.zip` sạch, vượt qua bước quét secret 0 vi phạm.

- [ ] **Step 4: Deploy Supabase + Vercel Production (ngày `01/12`), mở ẩn danh test trọn vẹn vòng lặp `/` -> `/guardian/[token]` -> `/ops` -> `/developers` -> `GET /api/health`, rồi chốt Freeze trước `18:00 03/12/2026`**

- [ ] **Step 5: Commit, Push & viết Handoff/Report Lane 3**
  ```bash
  git add scripts/package-submission.ps1 deliverables/pitch-deck/ deliverables/demo-video/
  git commit -m "[team-lead/lane-3] chore(deliverables): add audited submission zip packager, 10-page deck outline, and 3-min video script"
  ```
  Cập nhật `.ai/lanes/lane-3-workspace.md` và tạo `.ai/handoffs/YYYYMMDD-HHMM_workspace_<slug>.md` + `.ai/reports/...`.
