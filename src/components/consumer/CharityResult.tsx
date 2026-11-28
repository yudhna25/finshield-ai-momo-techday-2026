'use client';

import React from 'react';
import { describeCharityMatch, describeCharityRedFlag, readCharityResult } from '@/lib/detectors/charity';
import type { ForensicsSignal } from '@/shared/types';

export function CharityChecklist() {
  return (
    <section aria-label="Trước khi quyên góp" className="space-y-3 text-[1rem] leading-relaxed text-[var(--fs-ink-base)]">
      <h3 className="fs-heading text-[21px] text-[var(--fs-ink-strong)]">Trước khi quyên góp</h3>
      <ul className="list-disc space-y-2 pl-5">
        <li>Xem trang chính thức của tổ chức.</li>
        <li>Xem tên người nhận hiện trong app ngân hàng có khớp không.</li>
        <li>Hỏi về việc công khai sao kê.</li>
        <li>Ưu tiên kênh chính thức của tổ chức.</li>
      </ul>
      <p>“Khớp danh sách” không phải bảo đảm. FinShield chưa tích hợp với tổ chức hay ngân hàng nào.</p>
    </section>
  );
}

export function CharityResult({ signals }: { signals: ReadonlyArray<Pick<ForensicsSignal, 'id'>> }) {
  const { match, organization } = readCharityResult(signals);
  const source = match.account ?? organization;
  return (
    <section aria-label="Kết quả kiểm tra quyên góp" aria-live="polite"
      className="my-6 space-y-5 rounded-[var(--fs-radius-card)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] p-5 text-[1rem] leading-relaxed text-[var(--fs-ink-base)]">
      <h2 className="fs-heading text-[24px] text-[var(--fs-ink-strong)]">Kiểm tra quyên góp</h2>
      <p className="font-semibold">{describeCharityMatch(match)}</p>
      {match.status === 'MATCH_ACTIVE' && match.account?.note && <p>{match.account.note}</p>}
      {match.status === 'NOT_LISTED' && <p>Danh sách còn giới hạn. Kết quả này chưa đủ để kết luận lời kêu gọi là thật hay giả.</p>}
      {match.account && <p>{match.account.bankName} · <span className="fs-num break-all">{match.account.accountNumber}</span><br />{match.account.accountName}</p>}
      {source && (
        <a href={source.sourceUrl} target="_blank" rel="noopener noreferrer"
          className="zen-focus inline-flex min-h-[48px] items-center text-[var(--fs-uv-ink)] underline underline-offset-4">
          Xem nguồn trên trang chính thức · tra ngày {source.checkedAt.split('-').reverse().join('/')}
        </a>
      )}
      {match.redFlags.length > 0 && <ul className="list-disc space-y-2 pl-5">{match.redFlags.map(flag => <li key={flag}>{describeCharityRedFlag(flag)}</li>)}</ul>}
      <div className="border-t border-[var(--fs-border-pale)] pt-5"><CharityChecklist /></div>
    </section>
  );
}
