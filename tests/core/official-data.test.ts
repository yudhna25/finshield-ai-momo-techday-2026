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
  const todayIso = new Date().toISOString().slice(0, 10);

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
      expect(parsed.accountNumber).toMatch(/^\d+$/);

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
});
