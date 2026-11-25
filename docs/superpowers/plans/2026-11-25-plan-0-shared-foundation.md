# Plan 0: Shared Foundation, Contracts & Supabase Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng khung ứng dụng Next.js (App Router, TypeScript, Tailwind CSS), khóa toàn bộ Shared Contracts (`src/shared/*`), schema 8 bảng Supabase (`supabase/migrations/001_init.sql`), khung điều hướng chung (`Navbar`) và `vercel.json` Cron lên nhánh `main` để **Khanh (Lane 1)**, **Dương (Lane 2)** và **Team Lead (Lane 3)** tách 3 nhánh code song song với **0 xung đột file**.

**Architecture:** Contract-First Monorepo trên Next.js App Router (TypeScript strict) + Vitest. Toàn bộ giao tiếp liên-lane đi qua `src/shared/types.ts`, `src/shared/schemas.ts`, `src/shared/db-interfaces.ts` và `src/shared/mocks.ts` (kèm in-memory repositories để mọi lane chạy TDD độc lập không cần chờ Supabase live).

**Tech Stack:** Next.js 15+ (App Router), React 19, TypeScript 5, Tailwind CSS 4, Zod, Vitest, `@supabase/supabase-js`, `openai`, `sharp`, `jsqr`, `lucide-react`, `@xyflow/react`, `recharts`.

**Spec:** [`docs/superpowers/specs/2026-11-25-finshield-ai-master-design.md`](../specs/2026-11-25-finshield-ai-master-design.md)

## Global Constraints
- **Repository:** Private (`https://github.com/yudhna25/finshield-ai-momo-techday-2026`) đến hết `11/12/2026` (Điều 28.6 & 31.3).
- **Hard Freeze:** Đóng băng code/slide/live URL lúc `23:59:59 03/12/2026` (mục tiêu `18:00 03/12`); duy trì uptime tới hết `11/12/2026`.
- **Hosting:** Vercel Hobby (Fluid Compute `maxDuration` tới `300s`, request body tối đa `4.5 MB`, 1 daily cron `0 1 * * *`).
- **Database:** Supabase Free (`500 MB` Postgres, `pg_trgm` + Full-Text Search `$0`, auto-pause sau 7 ngày không hoạt động -> bắt buộc Cron `/api/health`).
- **AI Model:** DeepSeek-V4.1-Flash chính chủ (`https://api.deepseek.com/v1`, model `deepseek-flash`, ngân sách tổng `<= $20`).
- **Privacy & Legal (Điều 12.4):** 100% dữ liệu tổng hợp không PII thật; `guardian_requests` cấm `anon` `SELECT` RLS (dùng Server-Emitted Broadcast kênh `guardian:${token}`).
- **Compliance (Điều 28.3):** Mọi package cài mới trong `package.json` phải ghi rõ phiên bản & license vào `README.md` mục 5.

## Review Focus
1. **Zod schema rejects oversized or malformed `imageBase64` payloads:** Ảnh base64 vượt `2.2 MB` ký tự (~`1.65 MB` nhị phân) hoặc chuỗi không có header hợp lệ phải bị chặn sạch với mã lỗi `400` thay vì gây crash parser hoặc lỗi `413` khó hiểu. -> Pinned in **Task 2**.
2. **`PolicyRuleASTSchema` rejects unsafe/empty rules & regex patterns:** Luật rỗng không có điều kiện nào (sẽ khớp mọi giao dịch sạch gây Alarm Fatigue!) hoặc chứa pattern regex nguy hiểm phải fail validation ngay ở tầng schema. -> Pinned in **Task 2**.
3. **Mock & In-Memory Repo preserves unique `verdictId` upsert semantics:** Ghi đè `user_reported = true` theo `verdictId` không được tạo 2 bản ghi trùng trên `scam_alerts`, và luật có `expiresAt` ở quá khứ không được trả về từ `listActivePolicies()`. -> Pinned in **Task 3**.
4. **SQL Migration enforces RLS lockdown on `guardian_requests` & protects baseline rules:** `anon` không có `SELECT` policy trên `guardian_requests`; `scam_alerts` và `policy_rules` nằm trong `supabase_realtime` publication; 4 luật nền có `is_protected = true` và `expires_at IS NULL`. -> Pinned in **Task 4**.
5. **Dual-Surface Layout preserves Vietnamese typography & clean route switching without hydration errors:** Font `Be Vietnam Pro` + `JetBrains Mono` tải qua `next/font/google`, Navbar tự nhận diện bề mặt sáng (`/`, `/guardian/*`) vs tối (`/ops`, `/developers`) mà không flash/mismatch hydration. -> Pinned in **Task 5**.

---

## File Structure

| File | Responsibility |
| :--- | :--- |
| `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `vercel.json`, `.env.example` | Cấu hình monorepo Next.js + Vitest + Vercel Daily Cron + danh sách biến môi trường mẫu |
| `src/shared/types.ts` | Toàn bộ TypeScript interfaces dùng chung cho Lane 1, 2, 3 |
| `src/shared/constants.ts` | Hằng số rủi ro, nhãn tiếng Việt, giới hạn kích thước ảnh/batch/TTL `6 giờ` & `30 phút` |
| `src/shared/schemas.ts` | Bộ Zod validation schemas cho tất cả API requests & `PolicyRuleAST` |
| `src/shared/db-interfaces.ts` | Interfaces cho 7 repository (`AlertsRepo`, `PoliciesRepo`, `PatternsRepo`, `GuardianRepo`, `InvestigationsRepo`, `EvalRunsRepo`, `ApiKeysRepo`) |
| `src/shared/in-memory-repos.ts` | Bộ repository chạy trên bộ nhớ phục vụ TDD & chế độ mock cục bộ |
| `src/shared/mocks.ts` | 4 kịch bản demo chuẩn VN (`DEMO_PRESETS`) + hàm mock verdict/investigation |
| `supabase/migrations/001_init.sql` | 8 bảng Postgres, index `pg_trgm`/FTS, RLS policies, Realtime publication & seed dữ liệu khởi đầu |
| `src/app/layout.tsx`, `src/app/globals.css`, `src/components/shared/Navbar.tsx` | Root layout, font tiếng Việt, Dual-Surface theme tokens & thanh điều hướng hợp nhất |

---

### Task 1: Bootstrap Next.js TypeScript Monorepo, Vitest & Vercel Cron Config

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `vercel.json`, `.env.example`
- Modify: `README.md` (cập nhật bảng Thư viện mã nguồn mở mục 5)

**Interfaces:**
- Consumes: None
- Produces: Scripts `npm run dev`, `npm run build`, `npm run typecheck`, `npm test` (`vitest run`), Vercel Cron `/api/health` (`0 1 * * *`)

- [ ] **Step 1: Khởi tạo `package.json` và cài đặt toàn bộ dependencies dùng chung cho cả 3 Lane**
  Cài chính xác các gói:
  - Production: `next`, `react`, `react-dom`, `@supabase/supabase-js`, `openai`, `zod`, `sharp`, `jsqr`, `qrcode`, `lucide-react`, `@xyflow/react`, `recharts`
  - Dev: `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/qrcode`, `tailwindcss`, `@tailwindcss/postcss`, `vitest`, `@vitejs/plugin-react`, `tsx`
  Khai báo scripts trong `package.json`: `"dev": "next dev"`, `"build": "next build"`, `"typecheck": "tsc --noEmit"`, `"test": "vitest run"`, `"eval": "tsx tests/evals/run-eval.ts"`.

- [ ] **Step 2: Tạo cấu hình `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `vercel.json`, `.env.example`**
  - `tsconfig.json`: bật `"strict": true`, path alias `"@/*": ["./src/*"]`.
  - `next.config.ts`: cấu hình `serverExternalPackages: ['sharp']` (bắt buộc để `sharp` hoạt động ổn trên Vercel Serverless).
  - `vitest.config.ts`: resolve alias `@` -> `./src`, environment `node`.
  - `vercel.json`: cấu hình `"crons": [{ "path": "/api/health", "schedule": "0 1 * * *" }]`.
  - `.env.example`: liệt kê đầy đủ (không có giá trị thật!) `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL=https://api.deepseek.com/v1`, `DEEPSEEK_MODEL=deepseek-flash`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `FINSHIELD_HMAC_SECRET`, `USE_MOCK_AI=false`, `DEEPSEEK_DAILY_CALL_CAP=400`, `CRON_SECRET`.

- [ ] **Step 3: Cập nhật mục 5 trong `README.md` với đúng phiên bản & license (MIT/Apache-2.0) của các thư viện vừa cài**

- [ ] **Step 4: Chạy kiểm chứng cài đặt**
  Run: `npm run typecheck && npx vitest --version`
  Expected: TypeScript exit code 0 và Vitest in số phiên bản.

- [ ] **Step 5: Commit**
  ```bash
  git add package.json package-lock.json tsconfig.json next.config.ts postcss.config.mjs vitest.config.ts vercel.json .env.example README.md
  git commit -m "[antigravity/acting-orchestrator] chore(shared): bootstrap Next.js TypeScript workspace, Vitest, and Vercel Cron"
  ```

---

### Task 2: Freeze Shared Domain Types, Constants & Zod Validation Schemas

**Files:**
- Create: `src/shared/types.ts`, `src/shared/constants.ts`, `src/shared/schemas.ts`
- Test: `tests/shared/schemas.test.ts`

**Interfaces:**
- Consumes: `zod`
- Produces:
  - Types in `src/shared/types.ts`: `RiskLevel`, `ScamTypology`, `ScanChannel`, `RecommendedAction`, `PolicyEffect`, `PolicyStatus`, `AlertSource`, `ClientImageMeta`, `DecodedVietQR`, `ForensicsSignal`, `AnalyzeRequest`, `RiskVerdict`, `AnalyzeStreamEvent`, `GuardianApprovalRequest`, `ScamAlertRecord`, `AgentTraceStep`, `PolicyRuleAST`, `EntityGraphPayload`, `OpsInvestigationResult`, `OpsStreamEvent`, `EvalRunSummary`, `ApiCheckResponse`
  - Constants in `src/shared/constants.ts`: `MAX_CLIENT_IMAGE_BYTES = 1_572_864`, `MAX_BASE64_CHARS = 2_200_000`, `MAX_BATCH_CSV_ROWS = 100`, `DEMO_POLICY_TTL_HOURS = 6`, `GUARDIAN_TOKEN_TTL_MINUTES = 30`, `RISK_AUTO_SIGNAL_THRESHOLD = 50`, `SCAM_TYPOLOGY_LABELS_VI`
  - Schemas in `src/shared/schemas.ts`: `AnalyzeRequestSchema`, `PolicyRuleASTSchema`, `GuardianCreateSchema`, `GuardianRespondSchema`, `ReportEscalateSchema`, `BatchAlertsSchema`, `OpsInvestigateSchema`, `PolicyDecisionSchema`

- [ ] **Step 1: Write the failing test (`tests/shared/schemas.test.ts`)**

```ts
import { describe, it, expect } from 'vitest';
import { AnalyzeRequestSchema, PolicyRuleASTSchema, BatchAlertsSchema } from '@/shared/schemas';
import { MAX_BASE64_CHARS, MAX_BATCH_CSV_ROWS } from '@/shared/constants';

describe('Shared Zod Schemas', () => {
  it('accepts valid consumer transfer scan request', () => {
    const res = AnalyzeRequestSchema.safeParse({
      channel: 'UNIVERSAL',
      text: 'Shipper báo hủy gói hội viên 4 triệu/tháng',
      amountVnd: 4_000_000,
      isOnSuspiciousCall: true,
    });
    expect(res.success).toBe(true);
  });

  it('rejects oversized imageBase64 exceeding MAX_BASE64_CHARS (Review Focus #1)', () => {
    const res = AnalyzeRequestSchema.safeParse({
      channel: 'RECEIPT_CHECK',
      imageBase64: 'data:image/jpeg;base64,' + 'A'.repeat(MAX_BASE64_CHARS + 10),
    });
    expect(res.success).toBe(false);
  });

  it('rejects empty AnalyzeRequest with neither text, url, qrPayload, nor imageBase64', () => {
    const res = AnalyzeRequestSchema.safeParse({ channel: 'UNIVERSAL' });
    expect(res.success).toBe(false);
  });

  it('rejects PolicyRuleAST with zero conditions to prevent catch-all Alarm Fatigue (Review Focus #2)', () => {
    const res = PolicyRuleASTSchema.safeParse({
      id: 'rule-empty',
      code: 'RULE-EMPTY',
      name: 'Empty Rule',
      description: 'Should fail',
      effect: 'BLOCK',
      conditions: {},
      status: 'DRAFT_BY_AI',
      createdByAgent: true,
      createdAt: new Date().toISOString(),
    });
    expect(res.success).toBe(false);
  });

  it('rejects PolicyRuleAST containing regex metacharacters like (a+)+ in domainPatterns (Review Focus #2)', () => {
    const res = PolicyRuleASTSchema.safeParse({
      id: 'rule-redos',
      code: 'RULE-REDOS',
      name: 'Unsafe regex',
      description: 'Should fail',
      effect: 'BLOCK',
      conditions: { domainPatterns: ['(a+)+$'] },
      status: 'DRAFT_BY_AI',
      createdByAgent: true,
      createdAt: new Date().toISOString(),
    });
    expect(res.success).toBe(false);
  });

  it('rejects BatchAlertsSchema with more than MAX_BATCH_CSV_ROWS rows', () => {
    const rows = Array.from({ length: MAX_BATCH_CSV_ROWS + 1 }, (_, i) => ({ text: `row ${i}` }));
    expect(BatchAlertsSchema.safeParse({ rows }).success).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/shared/schemas.test.ts`
  Expected: FAIL (module `@/shared/schemas` not found).

- [ ] **Step 3: Implement `src/shared/types.ts`, `src/shared/constants.ts`, and `src/shared/schemas.ts`**
  - Khớp 100% các trường đã chốt trong Master Spec §7.1 (gồm `clientSessionId`, `clientImageMeta.wasReencoded`, `bboxZone`, `accountHashes`, `bankSuffixPatterns`, `imageHashes`, `isProtected`, `expiresAt`, `source`, `userReported`).
  - Trong `PolicyRuleASTSchema`: `.refine(...)` bắt buộc ít nhất 1 điều kiện có giá trị (hoặc `minAmountVnd` đi kèm tối thiểu 1 điều kiện nhận dạng khác), và chặn pattern có ký tự regex nguy hiểm (`/[()[\]{}+^$\\]/`) chỉ cho phép substring/glob `*`.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/shared/schemas.test.ts`
  Expected: PASS (6/6 tests).

- [ ] **Step 5: Commit**
  ```bash
  git add src/shared/types.ts src/shared/constants.ts src/shared/schemas.ts tests/shared/schemas.test.ts
  git commit -m "[antigravity/acting-orchestrator] feat(shared): freeze domain types, constants, and Zod schemas"
  ```

---

### Task 3: Create Repository Interfaces, In-Memory Test Repos & 4 Flagship Demo Mocks

**Files:**
- Create: `src/shared/db-interfaces.ts`, `src/shared/in-memory-repos.ts`, `src/shared/mocks.ts`
- Test: `tests/shared/in-memory-repos.test.ts`

**Interfaces:**
- Consumes: `@/shared/types`, `@/shared/constants`
- Produces:
  - Interfaces in `src/shared/db-interfaces.ts`: `AlertsRepo`, `PoliciesRepo`, `PatternsRepo`, `GuardianRepo`, `InvestigationsRepo`, `EvalRunsRepo`, `ApiKeysRepo`, `AuditLogRepo`, `FinShieldRepos`
  - Factory in `src/shared/in-memory-repos.ts`: `createInMemoryRepos(): FinShieldRepos`
  - Presets & mocks in `src/shared/mocks.ts`: `DEMO_PRESETS` (4 kịch bản: `shipper-4m-vneid`, `quishing-qr`, `fake-bill-8m5`, `clean-lunch-250k`), `getMockVerdict(req: AnalyzeRequest): RiskVerdict`, `getMockInvestigation(alert: ScamAlertRecord): OpsInvestigationResult`

- [ ] **Step 1: Write the failing test (`tests/shared/in-memory-repos.test.ts`)**

```ts
import { describe, it, expect } from 'vitest';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { DEMO_PRESETS, getMockVerdict } from '@/shared/mocks';

describe('In-Memory Repos & Demo Mocks (Review Focus #3)', () => {
  it('upserts scam_alerts by verdictId without creating duplicates when escalating userReported', async () => {
    const repos = createInMemoryRepos();
    const first = await repos.alerts.upsertAlert({
      verdictId: 'vrd-100',
      typology: 'AUTHORITY_IMPERSONATION',
      riskScore: 92,
      riskLevel: 'CRITICAL',
      amountVnd: 15_000_000,
      maskedAccount: '***8821',
      recipientAccountHash: 'hash_abc',
      signals: [],
      source: 'AUTO_SIGNAL',
      userReported: false,
    });
    const escalated = await repos.alerts.escalateUserReport('vrd-100');
    const all = await repos.alerts.listAlerts(50);
    const matches = all.filter((a) => a.verdictId === 'vrd-100');
    expect(matches).toHaveLength(1);
    expect(escalated?.id).toBe(first.id);
    expect(matches[0].userReported).toBe(true);
  });

  it('excludes expired demo rules from listActivePolicies and blocks revoking protected baseline rules', async () => {
    const repos = createInMemoryRepos();
    await repos.policies.saveDraft({
      id: 'pol-expired',
      code: 'RULE-OLD',
      name: 'Expired Demo Rule',
      description: 'Expired 1h ago',
      effect: 'BLOCK',
      conditions: { keywords: ['test-expired'] },
      status: 'ACTIVE',
      isProtected: false,
      expiresAt: new Date(Date.now() - 3_600_000).toISOString(),
      createdByAgent: true,
      createdAt: new Date().toISOString(),
    });
    const active = await repos.policies.listActivePolicies();
    expect(active.some((p) => p.id === 'pol-expired')).toBe(false);
    const baseline = active.find((p) => p.isProtected);
    expect(baseline).toBeDefined();
    await expect(repos.policies.revokePolicy(baseline!.id, 'Analyst #01')).rejects.toThrow(/protected/i);
  });

  it('enforces single-use immutability on guardian_requests', async () => {
    const repos = createInMemoryRepos();
    const req = await repos.guardian.createRequest({
      alertId: 'al-1',
      senderAlias: 'Mẹ Lan',
      guardianName: 'Anh Minh',
      amountVnd: 15_000_000,
      riskSummary: 'Giả danh công an VNeID',
    });
    const firstResp = await repos.guardian.respondByToken(req.shareToken, 'REJECTED_STOP_TRANSFER');
    expect(firstResp.status).toBe('REJECTED_STOP_TRANSFER');
    await expect(repos.guardian.respondByToken(req.shareToken, 'APPROVED')).rejects.toThrow(/already/i);
  });

  it('provides all 4 flagship Vietnam demo presets and deterministic mock verdicts', () => {
    expect(DEMO_PRESETS).toHaveLength(4);
    const clean = getMockVerdict(DEMO_PRESETS[3].request);
    expect(clean.riskLevel).toBe('SAFE');
    expect(clean.telemetry.estimatedCostVnd).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/shared/in-memory-repos.test.ts`
  Expected: FAIL (modules not found).

- [ ] **Step 3: Implement `src/shared/db-interfaces.ts`, `src/shared/in-memory-repos.ts`, and `src/shared/mocks.ts`**
  - Seed sẵn trong `createInMemoryRepos()`: 4 luật nền (`isProtected: true, expiresAt: null`), 6 cảnh báo lịch sử hư cấu (có chung `recipientAccountHash` để test Mule Graph), 1 Sandbox API Key (`fs_live_demo_momo2026_finshield`), và 8+ mẫu `scam_patterns_kb`.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/shared/in-memory-repos.test.ts`
  Expected: PASS (4/4 tests).

- [ ] **Step 5: Commit**
  ```bash
  git add src/shared/db-interfaces.ts src/shared/in-memory-repos.ts src/shared/mocks.ts tests/shared/in-memory-repos.test.ts
  git commit -m "[antigravity/acting-orchestrator] feat(shared): add DB interfaces, in-memory repos, and 4 flagship VN demo mocks"
  ```

---

### Task 4: Author Supabase SQL Migration (`001_init.sql`) with Security RLS & Seed Data

**Files:**
- Create: `supabase/migrations/001_init.sql`
- Test: `tests/shared/migration-sql.test.ts`

**Interfaces:**
- Consumes: Master Spec §7.2
- Produces: 8 Postgres tables (`scam_alerts`, `guardian_requests`, `investigation_cases`, `policy_rules`, `scam_patterns_kb`, `api_keys_demo`, `eval_runs`, `audit_logs`), `pg_trgm` extension, GIN indexes, strict RLS policies, Realtime publication, seed data.

- [ ] **Step 1: Write the failing static SQL security verification test (`tests/shared/migration-sql.test.ts`)**

```ts
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('Supabase 001_init.sql Security & Schema Check (Review Focus #4)', () => {
  const sql = readFileSync(join(process.cwd(), 'supabase/migrations/001_init.sql'), 'utf8');

  it('creates pg_trgm extension and all 8 required tables', () => {
    expect(sql).toMatch(/CREATE EXTENSION IF NOT EXISTS pg_trgm/i);
    for (const tbl of [
      'scam_alerts', 'guardian_requests', 'investigation_cases', 'policy_rules',
      'scam_patterns_kb', 'api_keys_demo', 'eval_runs', 'audit_logs',
    ]) {
      expect(sql).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS ${tbl}`, 'i'));
    }
  });

  it('locks down guardian_requests from anon SELECT and excludes it from postgres_changes publication', () => {
    expect(sql).toMatch(/ALTER TABLE guardian_requests ENABLE ROW LEVEL SECURITY/i);
    expect(sql).not.toMatch(/CREATE POLICY.*ON guardian_requests.*FOR SELECT.*TO anon/i);
    expect(sql).not.toMatch(/ADD TABLE[^;]*guardian_requests/i);
  });

  it('enables Realtime publication on scam_alerts and policy_rules and seeds 4 protected baseline rules', () => {
    expect(sql).toMatch(/ALTER PUBLICATION supabase_realtime ADD TABLE scam_alerts,\s*policy_rules/i);
    const protectedMatches = sql.match(/is_protected.*true|true,\s*NULL/gi) ?? [];
    expect(protectedMatches.length).toBeGreaterThanOrEqual(4);
  });

  it('enforces unique verdict_id on scam_alerts for duplicate-free escalation', () => {
    expect(sql).toMatch(/verdict_id\s+TEXT\s+UNIQUE/i);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/shared/migration-sql.test.ts`
  Expected: FAIL (`ENOENT: supabase/migrations/001_init.sql`).

- [ ] **Step 3: Author `supabase/migrations/001_init.sql`**
  - Bật `pg_trgm`, tạo đủ 8 bảng với đầy đủ cột đã khóa (`verdict_id UNIQUE`, `recipient_account_hash`, `domain_normalized`, `device_hash`, `account_age_days`, `is_protected`, `expires_at`, `share_token UNIQUE`).
  - Bật RLS trên tất cả bảng: chỉ cho `anon` `SELECT` trên `policy_rules` (`status = 'ACTIVE' AND (expires_at IS NULL OR expires_at > NOW())`) và `scam_alerts` (đã che PII 100%); **tuyệt đối KHÔNG tạo `SELECT` policy cho `anon` trên `guardian_requests` hoặc `api_keys_demo`**.
  - Seed sẵn: 4 luật bảo vệ nền (`is_protected = true, expires_at = NULL`), 20 mẫu `scam_patterns_kb` (tiếng Việt sát thực tế VN, không PII thật), 6 cảnh báo lịch sử hư cấu có 4 vụ nối chung 1 `recipient_account_hash` mule ngủ đông (`account_age_days = 145`), 1 Sandbox API Key (`fs_live_demo_momo2026_finshield`), và 1 bản ghi `eval_runs` khởi tạo.

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/shared/migration-sql.test.ts`
  Expected: PASS (4/4 tests).

- [ ] **Step 5: Commit**
  ```bash
  git add supabase/migrations/001_init.sql tests/shared/migration-sql.test.ts
  git commit -m "[antigravity/acting-orchestrator] feat(shared): add 8-table Supabase migration with strict RLS and seed data"
  ```

---

### Task 5: Create Root Layout, Dual-Surface Design System & Unified Navbar

**Files:**
- Create: `src/app/globals.css`, `src/app/layout.tsx`, `src/components/shared/Navbar.tsx`, `src/components/shared/BrandLogo.tsx`
- Test: `tests/shared/navbar-theme.test.ts`

**Interfaces:**
- Consumes: `next/font/google` (`Be_Vietnam_Pro`, `JetBrains_Mono`), `lucide-react`
- Produces: `resolveSurfaceTheme(pathname: string): 'light' | 'dark'`, `<Navbar />`, `<BrandLogo />`, CSS tokens (`--fs-emerald`, `--fs-magenta`, `--fs-amber`, `--fs-obsidian`)

- [ ] **Step 1: Write the failing test (`tests/shared/navbar-theme.test.ts`)**

```ts
import { describe, it, expect } from 'vitest';
import { resolveSurfaceTheme } from '@/components/shared/Navbar';

describe('Dual-Surface Theme Resolution (Review Focus #5)', () => {
  it('uses Trustworthy Warm Light for / and /guardian/*', () => {
    expect(resolveSurfaceTheme('/')).toBe('light');
    expect(resolveSurfaceTheme('/guardian/abc123')).toBe('light');
  });

  it('uses Precision Obsidian Dark for /ops and /developers', () => {
    expect(resolveSurfaceTheme('/ops')).toBe('dark');
    expect(resolveSurfaceTheme('/developers')).toBe('dark');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/shared/navbar-theme.test.ts`
  Expected: FAIL (module not found).

- [ ] **Step 3: Implement `src/app/globals.css`, `src/components/shared/BrandLogo.tsx`, `src/components/shared/Navbar.tsx`, and `src/app/layout.tsx`**
  - Nạp `Be_Vietnam_Pro` và `JetBrains_Mono` qua `next/font/google` gắn biến CSS `--font-sans` và `--font-mono`.
  - `Navbar.tsx` là client component đọc `usePathname()`, gọi `resolveSurfaceTheme(pathname)` để chuyển mượt tông Sáng/Tối, hiển thị 3 link chính (`Kiểm tra An toàn` `/`, `Cổng Vận hành Ops` `/ops`, `API Mở` `/developers`) cùng pill trạng thái `Lá chắn Trực tuyến`.

- [ ] **Step 4: Run test & full build verification**
  Run: `npx vitest run tests/shared/ && npm run typecheck`
  Expected: Toàn bộ test shared PASS, `tsc --noEmit` 0 lỗi.

- [ ] **Step 5: Commit & Push to `main` (Mở khóa tách 3 nhánh cho Khanh, Dương & Team Lead!)**
  ```bash
  git add src/app/globals.css src/app/layout.tsx src/components/shared/ tests/shared/navbar-theme.test.ts
  git commit -m "[antigravity/acting-orchestrator] feat(shared): add dual-surface design system, Vietnamese fonts, and unified navbar"
  git push origin main
  ```
