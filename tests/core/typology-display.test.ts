import { describe, expect, it } from 'vitest';
import { buildRiskSummary } from '@/app/api/shield/_lib/guardian';
import {
  MARKETPLACE_ADVICE_VI,
  MARKETPLACE_TYPOLOGY_LABEL_VI,
  adviceVi,
  isMarketplaceScam,
  typologyLabelVi,
} from '@/lib/typology-display';
import { SCAM_TYPOLOGY_LABELS_VI } from '@/shared/constants';
import type { ForensicsSignal } from '@/shared/types';

const signal = (id: string): ForensicsSignal => ({
  id, layer: 'DETERMINISTIC', category: 'PSYCHOLOGY', severity: 'CAUTION', title: id, evidence: '', scoreDelta: 15,
});

const marketplace = {
  riskLevel: 'CRITICAL' as const,
  typology: 'URGENCY_IMPERSONATION' as const,
  signals: [signal('psych-urgency'), signal('psych-marketplace-upfront')],
  plainAdviceVi: 'Dừng giao dịch. Liên hệ trực tiếp tổ chức qua kênh chính thức để xác minh.',
};

describe('typology display (Tier B2 marketplace)', () => {
  it('shows the marketplace label and advice when marketplace cues back an urgency verdict', () => {
    expect(isMarketplaceScam(marketplace)).toBe(true);
    expect(typologyLabelVi(marketplace)).toBe(MARKETPLACE_TYPOLOGY_LABEL_VI);
    expect(adviceVi(marketplace)).toBe(MARKETPLACE_ADVICE_VI);
  });

  it('keeps the shared label and advice without marketplace cues', () => {
    const shipper = { ...marketplace, signals: [signal('psych-urgency'), signal('psych-active-call')] };
    expect(typologyLabelVi(shipper)).toBe(SCAM_TYPOLOGY_LABELS_VI.URGENCY_IMPERSONATION);
    expect(adviceVi(shipper)).toBe(marketplace.plainAdviceVi);
  });

  it('keeps a more specific typology chosen by the model', () => {
    const investment = { ...marketplace, typology: 'INVESTMENT_TASK_SCAM' as const };
    expect(typologyLabelVi(investment)).toBe(SCAM_TYPOLOGY_LABELS_VI.INVESTMENT_TASK_SCAM);
  });

  it('never relabels a SAFE verdict', () => {
    expect(isMarketplaceScam({ ...marketplace, riskLevel: 'SAFE' })).toBe(false);
  });

  it('uses the marketplace label in the guardian summary', () => {
    const summary = buildRiskSummary({ riskScore: 95, riskLevel: 'CRITICAL', typology: 'URGENCY_IMPERSONATION',
      signals: marketplace.signals });
    expect(summary.split('\n')[0]).toBe(`95/100 — Rất nguy hiểm · ${MARKETPLACE_TYPOLOGY_LABEL_VI}`);
  });
});
