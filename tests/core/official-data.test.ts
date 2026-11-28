import { describe, expect, it } from 'vitest';
import officialContactsRaw from '../../data/official-contacts.json';
import charityAccountsRaw from '../../data/charity-official-accounts.json';
import {
  CharityAccountSchema,
  OfficialContactSchema,
  getBankContact,
  getCharityAccounts,
  getContacts,
} from '@/lib/official-data';

const DISALLOWED_NEWS_DOMAINS = [
  'vnexpress.net',
  'tuoitre.vn',
  'thanhnien.vn',
  'dantri.com.vn',
  'vtcnews.vn',
  'lsvn.vn',
  'luatminhkhue.vn',
  'laodong.vn',
  'nhandan.vn',
  'vietnamnet.vn',
  'baomoi.com',
  'thuvienphapluat.vn',
  'wikipedia.org',
  'dienmayxanh.com',
  'thegioididong.com',
  'fptshop.com.vn',
];

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function assertValidSourceUrl(sourceUrl: string) {
  expect(sourceUrl.startsWith('https://')).toBe(true);
  const host = new URL(sourceUrl).hostname.toLowerCase();
  for (const blocked of DISALLOWED_NEWS_DOMAINS) {
    expect(host === blocked || host.endsWith(`.${blocked}`)).toBe(false);
  }
}

describe('official-data sourced registries', () => {
  // Checked dates are recorded in GMT+7 (Asia/Ho_Chi_Minh), matching team/contest timezone.
  const todayIso = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

  it('validates every entry in data/official-contacts.json', () => {
    expect(Array.isArray(officialContactsRaw)).toBe(true);
    expect(officialContactsRaw.length).toBeGreaterThanOrEqual(17);

    const ids = new Set<string>();
    for (const raw of officialContactsRaw) {
      const parsed = OfficialContactSchema.parse(raw);
      expect(ids.has(parsed.id)).toBe(false);
      ids.add(parsed.id);

      assertValidSourceUrl(parsed.sourceUrl);
      expect(isValidIsoDate(parsed.checkedAt)).toBe(true);
      expect(parsed.checkedAt <= todayIso).toBe(true);
      expect(Boolean(parsed.phone || parsed.url)).toBe(true);
      if (parsed.url) {
        expect(parsed.url.startsWith('https://')).toBe(true);
      }
    }
  });

  it('validates every entry in data/charity-official-accounts.json', () => {
    expect(Array.isArray(charityAccountsRaw)).toBe(true);
    expect(charityAccountsRaw.length).toBeGreaterThanOrEqual(10);

    const ids = new Set<string>();
    const bankAccountPairs = new Set<string>();
    for (const raw of charityAccountsRaw) {
      const parsed = CharityAccountSchema.parse(raw);
      expect(ids.has(parsed.id)).toBe(false);
      ids.add(parsed.id);

      assertValidSourceUrl(parsed.sourceUrl);
      expect(isValidIsoDate(parsed.checkedAt)).toBe(true);
      expect(parsed.checkedAt <= todayIso).toBe(true);
      if (parsed.campaignEndsAt) {
        expect(isValidIsoDate(parsed.campaignEndsAt)).toBe(true);
      }

      expect(parsed.bankBin).toMatch(/^\d{6}$/);
      expect(parsed.accountNumber).toMatch(/^[A-Za-z0-9]+$/);

      const pairKey = `${parsed.bankBin}:${parsed.accountNumber}`;
      expect(bankAccountPairs.has(pairKey)).toBe(false);
      bankAccountPairs.add(pairKey);
    }
  });

  it('covers the 10 major banks, main e-wallets, police 113 and state report portals', () => {
    const requiredBanks = [
      'vietcombank',
      'vietinbank',
      'bidv',
      'agribank',
      'techcombank',
      'mb',
      'acb',
      'vpbank',
      'sacombank',
      'tpbank',
    ];
    for (const bankId of requiredBanks) {
      const contact = getBankContact(bankId);
      expect(contact).toBeDefined();
      expect(contact?.kind).toBe('BANK');
      expect(contact?.phone).toBeTruthy();
    }

    // Lookup also supports NAPAS BINs and display names
    expect(getBankContact('970436')?.id).toBe('vietcombank');
    expect(getBankContact('970422')?.id).toBe('mb');
    expect(getBankContact('Techcombank')?.id).toBe('techcombank');
    expect(getBankContact('momo')).toBeUndefined();
    expect(getBankContact('non-existent-bank')).toBeUndefined();

    const wallets = getContacts('WALLET');
    expect(wallets.map((w) => w.id)).toEqual(
      expect.arrayContaining(['momo', 'zalopay', 'vnpay', 'shopeepay', 'viettelmoney']),
    );
    for (const wallet of wallets) {
      expect(wallet.phone).toBeTruthy();
    }

    const police = getContacts('POLICE');
    expect(police.some((p) => p.phone === '113')).toBe(true);

    const portals = getContacts('REPORT_PORTAL');
    expect(portals.length).toBeGreaterThanOrEqual(2);
    expect(getContacts().length).toBe(
      getContacts('BANK').length + wallets.length + police.length + portals.length,
    );
  });

  it('provides official charity accounts for both MTTQ and Red Cross with active and expired campaigns', () => {
    const accounts = getCharityAccounts();
    const orgs = accounts.map((a) => a.organization);
    expect(orgs.some((o) => o.includes('Mặt trận Tổ quốc'))).toBe(true);
    expect(orgs.some((o) => o.includes('Chữ thập đỏ'))).toBe(true);
    expect(accounts.some((a) => !a.campaignEndsAt)).toBe(true);
    expect(accounts.some((a) => Boolean(a.campaignEndsAt))).toBe(true);
  });

  it('accepts ASCII alphanumeric accountNumber and rejects spaces, hyphens, dots, or accented letters', () => {
    const base = {
      id: 'sample-charity',
      organization: 'Tổ chức mẫu',
      campaign: 'Chiến dịch mẫu',
      bankBin: '970436',
      bankName: 'Vietcombank',
      accountName: 'Tài khoản mẫu',
      sourceUrl: 'https://redcross.org.vn/ung-ho',
      checkedAt: '2026-11-29',
    };

    for (const validAccount of ['H2025', 'CT1111', '111602391111', 'ab12CD']) {
      const parsed = CharityAccountSchema.safeParse({ ...base, accountNumber: validAccount });
      expect(parsed.success, `Expected ${validAccount} to be accepted`).toBe(true);
    }

    for (const invalidAccount of ['', 'H 2025', '0011 001932418', '0011-001932418', '0011.00.1932418', 'H2025Đ', 'Á123']) {
      const parsed = CharityAccountSchema.safeParse({ ...base, accountNumber: invalidAccount });
      expect(parsed.success, `Expected ${invalidAccount} to be rejected`).toBe(false);
    }
  });

  it('includes alphanumeric H2025 and CT1111 and omits campaignEndsAt on reusable multi-campaign accounts', () => {
    const accounts = getCharityAccounts();

    const h2025 = accounts.find((a) => a.bankBin === '970436' && a.accountNumber === 'H2025');
    expect(h2025).toBeDefined();
    expect(h2025?.campaign).toContain('Chung tay vượt lũ');
    expect(h2025?.campaignEndsAt).toBeUndefined();

    const ct1111 = accounts.find((a) => a.bankBin === '970415' && a.accountNumber === 'CT1111');
    expect(ct1111).toBeDefined();
    expect(ct1111?.campaignEndsAt).toBe('2024-12-08');

    const mb2022 = accounts.find((a) => a.bankBin === '970422' && a.accountNumber === '2022');
    expect(mb2022).toBeDefined();
    expect(mb2022?.campaignEndsAt).toBeUndefined();
    expect(mb2022?.note).toBeTruthy();

    const mttqMb2025 = accounts.find((a) => a.bankBin === '970422' && a.accountNumber === '2025');
    expect(mttqMb2025).toBeDefined();
    expect(mttqMb2025?.campaignEndsAt).toBeUndefined();
    expect(mttqMb2025?.note).toBeTruthy();

    const qvnAccounts = accounts.filter((a) => a.id.startsWith('mttq-qvn-'));
    expect(qvnAccounts).toHaveLength(5);
    for (const qvn of qvnAccounts) {
      expect(qvn.campaignEndsAt).toBeUndefined();
      expect(qvn.note).toBeTruthy();
      expect(qvn.note).not.toMatch(/2026|Tháng cao điểm/i);
      expect(qvn.sourceUrl).toBe(
        'https://m.mattran.org.vn/hoat-dong/thong-bao-ve-viec-dung-tiep-nhan-ung-ho-quy-ca-nuoc-chung-tay-xoa-nha-tam-nha-dot-nat-cho-ho-ngheo-ho-can-ngheo-65028.html',
      );
    }
  });
});
