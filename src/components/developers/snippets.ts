import { DEMO_PRESETS } from '@/shared/mocks';

export interface PlaygroundPreset {
  id: 'quishing' | 'shipper-4m' | 'clean';
  label: string;
  badge: string;
  payloadJson: string;
}

function findDemoRequest(id: string) {
  return DEMO_PRESETS.find((p) => p.id === id)?.request;
}

export const DEVELOPER_PLAYGROUND_PRESETS: PlaygroundPreset[] = [
  {
    id: 'quishing',
    label: 'Quishing Link & VNeID APK',
    badge: 'BLOCK',
    payloadJson: JSON.stringify(
      findDemoRequest('quishing-qr') ?? {
        channel: 'QR_SCAN',
        url: 'https://bcavneid-capnhat.example/download/vneid-v3.apk',
        qrPayload: 'https://bcavneid-capnhat.example/download/vneid-v3.apk',
        text: 'Thông báo cập nhật định danh mức 2, quét QR cài file VNeID mới nhất.',
      },
      null,
      2,
    ),
  },
  {
    id: 'shipper-4m',
    label: 'Shipper / Hủy gói 4 triệu',
    badge: 'CRITICAL',
    payloadJson: JSON.stringify(
      findDemoRequest('shipper-4m-vneid') ?? {
        channel: 'TRANSFER',
        amountVnd: 15_000_000,
        recipientAccount: '9704070000008821',
        bankCode: '970407',
        isOnSuspiciousCall: true,
        url: 'https://tongdai-huygoi.example/xac-minh-huy',
        text: 'Anh vừa bấm nhầm đăng ký gói hội viên 4 triệu/tháng, chuyển 15 triệu xác minh gấp.',
      },
      null,
      2,
    ),
  },
  {
    id: 'clean',
    label: 'Giao dịch sạch 250k',
    badge: 'SAFE · <200ms',
    payloadJson: JSON.stringify(
      findDemoRequest('clean-lunch-250k') ?? {
        channel: 'TRANSFER',
        amountVnd: 250_000,
        recipientAccount: '9704360000001234',
        bankCode: '970436',
        isOnSuspiciousCall: false,
        text: 'Chuyển tiền ăn trưa bún bò Huế với trà đá hôm nay nhé.',
      },
      null,
      2,
    ),
  },
];

export interface GeneratedSnippets {
  curl: string;
  typescript: string;
  python: string;
}

function compactJsonOrRaw(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw));
  } catch {
    return raw.trim();
  }
}

export function buildApiSnippets(
  origin: string,
  apiKey: string,
  payloadJson: string,
): GeneratedSnippets {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const endpoint = `${cleanOrigin}/api/v1/shield/check`;
  const compact = compactJsonOrRaw(payloadJson);
  const singleQuoteSafe = compact.replace(/'/g, `'\\''`);

  const curl = `curl -X POST '${endpoint}' \\
  -H 'Content-Type: application/json' \\
  -H 'x-api-key: ${apiKey}' \\
  -d '${singleQuoteSafe}'`;

  const typescript = `const response = await fetch('${endpoint}', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': '${apiKey}',
  },
  body: JSON.stringify(${payloadJson.trim() || '{}'}),
});

const verdict = await response.json();
console.log(verdict.riskLevel, verdict.recommendedAction, verdict.matchedPolicyIds);`;

  const python = `import requests

response = requests.post(
    "${endpoint}",
    headers={
        "Content-Type": "application/json",
        "x-api-key": "${apiKey}",
    },
    data=${JSON.stringify(compact)},
    timeout=15,
)

print(response.status_code, response.headers.get("X-FinShield-Latency-Ms"))
print(response.json())`;

  return { curl, typescript, python };
}
