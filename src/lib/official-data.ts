import { z } from 'zod';
import officialContactsRaw from '../../data/official-contacts.json';
import charityAccountsRaw from '../../data/charity-official-accounts.json';
import napasBinsRaw from '../../data/napas-bins.json';

const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be ISO YYYY-MM-DD');
const HttpsUrlSchema = z.string().url().refine((u) => u.startsWith('https://'), {
  message: 'sourceUrl/url must use https://',
});

export const OfficialContactKindSchema = z.enum(['BANK', 'WALLET', 'POLICE', 'REPORT_PORTAL']);

export const OfficialContactSchema = z.object({
  id: z.string().min(1),
  kind: OfficialContactKindSchema,
  name: z.string().min(1),
  phone: z.string().min(1).optional(),
  url: HttpsUrlSchema.optional(),
  note: z.string().min(1).optional(),
  sourceUrl: HttpsUrlSchema,
  checkedAt: IsoDateSchema,
});

export const CharityAccountSchema = z.object({
  id: z.string().min(1),
  organization: z.string().min(1),
  campaign: z.string().min(1),
  bankBin: z.string().regex(/^\d{6}$/, 'bankBin must be 6 digits'),
  bankName: z.string().min(1),
  accountNumber: z
    .string()
    .regex(/^[A-Za-z0-9]+$/, 'accountNumber must contain ASCII letters and digits only'),
  accountName: z.string().min(1),
  campaignEndsAt: IsoDateSchema.optional(),
  note: z.string().min(1).optional(),
  sourceUrl: HttpsUrlSchema,
  checkedAt: IsoDateSchema,
});

export type OfficialContact = z.infer<typeof OfficialContactSchema>;
export type CharityAccount = z.infer<typeof CharityAccountSchema>;

const officialContacts: readonly OfficialContact[] = z.array(OfficialContactSchema).parse(officialContactsRaw);
const charityAccounts: readonly CharityAccount[] = z.array(CharityAccountSchema).parse(charityAccountsRaw);
const napasBins: Readonly<Record<string, string>> = napasBinsRaw;

const BANK_ALIASES: Readonly<Record<string, string>> = {
  vcb: 'vietcombank',
  ctg: 'vietinbank',
  tcb: 'techcombank',
  mbbank: 'mb',
  'mb bank': 'mb',
  vpb: 'vpbank',
  stb: 'sacombank',
  tpb: 'tpbank',
};

/** Return sourced official contacts, optionally filtered by kind. */
export function getContacts(kind?: OfficialContact['kind']): OfficialContact[] {
  const list = kind ? officialContacts.filter((contact) => contact.kind === kind) : officialContacts;
  return list.map((contact) => ({ ...contact }));
}

/** Look up an official bank contact by id, display name, common alias, or 6-digit NAPAS BIN. */
export function getBankContact(bankId: string): OfficialContact | undefined {
  const normalized = bankId.trim().toLowerCase();
  if (!normalized) return undefined;

  const binResolvedName = napasBins[normalized]?.toLowerCase();
  const aliasResolvedId = BANK_ALIASES[normalized];

  const found = officialContacts.find((contact) => {
    if (contact.kind !== 'BANK') return false;
    const idLower = contact.id.toLowerCase();
    const nameLower = contact.name.toLowerCase();
    return (
      idLower === normalized ||
      nameLower === normalized ||
      (aliasResolvedId !== undefined && idLower === aliasResolvedId) ||
      (binResolvedName !== undefined && nameLower === binResolvedName)
    );
  });

  return found ? { ...found } : undefined;
}

/** Return sourced official charity accounts for donation verification. */
export function getCharityAccounts(): CharityAccount[] {
  return charityAccounts.map((account) => ({ ...account }));
}
