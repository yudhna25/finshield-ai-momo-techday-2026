import { createClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST as postAlerts } from '@/app/api/ops/alerts/route';
import { getServerRepos, resetServerReposCache } from '@/lib/db';
import { createAlertsRepo } from '@/lib/db/alerts-repo';
import { hashSensitiveEntity, maskBankAccount, redactPiiText, scoreBatchRowDeterministic } from '@/lib/db/batch-scorer';
import { parseAlertsCsv } from '@/lib/db/csv-parser';
import { issueOpsSessionCookieValue, OPS_SESSION_COOKIE } from '@/lib/db/ops-session';
import type { UpsertAlertInput } from '@/shared/db-interfaces';

const legacyAccount = '8392';
const mockName = 'Tên thử nghiệm chưa gắn nhãn';

const legacyRow = {
  id: 'alert-legacy', verdict_id: 'verdict-legacy', typology: 'URGENCY_IMPERSONATION',
  risk_score: 91, risk_level: 'CRITICAL', amount_vnd: '1000000', masked_account: `***${legacyAccount}`,
  recipient_account_hash: 'a'.repeat(64), domain_normalized: 'khoang-lap.example',
  device_hash: null, account_age_days: null,
  pii_redacted_preview: `Đề nghị chuyển gấp cho ${mockName}, STK ${legacyAccount}`,
  signals_json: [{
    id: 'legacy-signal', layer: 'DETERMINISTIC', category: 'PSYCHOLOGY', severity: 'CRITICAL',
    title: mockName, evidence: `Địa chỉ không nhãn / STK ${legacyAccount}`, scoreDelta: 45,
  }],
  status: 'NEW', source: 'USER_REPORT', user_reported: true, created_at: '2026-11-25T16:00:00.000Z',
};

function inMemoryMode() {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
  vi.stubEnv('FINSHIELD_OPS_SESSION_SECRET', 'test-only-ops-session-secret-for-imports');
  resetServerReposCache();
}

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerReposCache();
});

describe('Ops alert privacy', () => {
  it('fully masks a one-digit account and all ambiguous legacy suffixes', async () => {
    const fetchRows: typeof fetch = async () => Response.json([legacyRow]);
    const repo = createAlertsRepo(createClient('https://test.example', 'test-key', {
      global: { fetch: fetchRows },
    }));
    const [alert] = await repo.listAlerts();
    expect(maskBankAccount('7')).toBe('***');
    expect(alert.maskedAccount).toBe('***');
    expect(JSON.stringify(alert)).not.toContain(legacyAccount);
    expect(JSON.stringify(alert)).not.toContain(mockName);
    expect(alert.signals[0]).toMatchObject({ category: 'PSYCHOLOGY', scoreDelta: 45 });
    expect(alert.domainNormalized).toBe('khoang-lap.example');
  });

  it('never retains input prose in batch score output', () => {
    const alert = scoreBatchRowDeterministic({
      text: `Shipper yêu cầu hủy gói hội viên cho ${mockName}, STK 7, mã Z9`,
      recipientAccount: '7', deviceId: 'Z9',
    }, []);
    expect(alert.maskedAccount).toBe('***');
    expect(alert.piiRedactedPreview).toBeTruthy();
    expect(alert.piiRedactedPreview).not.toContain(mockName);
    expect(alert.piiRedactedPreview).not.toMatch(/\b7\b|Z9/);
    expect(alert.signals[0].category).toBe('PSYCHOLOGY');
    expect(alert.riskScore).toBeGreaterThan(30);
    expect(redactPiiText('STK 8 3 9 2; mã Z-9; phí 1283920', ['8392', 'Z9'])).not.toMatch(/8 3 9 2|Z-9/);
  });

  it('ignores malformed legacy signal metadata and retains usable signals', async () => {
    const fetchRows: typeof fetch = async () => Response.json([{
      ...legacyRow,
      signals_json: [
        null,
        { ...legacyRow.signals_json[0], category: mockName, scoreDelta: legacyAccount },
        legacyRow.signals_json[0],
      ],
    }]);
    const repo = createAlertsRepo(createClient('https://test.example', 'test-key', {
      global: { fetch: fetchRows },
    }));
    const [alert] = await repo.listAlerts();
    expect(alert.signals).toHaveLength(1);
    expect(alert.signals[0]).toMatchObject({ category: 'PSYCHOLOGY', scoreDelta: 45 });
    expect(JSON.stringify(alert)).not.toContain(mockName);
  });

  it('omits account hashes if live database has no configured PII key', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://test.example');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-key');
    vi.stubEnv('FINSHIELD_OPS_SESSION_SECRET', 'separate-ops-test-signing-key');
    vi.stubEnv('FINSHIELD_HMAC_SECRET', 'change-me-to-a-random-32-char-secret');
    vi.stubEnv('PII_HASH_SALT', '');
    expect(hashSensitiveEntity('7')).toBeUndefined();
  });

  it('persists sanitized evidence and removes legacy text on Supabase writes', async () => {
    const { id, status, created_at, ...attributes } = legacyRow;
    let insertBody = {};
    const fetchRows: typeof fetch = async (url, options) => {
      if (options?.method !== 'POST') return Response.json(null);
      insertBody = JSON.parse(String(options.body));
      return Response.json({ ...attributes, ...insertBody, id, status, created_at });
    };
    const repo = createAlertsRepo(createClient('https://test.example', 'test-key', {
      global: { fetch: fetchRows },
    }));
    const scored: UpsertAlertInput = scoreBatchRowDeterministic({
      text: 'Shipper hủy gói hội viên', recipientAccount: '9999982007',
    }, []);
    await repo.upsertAlert({ ...scored,
      piiRedactedPreview: `${mockName} - ${legacyAccount}`,
      signals: scored.signals.map((signal) => ({ ...signal, evidence: mockName })),
    });
    expect(insertBody).toMatchObject({ masked_account: '••••2007' });
    expect(JSON.stringify(insertBody)).not.toContain(mockName);
    expect(JSON.stringify(insertBody)).not.toContain(legacyAccount);
  });

  it('keeps the safe synthetic seed while isolating guidance from other in-memory alert text', async () => {
    inMemoryMode();
    const repo = getServerRepos().alerts;
    const seed = await repo.getById('alert-seed-01');
    expect(seed?.maskedAccount).toBe('***8821');
    expect(seed?.signals[0].evidence).toContain('gói hội viên');
    const scored = scoreBatchRowDeterministic({ text: 'hủy gói hội viên' }, []);
    const saved = await repo.upsertAlert({
      ...scored, maskedAccount: `***${legacyAccount}`, piiRedactedPreview: mockName,
      signals: scored.signals.map((signal) => ({ ...signal, evidence: mockName })),
    });
    expect(saved.maskedAccount).toBe('***');
    expect(JSON.stringify(await repo.getById(saved.id))).not.toContain(mockName);
    expect(JSON.stringify(await repo.listAlerts())).not.toContain(legacyAccount);
  });
});

describe('Ops batch validation', () => {
  it('parses quoted comma groups and consistent space groups as whole VND', () => {
    const rows = parseAlertsCsv('text,amount_vnd\na,"1,000"\nb,15 000 000 VNĐ\nc,15\u202f000\u202f000đ');
    expect(rows.map((row) => row.amountVnd)).toEqual([1_000, 15_000_000, 15_000_000]);
  });

  it.each(['a,1,000', 'a,12 34', 'a,1  000', 'a,12. 000', 'a'])('rejects malformed row %s by physical record line', (row) => {
    const csv = `text,amount_vnd\r\n\r\n"first line\r\nsecond line",1\r\n${row}\r\n`;
    expect(() => parseAlertsCsv(csv)).toThrow(/dòng 5/);
  });

  it.each([
    ['text,not_a_column\na,b', 1],
    ['text,noi_dung\na,b', 1],
    ['text,account_age_days\na,2147483648', 2],
    ['text,amount_vnd\na,9007199254740992', 2],
    ['text,amount_vnd\na,1\n,2', 3],
    ['text,amount_vnd\na,1\n,,', 3],
  ])('rejects malformed columns or values in %j', (csv, line) => {
    expect(() => parseAlertsCsv(csv)).toThrow(new RegExp(`dòng ${line}`));
  });

  it.each([{ amountVnd: 1.5 }, { amountVnd: 9_007_199_254_740_992 }, { accountAgeDays: 2_147_483_648 }])(
    'rejects JSON batches with values the import cannot represent exactly: %j',
    async (numericField) => {
      inMemoryMode();
      const cookie = issueOpsSessionCookieValue({ mode: 'DEMO' });
      const response = await postAlerts(new Request('http://localhost/api/ops/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: `${OPS_SESSION_COOKIE}=${cookie}` },
        body: JSON.stringify({ rows: [{ text: 'Shipper yêu cầu hủy gói hội viên', ...numericField }] }),
      }));
      expect(response.status).toBe(400);
    },
  );
});
