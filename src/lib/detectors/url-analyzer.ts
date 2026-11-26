import { domainToUnicode } from 'node:url';
import type { ForensicsSignal } from '@/shared/types';

const officialDomains = {
  momo: ['momo.vn'],
  vneid: ['vneid.gov.vn'],
  dichvucong: ['dichvucong.gov.vn'],
  vietcombank: ['vietcombank.com.vn'],
  techcombank: ['techcombank.com', 'techcombank.com.vn'],
  bidv: ['bidv.com.vn'],
  agribank: ['agribank.com.vn'],
  mbbank: ['mbbank.com.vn'],
  vpbank: ['vpbank.com.vn'],
  zalopay: ['zalopay.vn'],
};

const riskyTlds = new Set(['xyz', 'top', 'click', 'zip', 'mov', 'icu']);
const shorteners = new Set(['bit.ly', 'tinyurl.com', 't.co', 'is.gd', 'cutt.ly', 's.id', 'shorturl.at']);
const lookalikes: Readonly<Record<string, string>> = {
  '0': 'o', '1': 'l', 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p',
  'с': 'c', 'х': 'x', 'і': 'i', 'ѕ': 's', 'м': 'm',
};

function normalizeLabel(label: string): string {
  return label.normalize('NFKD').replace(/\p{M}/gu, '').replace(/rn/g, 'm')
    .replace(/[01аеорсхісѕм]/gu, (character) => lookalikes[character] ?? character);
}

function editDistance(left: string, right: string): number {
  let row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (const [index, character] of [...left].entries()) {
    const next = [index + 1];
    for (const [column, target] of [...right].entries()) {
      next.push(Math.min(next[column] + 1, row[column + 1] + 1, row[column] + Number(character !== target)));
    }
    row = next;
  }
  return row[right.length];
}

function resemblesBrand(host: string): boolean {
  const brands = Object.entries(officialDomains);
  if (brands.some(([, domains]) => domains.some((domain) => host === domain || host.endsWith('.' + domain)))) {
    return false;
  }

  const labels = domainToUnicode(host).split('.').slice(0, -1).map(normalizeLabel);
  return brands.some(([brand]) => labels.some((label) => {
    if (label.includes(brand)) return true;
    return label.split('-').some((part) => {
      const limit = brand.length >= 6 ? 2 : 1;
      return Math.abs(part.length - brand.length) <= limit && editDistance(part, brand) <= limit;
    });
  }));
}

function hasApkPath(url: URL): boolean {
  let path = url.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    // The literal path can still contain an APK filename.
  }
  return /\.apk(?:$|[\/;])/i.test(path);
}

export function analyzeUrls(inputs: { text?: string; url?: string; qrUrl?: string }): {
  normalizedDomains: string[];
  signals: ForensicsSignal[];
} {
  const urls: string[] = inputs.text?.match(/https?:\/\/[^\s<>"'`]+/gi) ?? [];
  urls.push(inputs.url ?? '', inputs.qrUrl ?? '');
  const domains = new Set<string>();
  const signals = new Map<string, ForensicsSignal>();

  for (const raw of urls) {
    const candidate = raw.trim().replace(/[)\]},.!?…]+$/u, '');
    if (!/^https?:\/\//i.test(candidate) || !URL.canParse(candidate)) continue;
    const url = new URL(candidate);
    const host = url.hostname.replace(/\.$/, '');
    function flag(kind: string, severity: ForensicsSignal['severity'], title: string, scoreDelta: number) {
      const id = 'url-' + kind + ':' + host;
      signals.set(id, { id, layer: 'DETERMINISTIC', category: 'URL_APK', severity, title, evidence: host, scoreDelta });
    }

    if (hasApkPath(url)) flag('apk', 'CRITICAL', 'Liên kết tải tệp APK', 65);
    if (domains.has(host)) continue;
    domains.add(host);

    if (resemblesBrand(host)) flag('brand', 'HIGH', 'Tên miền có dấu hiệu giả mạo thương hiệu', 30);
    if (riskyTlds.has(host.split('.').pop() ?? '')) flag('tld', 'CAUTION', 'Đuôi tên miền cần kiểm tra thêm', 10);
    if (shorteners.has(host)) flag('shortener', 'CAUTION', 'Liên kết rút gọn che tên miền đích', 10);
  }

  return { normalizedDomains: [...domains], signals: [...signals.values()] };
}
