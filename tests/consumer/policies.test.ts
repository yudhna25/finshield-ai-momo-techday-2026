import { describe, it, expect } from 'vitest';
import { listActivePolicySummaries } from '@/app/api/shield/_lib/policies';
import { GET } from '@/app/api/shield/policies/active/route';
import { describeMatchedPolicies, findNewPolicies, UNKNOWN_POLICY_NAME } from '@/components/shield/policy-names';
import { createInMemoryRepos } from '@/shared/in-memory-repos';
import { getMockVerdict, DEMO_PRESETS } from '@/shared/mocks';
import type { PolicyRuleAST } from '@/shared/types';

describe('GET /api/shield/policies/active', () => {
  it('returns the active rules with readable names and no detection conditions', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    const body = await res.json();
    expect(body.count).toBe(body.rules.length);
    expect(body.count).toBeGreaterThanOrEqual(4);
    const shipper = body.rules.find((r: { id: string }) => r.id === 'base-pol-shipper');
    expect(shipper.name).toBe('Yêu cầu Người thân đồng duyệt khi dọa hủy gói hội viên');

    const raw = JSON.stringify(body);
    expect(raw).not.toContain('conditions');
    expect(raw).not.toContain('keywords');
    expect(raw).not.toContain('accountHashes');
  });

  it('leaves out revoked and expired rules', async () => {
    const repos = createInMemoryRepos();
    const now = new Date('2026-12-01T10:00:00Z');
    const draft = (id: string, expiresAt: string | null): PolicyRuleAST => ({
      id,
      code: id.toUpperCase(),
      name: `Luật ${id}`,
      description: 'Luật thử nghiệm',
      effect: 'WARN',
      conditions: { keywords: ['tài khoản xác minh'] },
      status: 'DRAFT_BY_AI',
      createdByAgent: true,
      expiresAt,
      createdAt: '2026-12-01T09:00:00Z',
    });
    await repos.policies.saveDraft(draft('pol-draft-only', null));
    const before = await listActivePolicySummaries(repos.policies, now);
    expect(before.rules.some((r) => r.id === 'pol-draft-only')).toBe(false);

    const result = await listActivePolicySummaries(
      {
        listActivePolicies: async () => [
          { ...draft('pol-live', '2026-12-01T12:00:00Z'), status: 'ACTIVE' },
          { ...draft('pol-newest', null), status: 'ACTIVE', createdAt: '2026-12-01T09:30:00Z' },
        ],
      },
      now,
    );
    expect(result.rules.map((r) => r.id)).toEqual(['pol-newest', 'pol-live']); // mới nhất lên đầu
  });
});

describe('Realtime policy banner', () => {
  it('announces only rules that appear after the page has loaded', () => {
    const base = [{ id: 'base-pol-apk' }, { id: 'base-pol-shipper' }];
    expect(findNewPolicies(null, base)).toEqual([]); // lần tải đầu: không thông báo
    const seen = new Set(base.map((r) => r.id));
    expect(findNewPolicies(seen, base)).toEqual([]);
    expect(findNewPolicies(seen, [...base, { id: 'pol-ops-new' }])).toEqual([{ id: 'pol-ops-new' }]);
    expect(findNewPolicies(seen, [{ id: 'base-pol-apk' }])).toEqual([]); // luật bị thu hồi: không thông báo
  });
});

describe('Matched policy names on the verdict card', () => {
  it('turns rule ids into names and never shows a raw id', () => {
    const rules = [{ id: 'base-pol-shipper', name: 'Yêu cầu Người thân đồng duyệt khi dọa hủy gói hội viên' }];
    const verdict = getMockVerdict(DEMO_PRESETS[0].request);
    expect(describeMatchedPolicies(verdict.matchedPolicyIds, rules)).toEqual([
      { id: 'base-pol-shipper', name: 'Yêu cầu Người thân đồng duyệt khi dọa hủy gói hội viên', known: true },
    ]);
    expect(describeMatchedPolicies(['pol-draft-x1y2', 'pol-draft-x1y2'], rules)).toEqual([
      { id: 'pol-draft-x1y2', name: UNKNOWN_POLICY_NAME, known: false },
    ]);
  });
});
