import { getCharityAccounts, type CharityAccount } from '@/lib/official-data';
import type { ForensicsSignal, ScamTypology } from '@/shared/types';

/**
 * Kiểm tra lời kêu gọi quyên góp (spec §5.5): đối chiếu số tài khoản với danh sách chính thức
 * (`data/charity-official-accounts.json`), nhận tên tổ chức được nhắc tới và soi các dấu hiệu.
 * Module thuần (không dùng API của Node) để màn kết quả đọc lại được tín hiệu ở trình duyệt.
 */

export type CharityRedFlag =
  | 'PERSONAL_ACCOUNT_AS_FUND'
  | 'NAME_MISMATCH'
  | 'URGENCY'
  | 'MULTI_ACCOUNT'
  | 'OTP_OR_LINK'
  | 'NO_DISCLOSURE';

export type CharityMatch = {
  status: 'MATCH_ACTIVE' | 'MATCH_EXPIRED' | 'IMPERSONATION' | 'NOT_LISTED';
  account?: CharityAccount;
  redFlags: string[];
};

export interface CharityCheckInput {
  text?: string;
  bankBin?: string;
  accountNumber?: string;
  recipientName?: string;
}

/** Mọi tín hiệu quyên góp trong verdict đều bắt đầu bằng tiền tố này. */
export const CHARITY_SIGNAL_PREFIX = 'charity-';

const RED_FLAG_ORDER: CharityRedFlag[] = [
  'PERSONAL_ACCOUNT_AS_FUND', 'NAME_MISMATCH', 'URGENCY', 'MULTI_ACCOUNT', 'OTP_OR_LINK', 'NO_DISCLOSURE',
];

/** Bỏ khoảng trắng, dấu chấm, gạch; viết hoa để so không phân biệt hoa/thường. */
export function normalizeCharityAccount(value?: string): string {
  return (value ?? '').normalize('NFKC').replace(/[\s._\-‐-―]+/gu, '').toUpperCase();
}

/** Chữ thường, bỏ dấu tiếng Việt, gộp khoảng trắng. */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/\s+/g, ' ').trim();
}

const ABBREVIATIONS: ReadonlyArray<[RegExp, string]> = [
  [/\b(?:ub)?mttq(?:vn)?\b/g, 'mat tran to quoc'],
  [/\bhctd(?:vn)?\b/g, 'hoi chu thap do'],
  [/\bubtw\b/g, 'uy ban trung uong'],
  [/\btw\b/g, 'trung uong'],
  [/\bvn\b/g, 'viet nam'],
];

/** Bỏ dấu, tách ký tự lạ thành khoảng trắng và mở các chữ viết tắt hay gặp (MTTQ, TW, VN…). */
function foldWords(text: string): string {
  let out = fold(text).replace(/[^a-z0-9]+/g, ' ');
  for (const [pattern, expanded] of ABBREVIATIONS) out = out.replace(pattern, expanded);
  return out.replace(/\s+/g, ' ').trim();
}

function vietnamToday(now: Date): string {
  return new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function formatDateVi(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : isoDate;
}

function isExpired(account: CharityAccount, now: Date): boolean {
  return Boolean(account.campaignEndsAt && vietnamToday(now) > account.campaignEndsAt);
}

/** Các cách viết tên của một tổ chức: tên đầy đủ, phần trong ngoặc, tên tài khoản, mỗi đoạn tách bởi gạch. */
function nameForms(account: CharityAccount): string[] {
  const inside = [...account.organization.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]);
  const raw = [account.organization.replace(/\([^)]*\)/g, ' '), ...inside, account.accountName];
  const parts = raw.flatMap((name) => [name, ...name.split(/\s[-–—:]\s|\s*[,;]\s*/u)]);
  return [...new Set(parts.map(foldWords).filter((name) => name.length >= 4))];
}

/** Tên ngắn để nhận ra trong lời kêu gọi: bỏ "Ủy ban Trung ương", "Trung ương", "Việt Nam" ở đầu/cuối. */
function mentionKeys(account: CharityAccount): string[] {
  const keys = new Set<string>();
  for (const form of nameForms(account)) {
    let key = form;
    for (let i = 0; i < 3; i++) {
      key = key.replace(/^(?:uy ban )?trung uong /, '').replace(/ (?:trung uong|viet nam)$/, '');
    }
    if (key.length >= 8) keys.add(key);
    // "Hội Chữ thập đỏ" → "chữ thập đỏ"; chỉ khi phần còn lại đủ đặc trưng (≥ 3 từ).
    const withoutHoi = key.replace(/^hoi /, '');
    if (withoutHoi !== key && withoutHoi.split(' ').length >= 3) keys.add(withoutHoi);
  }
  return [...keys];
}

function organizationKey(account: CharityAccount): string {
  return foldWords(account.organization.replace(/\([^)]*\)/g, ' '));
}

/** Tài khoản đầu tiên (trong danh sách) của tổ chức được nhắc tên trong lời kêu gọi. */
export function namedCharityOrganization(text: string | undefined, list: CharityAccount[]): CharityAccount | undefined {
  if (!text?.trim()) return undefined;
  const haystack = ` ${foldWords(text)} `;
  return list.find((account) => mentionKeys(account).some((key) => haystack.includes(` ${key} `)));
}

const LABELED_ACCOUNT = /(?:\bstk\b|\bso tk\b|\bso tai khoan\b|\btai khoan(?: so| nhan| ung ho)?\b|\btk\b)\s*(?:la\s+)?[:\-]?\s*([a-z]*\d[a-z0-9]*(?:[ .\-](?=\d)\d+)*)/g;
const DIGIT_RUN = /(?<![\p{L}\p{N}])\+?\d(?:\d|[ .\-](?=\d))*(?![\p{L}\p{N}])/gu;

function looksLikeAccountRun(raw: string, after: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 19) return false;
  if (/^(?:84|0)(?:[35789]\d{8}|2\d{9})$/.test(digits)) return false; // số điện thoại
  if (/^1[89]00\d{4,6}$/.test(digits)) return false; // tổng đài
  if (/^\d{1,3}(?:\.\d{3})+$/.test(raw) || /^\d{1,3}(?: \d{3})+$/.test(raw) && /^\s*(?:d|dong|vnd|k)\b/.test(after)) return false;
  if (/^\s*(?:d|dong|vnd|vnđ|nghin|ngan|trieu|tr|ty)\b/.test(after)) return false; // số tiền
  if (/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(raw)) return false; // ngày tháng
  return true;
}

/** Số tài khoản trong lời kêu gọi: số đứng sau "STK/số tài khoản", hoặc dãy số dài không phải SĐT, tiền, ngày. */
function extractTextAccounts(text?: string): string[] {
  if (!text?.trim()) return [];
  const folded = fold(text);
  const found: string[] = [];
  for (const match of folded.matchAll(LABELED_ACCOUNT)) {
    const account = normalizeCharityAccount(match[1]);
    if (account.length >= 4) found.push(account);
  }
  for (const match of folded.matchAll(DIGIT_RUN)) {
    const raw = match[0].replace(/^\+/, '');
    const after = folded.slice((match.index ?? 0) + match[0].length, (match.index ?? 0) + match[0].length + 8);
    if (looksLikeAccountRun(raw, after)) found.push(normalizeCharityAccount(raw));
  }
  return [...new Set(found)];
}

const RECIPIENT_LABEL = /(?:[Cc]hủ (?:tài khoản|TK|tk)|CTK|[Tt]ên (?:tài khoản|TK|tk|người nhận)|[Nn]gười (?:nhận|thụ hưởng))\s*(?:là\s+)?[:：\-]?\s*/gu;
const PERSONAL_NAME = /^\p{Lu}[\p{L}]*(?:\s+\p{Lu}[\p{L}]*){1,5}/u;

function extractRecipientName(text?: string): string | undefined {
  if (!text) return undefined;
  for (const match of text.normalize('NFC').matchAll(RECIPIENT_LABEL)) {
    const rest = text.normalize('NFC').slice((match.index ?? 0) + match[0].length);
    const name = rest.match(PERSONAL_NAME)?.[0];
    if (name) return name;
  }
  return undefined;
}

const ORG_PREFIXES = [
  'quy', 'hoi', 'chua', 'nhom', 'clb', 'htx', 'ubnd', 'mttq', 'cty', 'cong ty', 'to chuc', 'trung tam', 'trung uong',
  'uy ban', 'mat tran', 'giao xu', 'nha tho', 'benh vien', 'cau lac bo', 'ban van dong', 'ban cuu tro', 'ban quan ly',
  'ban dai dien', 'doan thanh nien', 'truong thpt', 'truong thcs', 'truong tieu hoc', 'truong mam non',
  'truong dai hoc', 'mai am', 'tu thien', 'thien nguyen',
];
const ORG_ANYWHERE = ['tnhh', 'mat tran', 'ubnd', 'chu thap do', 'cuu tro', 'tu thien', 'thien nguyen', 'foundation', 'charity'];

/** Tên người (2–5 từ, không có chữ kiểu "Quỹ", "Hội", "Ủy ban", "Công ty"…). */
function looksPersonal(name: string): boolean {
  const words = foldWords(name);
  const tokens = words.split(' ').filter(Boolean);
  if (tokens.length < 2 || tokens.length > 5 || tokens.some((t) => /\d/.test(t))) return false;
  const padded = ` ${words} `;
  return !ORG_PREFIXES.some((prefix) => padded.startsWith(` ${prefix} `))
    && !ORG_ANYWHERE.some((word) => padded.includes(` ${word} `));
}

function bigrams(words: string): Set<string> {
  const tokens = words.split(' ').filter(Boolean);
  return new Set(tokens.slice(1).map((token, i) => `${tokens[i]} ${token}`));
}

/** Tên người nhận có giống một trong các cách viết tên của tổ chức không. */
function resembles(name: string, references: CharityAccount[]): boolean {
  const candidate = foldWords(name);
  const pairs = bigrams(candidate);
  return references.some((reference) => nameForms(reference).some((form) => {
    if (candidate.length >= 4 && (form.includes(candidate) || candidate.includes(form))) return true;
    let shared = 0;
    for (const pair of bigrams(form)) if (pairs.has(pair)) shared++;
    return shared >= 2;
  }));
}

const FUND_CLAIM = /(?<![\p{L}])(?:quỹ|tổ chức từ thiện|mặt trận|ban vận động|ban cứu trợ|hội chữ thập đỏ|hội từ thiện|hội bảo trợ|trung tâm bảo trợ|mái ấm)(?![\p{L}])/u;
const PERSONAL_ACCOUNT_PHRASE = /(?:tài khoản|stk|tk) (?:cá nhân|riêng)/u;
const URGENCY = /(?:chuyển|ủng hộ|gửi|quyên góp|giúp|cứu)(?:\s+[\p{L}\p{N}]+){0,4}?\s+(?:gấp|ngay|liền)(?![\p{L}])|cần gấp|gấp lắm|rất gấp|khẩn thiết|nguy kịch|không qua khỏi|chỉ còn (?:\d+|vài|một|hai|ba) (?:giờ|tiếng|ngày)|trong (?:hôm nay|tối nay|đêm nay)|kẻo không kịp|không kịp nữa|từng giờ|từng phút|đừng chần chừ|xin hãy cứu|cứu lấy|van xin|cầu xin/u;
const MULTI_ACCOUNT_PHRASE = /(?:nhiều|các|hai|ba|2|3) (?:tài khoản|stk|số tài khoản)|(?:tài khoản|stk) (?:phụ|khác|thứ hai|dự phòng)|chia (?:nhỏ|ra)[^.!?\n]{0,30}(?:tài khoản|stk)/u;
const SECRET_REQUEST = /(?:mã\s*)?otp|mã xác (?:thực|nhận)|mật khẩu|mã pin/gu;
const LINK = /\b(?:https?:\/\/|www\.)[^\s<>"']+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|vn|net|org|xyz|top|info|online|site|link|app|example|io|cc|me|tk|click|shop|store|live)\b(?:\/[^\s<>"']*)?/gu;
const EMAIL = /[^\s@<>"'(),;:]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gu;
const DISCLOSURE = /sao kê|công khai|minh bạch|báo cáo (?:thu chi|tài chính|kết quả)|ủy ban nhân dân|ubnd|chính quyền (?:địa phương|xã|phường)|giấy phép|cấp phép|đăng ký vận động/u;
const CHARITY_WORDS = /từ thiện|quyên góp|thiện nguyện|cứu trợ|nhân đạo|ủng hộ (?:đồng bào|bà con|người dân|vùng|bé|em|cháu|gia đình|quỹ|bệnh nhân|bệnh nhi|các em|chương trình)|chung tay (?:ủng hộ|giúp|vì)|bệnh hiểm nghèo|hoàn cảnh khó khăn|mạnh thường quân|kêu gọi (?:ủng hộ|quyên góp|giúp đỡ)/u;

function officialHosts(list: CharityAccount[]): string[] {
  const hosts = list.map((account) => {
    try {
      return new URL(account.sourceUrl).hostname.toLowerCase().replace(/^(?:www|m)\./, '');
    } catch {
      return '';
    }
  });
  return [...new Set(hosts.filter(Boolean))];
}

function hasForeignLink(lower: string, list: CharityAccount[]): boolean {
  const official = officialHosts(list);
  for (const match of lower.replace(EMAIL, ' ').matchAll(LINK)) {
    const host = match[0].replace(/^https?:\/\//, '').split(/[/?#:]/)[0].replace(/^www\./, '');
    if (!official.some((domain) => host === domain || host.endsWith(`.${domain}`))) return true;
  }
  return false;
}

function asksForSecret(lower: string): boolean {
  for (const match of lower.matchAll(SECRET_REQUEST)) {
    const before = lower.slice(Math.max(0, (match.index ?? 0) - 25), match.index);
    if (!/(?:không|đừng|chớ)(?:\s+[\p{L}]+){0,3}\s*$/u.test(before)) return true;
  }
  return false;
}

/** Có phải nội dung quyên góp / từ thiện không (dùng khi người dùng không chọn chế độ "Quyên góp"). */
export function hasCharityContext(text: string | undefined, list: CharityAccount[] = getCharityAccounts()): boolean {
  if (!text?.trim()) return false;
  return CHARITY_WORDS.test(text.normalize('NFC').toLowerCase()) || Boolean(namedCharityOrganization(text, list));
}

/**
 * Đối chiếu một lời kêu gọi / số tài khoản với danh sách chính thức.
 * Khớp theo số tài khoản đã chuẩn hóa; nếu có mã BIN 6 số thì phải cùng ngân hàng.
 */
export function checkCharity(input: CharityCheckInput, now: Date, list: CharityAccount[] = getCharityAccounts()): CharityMatch {
  const text = input.text?.trim() ?? '';
  const lower = text.normalize('NFC').toLowerCase();
  const bin = input.bankBin?.trim();
  const lookup = (account: string, bankBin?: string) =>
    list.filter((entry) => normalizeCharityAccount(entry.accountNumber) === account && (!bankBin || entry.bankBin === bankBin))
      .sort((a, b) => Number(isExpired(a, now)) - Number(isExpired(b, now)))[0];

  const explicit = normalizeCharityAccount(input.accountNumber);
  const textAccounts = extractTextAccounts(text).filter((account) => account !== explicit);
  const named = namedCharityOrganization(text, list);

  let status: CharityMatch['status'] = 'NOT_LISTED';
  let account: CharityAccount | undefined;
  if (explicit) {
    account = lookup(explicit, bin);
    status = account ? (isExpired(account, now) ? 'MATCH_EXPIRED' : 'MATCH_ACTIVE') : named ? 'IMPERSONATION' : 'NOT_LISTED';
    if (named && textAccounts.some(candidate => !lookup(candidate, bin))) {
      account = undefined;
      status = 'IMPERSONATION';
    }
  } else {
    const listed = textAccounts.map((candidate) => lookup(candidate, bin)).filter((entry): entry is CharityAccount => Boolean(entry));
    const unlisted = textAccounts.filter((candidate) => !lookup(candidate, bin));
    if (named && unlisted.length > 0) {
      status = 'IMPERSONATION';
    } else if (listed[0]) {
      account = listed[0];
      status = isExpired(account, now) ? 'MATCH_EXPIRED' : 'MATCH_ACTIVE';
    }
  }

  const matched = status === 'MATCH_ACTIVE' || status === 'MATCH_EXPIRED';
  const allAccounts = [...(explicit ? [explicit] : []), ...textAccounts];
  const listedCount = allAccounts.filter((candidate) => lookup(candidate)).length;
  const recipient = input.recipientName?.trim() || extractRecipientName(text);
  const flags = new Set<CharityRedFlag>();

  const fundClaim = Boolean(named) || FUND_CLAIM.test(lower);
  if (!matched && fundClaim && ((recipient && looksPersonal(recipient)) || PERSONAL_ACCOUNT_PHRASE.test(lower))) {
    flags.add('PERSONAL_ACCOUNT_AS_FUND');
  }
  const reference = account ?? named;
  if (account && named && organizationKey(account) !== organizationKey(named)) flags.add('NAME_MISMATCH');
  if (recipient && reference) {
    const sameOrg = account ? [account] : list.filter((entry) => organizationKey(entry) === organizationKey(reference));
    if (!resembles(recipient, sameOrg)) flags.add('NAME_MISMATCH');
  }
  if (URGENCY.test(lower)) flags.add('URGENCY');
  if ((allAccounts.length >= 2 && listedCount < allAccounts.length) || (MULTI_ACCOUNT_PHRASE.test(lower) && listedCount === 0)) {
    flags.add('MULTI_ACCOUNT');
  }
  if (lower && (asksForSecret(lower) || hasForeignLink(lower, list))) flags.add('OTP_OR_LINK');
  if (!matched && allAccounts.length > 0 && lower.length >= 40 && !DISCLOSURE.test(lower)) flags.add('NO_DISCLOSURE');

  return {
    status,
    ...(account ? { account } : {}),
    redFlags: RED_FLAG_ORDER.filter((flag) => flags.has(flag)),
  };
}

/** Câu kết quả hiển thị cho người dùng (spec §5.5). */
export function describeCharityMatch(match: CharityMatch): string {
  const account = match.account;
  if (match.status === 'MATCH_ACTIVE' && account) {
    return `Khớp tài khoản công bố trên trang chính thức của ${account.organization} (tra ngày ${formatDateVi(account.checkedAt)})`;
  }
  if (match.status === 'MATCH_EXPIRED' && account) {
    return `Tài khoản này từng được công bố cho chiến dịch ${account.campaign} (đã kết thúc). Hãy kiểm tra trang chính thức trước khi chuyển.`;
  }
  if (match.status === 'IMPERSONATION') {
    return 'Lời kêu gọi nhắc tên một tổ chức có trong danh sách chính thức, nhưng số tài khoản không có trong danh sách. Nghi giả danh: đừng chuyển tiền.';
  }
  return 'Không có trong danh sách chính thức';
}

const FLAG_SIGNAL: Record<CharityRedFlag, { title: string; evidence: string; scoreDelta: number }> = {
  PERSONAL_ACCOUNT_AS_FUND: {
    title: 'Tài khoản cá nhân nhưng xưng là quỹ hoặc tổ chức',
    evidence: 'Người nhận là tên một người, trong khi lời kêu gọi nói là của quỹ hoặc tổ chức.',
    scoreDelta: 15,
  },
  NAME_MISMATCH: {
    title: 'Tên người nhận khác tên tổ chức',
    evidence: 'Tên người nhận không giống tên tổ chức được nhắc tới hoặc tên tài khoản đã công bố.',
    scoreDelta: 15,
  },
  URGENCY: {
    title: 'Thúc giục chuyển gấp, đánh vào cảm xúc',
    evidence: 'Lời kêu gọi giục chuyển tiền ngay, không để bạn có thời gian kiểm tra.',
    scoreDelta: 15,
  },
  MULTI_ACCOUNT: {
    title: 'Xin chuyển qua nhiều tài khoản',
    evidence: 'Lời kêu gọi đưa nhiều số tài khoản, có số không nằm trong danh sách chính thức.',
    scoreDelta: 15,
  },
  OTP_OR_LINK: {
    title: 'Có đường link lạ hoặc xin mã OTP',
    evidence: 'Quyên góp thật không bao giờ cần mã OTP, mật khẩu hay đăng nhập qua đường link lạ.',
    scoreDelta: 20,
  },
  NO_DISCLOSURE: {
    title: 'Không nói gì về việc công khai tiền nhận',
    evidence: 'Lời kêu gọi không nhắc tới việc công khai sao kê hay báo cáo số tiền nhận và chi.',
    scoreDelta: 10,
  },
};

export function describeCharityRedFlag(flag: string): string {
  return FLAG_SIGNAL[flag as CharityRedFlag]?.title ?? 'Cần kiểm tra thêm lời kêu gọi';
}

function signal(partial: Pick<ForensicsSignal, 'id' | 'category' | 'severity' | 'title' | 'evidence' | 'scoreDelta'>): ForensicsSignal {
  return { layer: 'DETERMINISTIC', ...partial };
}

export interface CharityCheckResult {
  /** Có áp dụng kiểm tra quyên góp cho yêu cầu này không. */
  applies: boolean;
  match: CharityMatch;
  /** Tổ chức được nhắc tên trong lời kêu gọi (nếu có). */
  organization?: CharityAccount;
  signals: ForensicsSignal[];
  /** `CHARITY_SCAM` khi nghi giả danh hoặc có từ 2 dấu hiệu. */
  typology?: ScamTypology;
}

/**
 * Chạy kiểm tra và đổi kết quả thành tín hiệu cho verdict. `force` = người dùng chọn chế độ "Quyên góp";
 * nếu không, chỉ áp dụng khi tài khoản có trong danh sách hoặc nội dung rõ là quyên góp.
 * Mã tín hiệu mang mã dòng dữ liệu để màn kết quả tra lại nguồn từ chính file dữ liệu.
 */
export function runCharityCheck(
  input: CharityCheckInput,
  now: Date,
  list: CharityAccount[] = getCharityAccounts(),
  options: { force?: boolean } = {},
): CharityCheckResult {
  const match = checkCharity(input, now, list);
  const organization = namedCharityOrganization(input.text, list);
  const applies = Boolean(options.force) || match.status !== 'NOT_LISTED' || hasCharityContext(input.text, list);
  if (!applies) return { applies, match, signals: [] };

  const signals: ForensicsSignal[] = [];
  if (match.status === 'MATCH_ACTIVE' && match.account) {
    signals.push(signal({
      id: `charity-match:${match.account.id}`, category: 'MULE_GRAPH', severity: 'SAFE', scoreDelta: 0,
      title: describeCharityMatch(match),
      evidence: '“Khớp danh sách” không phải bảo đảm: vẫn xem tên người nhận hiện trong app ngân hàng trước khi chuyển.',
    }));
  } else if (match.status === 'MATCH_EXPIRED' && match.account) {
    signals.push(signal({
      id: `charity-expired:${match.account.id}`, category: 'MULE_GRAPH', severity: 'CAUTION', scoreDelta: 25,
      title: 'Chiến dịch quyên góp của tài khoản này đã kết thúc', evidence: describeCharityMatch(match),
    }));
  } else if (match.status === 'IMPERSONATION') {
    signals.push(signal({
      id: `charity-impersonation${organization ? `:${organization.id}` : ''}`, category: 'MULE_GRAPH', severity: 'HIGH',
      scoreDelta: 40, title: 'Nghi giả danh tổ chức từ thiện',
      evidence: `Lời kêu gọi nhắc tên ${organization?.organization ?? 'một tổ chức có trong danh sách'} nhưng số tài khoản không có trong danh sách tài khoản công bố chính thức.`,
    }));
  }
  for (const flag of match.redFlags as CharityRedFlag[]) {
    const copy = FLAG_SIGNAL[flag];
    if (copy) signals.push(signal({ id: `charity-flag:${flag}`, category: 'PSYCHOLOGY', severity: 'CAUTION', ...copy }));
  }

  const typology: ScamTypology | undefined =
    match.status === 'IMPERSONATION' || match.redFlags.length >= 2 ? 'CHARITY_SCAM' : undefined;
  return { applies, match, ...(organization ? { organization } : {}), signals, ...(typology ? { typology } : {}) };
}

/** Ngữ cảnh gửi cho mô hình AI: chỉ trạng thái, tên tổ chức/chiến dịch và mã dấu hiệu, không có số tài khoản. */
export function charityModelContext(result: CharityCheckResult) {
  const account = result.match.account;
  return {
    status: result.match.status,
    organization: account?.organization ?? result.organization?.organization,
    campaign: account?.campaign,
    redFlags: result.match.redFlags,
  };
}

/** Đọc lại kết quả quyên góp từ tín hiệu của verdict (dùng ở màn kết quả). */
export function readCharityResult(
  signals: ReadonlyArray<Pick<ForensicsSignal, 'id'>>,
  list: CharityAccount[] = getCharityAccounts(),
): { match: CharityMatch; organization?: CharityAccount } {
  const byId = (id?: string) => (id ? list.find((entry) => entry.id === id) : undefined);
  const redFlags = RED_FLAG_ORDER.filter((flag) => signals.some((s) => s.id === `charity-flag:${flag}`));
  const impersonation = signals.find(s => s.id.split(':')[0] === 'charity-impersonation');
  if (impersonation) {
    const organization = byId(impersonation.id.split(':')[1]);
    return { match: { status: 'IMPERSONATION', redFlags }, ...(organization ? { organization } : {}) };
  }
  for (const { id } of signals) {
    const [kind, ref] = id.split(':');
    const account = byId(ref);
    if (kind === 'charity-match' && account) return { match: { status: 'MATCH_ACTIVE', account, redFlags } };
    if (kind === 'charity-expired' && account) return { match: { status: 'MATCH_EXPIRED', account, redFlags } };
  }
  return { match: { status: 'NOT_LISTED', redFlags } };
}
