import { createHmac } from 'node:crypto';
import type { DecodedVietQR } from '@/shared/types';

export interface RedactPiiInput {
  text?: string;
  recipientAccount?: string;
  bankCode?: string;
  clientSessionId?: string;
}

export interface RedactPiiOutput {
  piiRedactedPreview: string;
  maskedAccount?: string;
  recipientAccountHash?: string;
  deviceHash?: string;
}

function hmacSha256(secret: string, payload: string): string {
  return createHmac('sha256', secret).update(payload).digest('hex');
}

function maskAccountNumber(account: string): string {
  const normalized = account.replace(/[\s.-]/g, '');
  return normalized.length >= 5 ? `***${normalized.slice(-4)}` : '***';
}

/**
 * Shared normalization for account-only community cluster keys across Shield and Community.
 * Keeps bank-scoped alert hashes unchanged inside redactPii.
 */
export function normalizeAccountOnlyKey(account?: string): string | undefined {
  const normalized = account?.normalize('NFKC').replace(/[\s.()–—·,\p{Cf}-]+/gu, '');
  return normalized && /^\d+$/.test(normalized) ? normalized : undefined;
}

function maskTextPii(text: string): string {
  return text.replace(/\+?\d(?:[ .-]?\d){7,}/g, (match) => {
    const digits = match.replace(/[ .-]/g, '');
    if (/^(?:\+84|0)[35789]\d{8}$/.test(digits)) {
      return digits.slice(0, 3) + '***' + digits.slice(-3);
    }
    if (/^\d{12}$/.test(digits)) return digits.slice(0, 3) + '***' + digits.slice(-4);
    return maskAccountNumber(digits);
  });
}

/**
 * Removes the raw payload and masks display fields before leaving Layer 1.
 */
export function redactDecodedQr(decoded: DecodedVietQR): DecodedVietQR {
  const maskedAccount = decoded.accountNumber ? maskAccountNumber(decoded.accountNumber) : undefined;
  return {
    ...decoded,
    rawPayload: '',
    accountNumber: maskedAccount,
    merchantName: decoded.merchantName ? maskTextPii(decoded.merchantName) : undefined,
    purpose: decoded.purpose ? maskTextPii(decoded.purpose) : undefined,
  };
}

/**
 * Redacts CCCD, phone numbers, and bank accounts from text preview while producing
 * deterministic salted HMAC-SHA256 hashes for Mule Graph clustering and Policy matching.
 */
export function redactPii(input: RedactPiiInput, hmacSecret: string): RedactPiiOutput {
  const piiRedactedPreview = input.text ? maskTextPii(input.text) : '';

  let maskedAccount: string | undefined;
  let recipientAccountHash: string | undefined;

  if (input.recipientAccount && input.recipientAccount.trim().length > 0) {
    const normalizedAccount = input.recipientAccount.replace(/[\s.-]/g, '').toLowerCase();
    maskedAccount = maskAccountNumber(normalizedAccount);
    const bankCode = (input.bankCode ?? '').trim().toLowerCase();
    const accountPayload = bankCode ? `${bankCode}:${normalizedAccount}` : normalizedAccount;
    recipientAccountHash = hmacSha256(hmacSecret, accountPayload);
  }

  let deviceHash: string | undefined;
  if (input.clientSessionId && input.clientSessionId.trim().length > 0) {
    deviceHash = hmacSha256(hmacSecret, `device:${input.clientSessionId.trim()}`);
  }

  return {
    piiRedactedPreview,
    maskedAccount,
    recipientAccountHash,
    deviceHash,
  };
}
