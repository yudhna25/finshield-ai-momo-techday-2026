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
  const normalized = account.replace(/[\s-]/g, '');
  return normalized.length >= 4 ? `***${normalized.slice(-4)}` : '***';
}

function maskTextPii(text: string): string {
  return text
    // 12-digit CCCD
    .replace(/\b(\d{3})\d{5}(\d{4})\b/g, '$1***$2')
    // Vietnamese mobile numbers (0xxxxxxxxx or +84xxxxxxxxx)
    .replace(/(?:\+84|0)(?:3|5|7|8|9)\d{8}\b/g, (match) => {
      const prefix = match.startsWith('+84') ? '+84' : match.slice(0, 3);
      return `${prefix}***${match.slice(-3)}`;
    })
    // Remaining 8-16 digit bank account numbers
    .replace(/\b\d{8,16}\b/g, (match) => `***${match.slice(-4)}`);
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
    const normalizedAccount = input.recipientAccount.replace(/[\s-]/g, '');
    maskedAccount = maskAccountNumber(normalizedAccount);
    const bankCode = (input.bankCode ?? '').trim().toUpperCase();
    recipientAccountHash = hmacSha256(hmacSecret, `${bankCode}:${normalizedAccount}`);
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
