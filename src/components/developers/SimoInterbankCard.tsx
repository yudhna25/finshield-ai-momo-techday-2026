'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, Info, Lock, Network, ShieldCheck } from 'lucide-react';
import {
  SIMO_FIELD_MAPPINGS,
  SIMO_PROPOSED_DISCLAIMER_VI,
  buildSimoProposedEnvelopeExample,
} from './simo-mapping';

/**
 * SIMO-ready section on `/developers` (ADR-008 Tier B):
 * Explains how `POST /api/v1/shield/check` outputs structured risk signals and HMAC entities
 * suitable for interbank fraud-warning exchange — explicitly marked as a proposed format,
 * NEVER claiming live integration with NHNN/SIMO.
 */
export function SimoInterbankCard() {
  const [copied, setCopied] = useState(false);
  const exampleJson = useMemo(() => JSON.stringify(buildSimoProposedEnvelopeExample(), null, 2), []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exampleJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <section
      aria-labelledby="simo-ready-heading"
      className="zen-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--fs-info-ink)]">
              <Network className="h-3.5 w-3.5 text-[var(--fs-info)]" aria-hidden="true" />
              SIMO-ready · Khả năng liên thông cảnh báo
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[var(--fs-warn-ink)]">
              Định dạng đề xuất · Chưa tích hợp trực tiếp
            </span>
          </div>

          <h2
            id="simo-ready-heading"
            className="mt-3 text-lg font-semibold tracking-[-0.02em] text-[var(--fs-ink-strong)] sm:text-xl"
          >
            Sẵn sàng chia sẻ tín hiệu cảnh báo liên ngân hàng (Không lộ PII)
          </h2>
          <p className="mt-1.5 max-w-3xl text-[13.5px] leading-relaxed text-[var(--fs-ink-muted)]">
            Phản hồi của <code className="font-mono text-[var(--fs-info-ink)]">POST /api/v1/shield/check</code> trả
            đầy đủ tín hiệu cấu trúc (<code className="font-mono">riskLevel</code>,{' '}
            <code className="font-mono">typology</code>, <code className="font-mono">matchedPolicyIds</code>) cùng thực
            thể băm <code className="font-mono">HMAC-SHA256</code> ở tầng máy chủ để đối tác ngân hàng/ví{' '}
            <strong className="text-[var(--fs-ink-strong)]">có thể</strong> ánh xạ sang gói tin cảnh báo rủi ro liên ngân
            hàng (hướng tham chiếu hệ thống SIMO, QĐ 2345/QĐ-NHNN &amp; Thông tư 17/2024).
          </p>
        </div>
      </div>

      {/* Explicit non-claim compliance notice */}
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[var(--fs-warn-ink)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-warn)]" aria-hidden="true" />
        <span>{SIMO_PROPOSED_DISCLAIMER_VI}</span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Field Mapping Table */}
        <div className="xl:col-span-7">
          <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-[var(--fs-ink-muted)]">
            Ánh xạ trường dữ liệu từ API v1 sang gói tin đề xuất
          </h3>
          <div className="mt-2.5 overflow-x-auto rounded-xl border border-[var(--fs-border-pale)]">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead className="border-b border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] font-mono text-[10.5px] uppercase tracking-[0.04em] text-[var(--fs-ink-muted)]">
                <tr>
                  <th className="px-3 py-2.5">Nguồn API v1</th>
                  <th className="px-3 py-2.5">Trường đề xuất</th>
                  <th className="px-3 py-2.5">Bảo vệ riêng tư</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--fs-border-pale)] text-[var(--fs-ink-base)]">
                {SIMO_FIELD_MAPPINGS.map((row) => (
                  <tr key={row.apiField}>
                    <td className="px-3 py-2.5 align-top font-mono text-[11.5px] font-semibold text-[var(--fs-info-ink)]">
                      {row.apiField}
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <code className="font-mono text-[11px] text-[var(--fs-ink-strong)]">{row.proposedSimoField}</code>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--fs-ink-muted)]">{row.purposeVi}</p>
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--fs-safe-ink)]">
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                        {row.privacyRule}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex items-start gap-2 text-[12px] text-[var(--fs-ink-muted)]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fs-safe)]" aria-hidden="true" />
            <span>
              Mọi thực thể chia sẻ chỉ truyền mã băm HMAC cùng hậu tố che 4 số cuối (<code className="font-mono">••••8821</code>)
              — đáp ứng nguyên tắc tối thiểu hoá dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP.
            </span>
          </div>
        </div>

        {/* Proposed JSON Envelope Preview */}
        <div className="flex flex-col xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-[var(--fs-ink-muted)]">
              Mẫu JSON đề xuất (<code className="font-mono">v1-draft</code> · mô phỏng)
            </h3>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="pressable zen-focus inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--fs-ink-strong)] hover:border-[var(--fs-border-subtle)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--fs-safe)]" aria-hidden="true" />
                  Đã chép
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Sao chép JSON
                </>
              )}
            </button>
          </div>
          <pre className="mt-2.5 max-h-[340px] flex-1 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3.5 font-mono text-[11.5px] leading-relaxed text-[var(--fs-ink-base)]">
            <code>{exampleJson}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
