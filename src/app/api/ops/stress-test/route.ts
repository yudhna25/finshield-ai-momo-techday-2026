import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getServerRepos } from '@/lib/db';
import { hashSensitiveEntity } from '@/lib/db/batch-scorer';
import { emitOpsRealtimeEvent } from '@/lib/db/ops-events';
import { requireOpsSession } from '@/lib/db/ops-session';
import type { UpsertAlertInput } from '@/shared/db-interfaces';

export const dynamic = 'force-dynamic';

type DrillScenario = 'MULE_RING' | 'QUISHING_WAVE' | 'ATO_BURST';

function buildDrillAlerts(scenario: DrillScenario): UpsertAlertInput[] {
  const tag = crypto.randomUUID().slice(0, 4).toUpperCase();
  const muleSuffix = String(Math.floor(1000 + Math.random() * 8999));
  const muleHash = hashSensitiveEntity(`drill-mule-${tag}-${muleSuffix}`)!;
  const deviceHash = hashSensitiveEntity(`drill-dev-${tag}`)!;

  if (scenario === 'QUISHING_WAVE') {
    const dom = `m0mo-quatang-${tag.toLowerCase()}.example`;
    return [
      {
        verdictId: `drill-q1-${tag}`,
        typology: 'PHISHING_QR_URL',
        riskScore: 95,
        riskLevel: 'CRITICAL',
        amountVnd: 5_200_000,
        maskedAccount: `***${muleSuffix}`,
        recipientAccountHash: muleHash,
        domainNormalized: dom,
        deviceHash,
        accountAgeDays: 180,
        piiRedactedPreview: `[SIMULATED_DRILL] Quishing QR dán đè tại bãi xe dẫn về ${dom} (tài khoản ***${muleSuffix})`,
        signals: [
          {
            id: `sig-dr-q1-${tag}`,
            layer: 'DETERMINISTIC',
            category: 'URL_APK',
            severity: 'CRITICAL',
            title: 'Tên miền giả thương hiệu (Typosquatting)',
            evidence: `Domain ${dom} mạo danh ví điện tử.`,
            scoreDelta: 48,
            latencyMs: 9,
          },
        ],
        source: 'SIMULATED_DRILL',
        userReported: true,
      },
      {
        verdictId: `drill-q2-${tag}`,
        typology: 'PHISHING_QR_URL',
        riskScore: 92,
        riskLevel: 'CRITICAL',
        amountVnd: 3_800_000,
        maskedAccount: `***${muleSuffix}`,
        recipientAccountHash: muleHash,
        domainNormalized: dom,
        accountAgeDays: 180,
        piiRedactedPreview: `[SIMULATED_DRILL] Nạn nhân #2 quét QR nhận hoàn tiền giả mạo trỏ về ${dom}`,
        signals: [],
        source: 'SIMULATED_DRILL',
        userReported: false,
      },
      {
        verdictId: `drill-q3-${tag}`,
        typology: 'PHISHING_QR_URL',
        riskScore: 89,
        riskLevel: 'CRITICAL',
        amountVnd: 7_400_000,
        maskedAccount: `***${muleSuffix}`,
        recipientAccountHash: muleHash,
        domainNormalized: `qr-hoantien-${tag.toLowerCase()}.example`,
        deviceHash,
        accountAgeDays: 180,
        piiRedactedPreview: `[SIMULATED_DRILL] Nạn nhân #3 chuyển tiền sau khi quét QR giả, gom về STK ***${muleSuffix}`,
        signals: [],
        source: 'SIMULATED_DRILL',
        userReported: true,
      },
      {
        verdictId: `drill-q4-${tag}`,
        typology: 'MONEY_MULE_RING',
        riskScore: 90,
        riskLevel: 'CRITICAL',
        amountVnd: 11_000_000,
        maskedAccount: `***${muleSuffix}`,
        recipientAccountHash: muleHash,
        domainNormalized: dom,
        accountAgeDays: 180,
        piiRedactedPreview: `[SIMULATED_DRILL] Phát hiện gom dòng tiền Quishing tốc độ cao vào TK ngủ đông ***${muleSuffix}`,
        signals: [],
        source: 'SIMULATED_DRILL',
        userReported: false,
      },
    ];
  }

  if (scenario === 'ATO_BURST') {
    const dom = `bcavneid-capnhat-${tag.toLowerCase()}.example`;
    return [
      {
        verdictId: `drill-a1-${tag}`,
        typology: 'AUTHORITY_IMPERSONATION',
        riskScore: 97,
        riskLevel: 'CRITICAL',
        amountVnd: 34_000_000,
        maskedAccount: `***${muleSuffix}`,
        recipientAccountHash: muleHash,
        domainNormalized: dom,
        deviceHash,
        accountAgeDays: 215,
        piiRedactedPreview: `[SIMULATED_DRILL] Giả danh Công an ép cài file .apk từ ${dom} chiếm quyền điều khiển`,
        signals: [],
        source: 'SIMULATED_DRILL',
        userReported: true,
      },
      {
        verdictId: `drill-a2-${tag}`,
        typology: 'MONEY_MULE_RING',
        riskScore: 94,
        riskLevel: 'CRITICAL',
        amountVnd: 28_500_000,
        maskedAccount: `***${muleSuffix}`,
        recipientAccountHash: muleHash,
        domainNormalized: dom,
        deviceHash,
        accountAgeDays: 215,
        piiRedactedPreview: `[SIMULATED_DRILL] Giao dịch rút sạch số dư từ thiết bị lạ trỏ về TK ***${muleSuffix}`,
        signals: [],
        source: 'SIMULATED_DRILL',
        userReported: false,
      },
      {
        verdictId: `drill-a3-${tag}`,
        typology: 'AUTHORITY_IMPERSONATION',
        riskScore: 91,
        riskLevel: 'CRITICAL',
        amountVnd: 19_000_000,
        maskedAccount: `***${muleSuffix}`,
        recipientAccountHash: muleHash,
        domainNormalized: dom,
        accountAgeDays: 215,
        piiRedactedPreview: `[SIMULATED_DRILL] Cảnh báo ATO lặp lại nhắm vào người lớn tuổi cài dịch vụ công giả`,
        signals: [],
        source: 'SIMULATED_DRILL',
        userReported: true,
      },
      {
        verdictId: `drill-a4-${tag}`,
        typology: 'MONEY_MULE_RING',
        riskScore: 93,
        riskLevel: 'CRITICAL',
        amountVnd: 16_500_000,
        maskedAccount: `***${muleSuffix}`,
        recipientAccountHash: muleHash,
        deviceHash,
        accountAgeDays: 215,
        piiRedactedPreview: `[SIMULATED_DRILL] Chuyển tiếp dòng tiền qua tài khoản trung gian ***${muleSuffix}`,
        signals: [],
        source: 'SIMULATED_DRILL',
        userReported: false,
      },
    ];
  }

  // Default: MULE_RING (Dormant Money Mule Ring)
  const dom = `tongdai-huygoi-${tag.toLowerCase()}.example`;
  return [
    {
      verdictId: `drill-m1-${tag}`,
      typology: 'URGENCY_IMPERSONATION',
      riskScore: 96,
      riskLevel: 'CRITICAL',
      amountVnd: 18_000_000,
      maskedAccount: `***${muleSuffix}`,
      recipientAccountHash: muleHash,
      domainNormalized: dom,
      deviceHash,
      accountAgeDays: 162,
      piiRedactedPreview: `[SIMULATED_DRILL] Shipper báo bấm nhầm gói hội viên 4tr/tháng, giục chuyển 18tr vào TK ngủ đông ***${muleSuffix}`,
      signals: [
        {
          id: `sig-dr-m1-${tag}`,
          layer: 'DETERMINISTIC',
          category: 'MULE_GRAPH',
          severity: 'CRITICAL',
          title: 'Đột biến dòng tiền vào tài khoản ngủ đông 162 ngày',
          evidence: `4 giao dịch liên tiếp dồn về STK ***${muleSuffix}.`,
          scoreDelta: 45,
          latencyMs: 11,
        },
      ],
      source: 'SIMULATED_DRILL',
      userReported: true,
    },
    {
      verdictId: `drill-m2-${tag}`,
      typology: 'URGENCY_IMPERSONATION',
      riskScore: 93,
      riskLevel: 'CRITICAL',
      amountVnd: 14_500_000,
      maskedAccount: `***${muleSuffix}`,
      recipientAccountHash: muleHash,
      domainNormalized: dom,
      deviceHash,
      accountAgeDays: 162,
      piiRedactedPreview: `[SIMULATED_DRILL] Tổng đài giả hướng dẫn xác minh hủy cước 4tr tới STK ***${muleSuffix}`,
      signals: [],
      source: 'SIMULATED_DRILL',
      userReported: true,
    },
    {
      verdictId: `drill-m3-${tag}`,
      typology: 'AUTHORITY_IMPERSONATION',
      riskScore: 91,
      riskLevel: 'CRITICAL',
      amountVnd: 25_000_000,
      maskedAccount: `***${muleSuffix}`,
      recipientAccountHash: muleHash,
      domainNormalized: `vneid-xacminh-${tag.toLowerCase()}.example`,
      accountAgeDays: 162,
      piiRedactedPreview: `[SIMULATED_DRILL] Giả danh cán bộ yêu cầu chuyển vào TK tạm giữ ***${muleSuffix}`,
      signals: [],
      source: 'SIMULATED_DRILL',
      userReported: false,
    },
    {
      verdictId: `drill-m4-${tag}`,
      typology: 'MONEY_MULE_RING',
      riskScore: 89,
      riskLevel: 'CRITICAL',
      amountVnd: 9_200_000,
      maskedAccount: `***${muleSuffix}`,
      recipientAccountHash: muleHash,
      domainNormalized: dom,
      accountAgeDays: 162,
      piiRedactedPreview: `[SIMULATED_DRILL] Nạn nhân #4 báo cáo cùng TK thụ hưởng ***${muleSuffix} trong vòng 12 phút`,
      signals: [],
      source: 'SIMULATED_DRILL',
      userReported: false,
    },
  ];
}

export async function POST(request: Request) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth) return auth.errorResponse;

  let scenario: DrillScenario = 'MULE_RING';
  try {
    const body = (await request.json()) as { scenario?: string };
    if (body?.scenario === 'QUISHING_WAVE' || body?.scenario === 'ATO_BURST') {
      scenario = body.scenario;
    }
  } catch {
    // Allow empty body -> defaults to MULE_RING
  }

  try {
    const repos = getServerRepos();
    const batch = buildDrillAlerts(scenario);
    const created = [];
    for (const item of batch) {
      created.push(await repos.alerts.upsertAlert(item));
    }

    await repos.audit.append({
      actor: 'HUMAN_ANALYST',
      action: 'RUN_STRESS_DRILL',
      metadata: {
        scenario,
        injectedCount: created.length,
        analystName: auth.session.analystName,
        sessionId: auth.session.sid,
      },
    });

    emitOpsRealtimeEvent('alerts_changed');

    return NextResponse.json(
      {
        scenario,
        injectedCount: created.length,
        alerts: created,
      },
      { status: 201 },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to inject stress drill';
    return NextResponse.json({ error: 'DRILL_ERROR', message }, { status: 500 });
  }
}
