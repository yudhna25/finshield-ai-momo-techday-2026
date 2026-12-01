import type { ApiCheckResponse } from '@/shared/types';

export interface SimoProposedSignalEnvelope {
  schemaVersion: 'finshield.interbank-signal.v1-draft';
  proposedFormat: true;
  liveInterbankIntegration: false;
  noticeVi: string;
  eventId: string;
  observedAt: string;
  assessment: {
    riskLevel: ApiCheckResponse['riskLevel'];
    riskScore: number;
    typology: ApiCheckResponse['typology'];
    recommendedAction: ApiCheckResponse['recommendedAction'];
    matchedPolicyIds: string[];
  };
  pseudonymizedEntities: {
    hashAlgorithm: 'HMAC-SHA256';
    recipientAccountHash: string;
    maskedAccount: string;
    bankBin?: string;
    domainNormalized?: string;
  };
  regulatoryContext: {
    referenceThresholdVnd: number;
    referenceCirculars: string[];
  };
}

export interface SimoFieldMappingRow {
  apiField: string;
  proposedSimoField: string;
  privacyRule: string;
  purposeVi: string;
}

export const SIMO_PROPOSED_DISCLAIMER_VI =
  'Định dạng đề xuất (SIMO-ready) | FinShield AI không tuyên bố đã tích hợp trực tiếp vào hệ thống SIMO của Ngân hàng Nhà nước hay hạ tầng liên ngân hàng thật.';

export const SIMO_FIELD_MAPPINGS: readonly SimoFieldMappingRow[] = [
  {
    apiField: 'riskLevel + riskScore',
    proposedSimoField: 'assessment.riskLevel / riskScore',
    privacyRule: 'Không chứa PII',
    purposeVi: 'Chuẩn hoá mức cảnh báo (SAFE → CRITICAL, 0–100) để ngân hàng/ví nhận quyết định hiển thị cảnh báo hay yêu cầu xác thực bổ sung.',
  },
  {
    apiField: 'typology',
    proposedSimoField: 'assessment.typology',
    privacyRule: 'Enum cố định',
    purposeVi: 'Phân loại thủ đoạn (mạo danh cơ quan, quishing APK, biên lai giả, cụm mule) phục vụ thống kê & đối chiếu chiến dịch.',
  },
  {
    apiField: 'matchedPolicyIds',
    proposedSimoField: 'assessment.matchedPolicyIds[]',
    privacyRule: 'Mã luật nội bộ',
    purposeVi: 'Truy vết chính xác luật phòng vệ xác định (do chuyên viên Ops duyệt) đã kích hoạt, đảm bảo khả năng kiểm toán.',
  },
  {
    apiField: 'HMAC entity (server-side)',
    proposedSimoField: 'pseudonymizedEntities.recipientAccountHash',
    privacyRule: 'Băm HMAC-SHA256 + che ••••XXXX',
    purposeVi: 'Cho phép đối chiếu chéo cụm tài khoản nghi gian lận giữa các tổ chức theo tinh thần Nghị định 13/2023 mà không trao đổi số tài khoản rõ.',
  },
];

/**
 * Tạo gói JSON minh hoạ (mô phỏng) thể hiện cách ánh xạ đầu ra của `POST /api/v1/shield/check`
 * sang định dạng đề xuất chia sẻ tín hiệu cảnh báo liên ngân hàng.
 */
export function buildSimoProposedEnvelopeExample(): SimoProposedSignalEnvelope {
  return {
    schemaVersion: 'finshield.interbank-signal.v1-draft',
    proposedFormat: true,
    liveInterbankIntegration: false,
    noticeVi: SIMO_PROPOSED_DISCLAIMER_VI,
    eventId: 'vrd-demo-8821a4f0',
    observedAt: '2026-11-27T08:30:00.000Z',
    assessment: {
      riskLevel: 'CRITICAL',
      riskScore: 95,
      typology: 'URGENCY_IMPERSONATION',
      recommendedAction: 'REQUIRE_GUARDIAN_COSIGN',
      matchedPolicyIds: ['base-pol-shipper'],
    },
    pseudonymizedEntities: {
      hashAlgorithm: 'HMAC-SHA256',
      recipientAccountHash: 'hmac_sha256_demo_7f8c2a91e4b0c53d8821',
      maskedAccount: '••••8821',
      bankBin: '970407',
      domainNormalized: 'tongdai-huygoi.example',
    },
    regulatoryContext: {
      referenceThresholdVnd: 10_000_000,
      referenceCirculars: ['QĐ 2345/QĐ-NHNN', 'Thông tư 17/2024/TT-NHNN', 'Nghị định 13/2023/NĐ-CP'],
    },
  };
}
