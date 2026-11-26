'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Code2,
  Copy,
  Loader2,
  Play,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
} from 'lucide-react';
import {
  DEFAULT_SANDBOX_API_KEY,
  RISK_LEVEL_LABELS_VI,
  SCAM_TYPOLOGY_LABELS_VI,
} from '@/shared/constants';
import { getMockVerdict } from '@/shared/mocks';
import type { AnalyzeRequest, RiskVerdict } from '@/shared/types';
import { JsonHighlight, RiskRadialGauge } from '@/components/shared/ZenPrimitives';
import { DEVELOPER_PLAYGROUND_PRESETS } from './snippets';

interface LiveApiPlaygroundProps {
  payloadJson: string;
  onPayloadChange: (next: string) => void;
  onRequestCompleted: () => void;
}

interface PlaygroundResponse {
  httpStatus: number;
  latencyMs: number;
  headerLatencyMs?: string | null;
  bodyText: string;
  parsedVerdict?: Partial<RiskVerdict> | null;
  isPreviewFallback?: boolean;
}

type ResponseViewTab = 'json' | 'partner_ui';

export function LiveApiPlayground({
  payloadJson,
  onPayloadChange,
  onRequestCompleted,
}: LiveApiPlaygroundProps) {
  const [activePreset, setActivePreset] = useState<string>('quishing');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<PlaygroundResponse | null>(null);
  const [responseTab, setResponseTab] = useState<ResponseViewTab>('json');
  const [copiedRes, setCopiedRes] = useState(false);

  const handleSelectPreset = (id: string, json: string) => {
    setActivePreset(id);
    onPayloadChange(json);
    setError(null);
  };

  const handleSend = async () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(payloadJson);
    } catch {
      setError('JSON payload không hợp lệ. Vui lòng kiểm tra dấu ngoặc và dấu phẩy.');
      return;
    }

    setSending(true);
    setError(null);
    const startedAt = performance.now();

    try {
      const res = await fetch('/api/v1/shield/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': DEFAULT_SANDBOX_API_KEY,
        },
        body: JSON.stringify(parsed),
      });

      const elapsedMs = Math.max(1, Math.round(performance.now() - startedAt));
      const headerLatency = res.headers.get('X-FinShield-Latency-Ms');
      const rawText = await res.text();

      let formatted = rawText;
      let parsedVerdict: Partial<RiskVerdict> | null = null;
      try {
        const obj = JSON.parse(rawText);
        formatted = JSON.stringify(obj, null, 2);
        if (obj && typeof obj === 'object' && typeof obj.riskScore === 'number') {
          parsedVerdict = obj as Partial<RiskVerdict>;
        }
      } catch {
        // Keep raw body text (e.g., 404 before Lane 1 merges)
      }

      setResponse({
        httpStatus: res.status,
        latencyMs: elapsedMs,
        headerLatencyMs: headerLatency,
        bodyText: formatted,
        parsedVerdict,
      });

      if (res.ok) {
        onRequestCompleted();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối khi gọi /api/v1/shield/check');
    } finally {
      setSending(false);
    }
  };

  const handleContractPreview = () => {
    try {
      const req = JSON.parse(payloadJson) as Partial<AnalyzeRequest>;
      const preview = getMockVerdict({
        ...req,
        channel: req.channel ?? 'UNIVERSAL',
      });
      const responseShape = {
        verdictId: preview.verdictId,
        riskScore: preview.riskScore,
        riskLevel: preview.riskLevel,
        typology: preview.typology,
        recommendedAction: preview.recommendedAction,
        matchedPolicyIds: preview.matchedPolicyIds,
        signals: preview.signals,
        telemetry: preview.telemetry,
      };
      setResponse({
        httpStatus: 200,
        latencyMs: preview.telemetry.totalMs,
        headerLatencyMs: String(preview.telemetry.totalMs),
        bodyText: JSON.stringify(responseShape, null, 2),
        parsedVerdict: preview,
        isPreviewFallback: true,
      });
      onRequestCompleted();
    } catch {
      setError('Không thể phân tích JSON payload để tạo mẫu contract.');
    }
  };

  const copyResponse = async () => {
    if (!response) return;
    try {
      await navigator.clipboard.writeText(response.bodyText);
      setCopiedRes(true);
      setTimeout(() => setCopiedRes(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <section className="zen-card p-4 sm:p-5">
      {/* Workbench Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--fs-border-pale)] pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--fs-info-soft)] text-[var(--fs-info)]">
            <Terminal className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[var(--fs-ink-strong)]">
            Live API Workbench
          </h2>
          <code className="rounded-md border border-[var(--fs-safe-border)] bg-[var(--fs-safe-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--fs-safe-ink)]">
            POST /api/v1/shield/check
          </code>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {DEVELOPER_PLAYGROUND_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id, preset.payloadJson)}
              className={`pressable zen-focus inline-flex items-center gap-1.5 rounded-[var(--fs-radius-control)] border px-2.5 py-1 text-xs font-medium ${
                activePreset === preset.id
                  ? 'border-[var(--fs-border-active)] bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                  : 'border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] text-[var(--fs-ink-muted)] hover:border-[var(--fs-border-subtle)] hover:text-[var(--fs-ink-strong)]'
              }`}
            >
              <span>{preset.label}</span>
              <span className="font-mono text-[10px] opacity-75">{preset.badge}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Split Panes: Request Editor (Left) | Dual-Tab Live Response Inspector (Right) */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Pane: JSON Request Editor */}
        <div className="flex flex-col space-y-2.5 lg:col-span-6">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fs-ink-muted)]">
              Request JSON Body
            </span>
            <span className="font-mono text-[11px] text-[var(--fs-ink-subtle)]">
              Header x-api-key tự gắn
            </span>
          </div>

          <textarea
            value={payloadJson}
            onChange={(e) => onPayloadChange(e.target.value)}
            rows={14}
            spellCheck={false}
            aria-label="JSON payload gửi tới API v1"
            className="w-full flex-1 rounded-[var(--fs-radius-input)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3.5 font-mono text-[12px] leading-[1.65] text-[var(--fs-ink-strong)] shadow-[var(--fs-shadow-input)] outline-none focus:border-[var(--fs-border-active)] focus:bg-[var(--fs-surface)]"
          />

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--fs-danger-border)] bg-[var(--fs-danger-soft)] px-3 py-2 text-xs text-[var(--fs-danger-ink)]">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={sending}
            onClick={handleSend}
            className="pressable zen-focus inline-flex h-10 items-center justify-center gap-2 rounded-[var(--fs-radius-control)] bg-[var(--fs-brand)] px-4 text-xs font-semibold text-[var(--fs-on-brand)] shadow-[var(--fs-shadow-1)] hover:bg-[var(--fs-brand-hover)] disabled:opacity-50"
          >
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Đang gửi Request thật...
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Gửi Request Thật tới /api/v1/shield/check
              </>
            )}
          </button>
        </div>

        {/* Right Pane: Dual-Tab Live Response Inspector */}
        <div className="flex flex-col space-y-2.5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-[var(--fs-radius-control)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setResponseTab('json')}
                className={`pressable inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 font-medium ${
                  responseTab === 'json'
                    ? 'bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                    : 'text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]'
                }`}
              >
                <Code2 className="h-3 w-3" aria-hidden="true" />
                JSON Phản hồi
              </button>
              <button
                type="button"
                onClick={() => setResponseTab('partner_ui')}
                className={`pressable inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 font-medium ${
                  responseTab === 'partner_ui'
                    ? 'bg-[var(--fs-neutral-solid)] text-[var(--fs-on-neutral)]'
                    : 'text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]'
                }`}
              >
                <Smartphone className="h-3 w-3" aria-hidden="true" />
                Xem trước UI Đối tác
              </button>
            </div>

            {response && (
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] tabular-nums">
                <span
                  className={`rounded-md px-2 py-0.5 font-semibold ${
                    response.httpStatus >= 200 && response.httpStatus < 300
                      ? 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]'
                      : 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]'
                  }`}
                >
                  HTTP {response.httpStatus}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] px-2 py-0.5 text-[var(--fs-warn-ink)]">
                  <Clock className="h-3 w-3 text-[var(--fs-warn)]" aria-hidden="true" />
                  {response.headerLatencyMs ? `${response.headerLatencyMs}ms` : `${response.latencyMs}ms`}
                </span>
                <button
                  type="button"
                  onClick={copyResponse}
                  aria-label="Sao chép JSON phản hồi"
                  className="pressable flex h-6 w-6 items-center justify-center rounded-md border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink-strong)]"
                >
                  {copiedRes ? <Check className="h-3 w-3 text-[var(--fs-safe)]" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
            )}
          </div>

          {!response ? (
            <div className="flex min-h-[330px] flex-1 flex-col items-center justify-center rounded-[var(--fs-radius-input)] border border-dashed border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] p-6 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--fs-surface)] text-[var(--fs-brand)] shadow-[var(--fs-shadow-1)]">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-[13px] font-semibold text-[var(--fs-ink-strong)]">
                Chọn 1 kịch bản bên trên và bấm &ldquo;Gửi Request Thật&rdquo;
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[var(--fs-ink-muted)]">
                Phản hồi tự động thực thi các luật đã duyệt trên <code className="font-mono">/ops</code> mà không cần
                deploy lại ví đối tác.
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col space-y-2.5">
              {response.httpStatus === 404 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--fs-warn-border)] bg-[var(--fs-warn-soft)] px-3 py-2 text-[11.5px] text-[var(--fs-warn-ink)]">
                  <span>
                    Route <code className="font-mono">/api/v1/shield/check</code> (Lane 1) chưa ghép vào nhánh này.
                  </span>
                  <button
                    type="button"
                    onClick={handleContractPreview}
                    className="pressable rounded-lg border border-[var(--fs-warn-border)] bg-[var(--fs-surface)] px-2.5 py-1 font-semibold text-[var(--fs-ink-strong)]"
                  >
                    Xem mẫu Contract Response
                  </button>
                </div>
              )}

              {response.isPreviewFallback && (
                <div className="rounded-lg border border-[var(--fs-info-border)] bg-[var(--fs-info-soft)] px-3 py-1.5 text-[11px] text-[var(--fs-info-ink)]">
                  Đang hiển thị mẫu dữ liệu chuẩn <code className="font-mono">ApiCheckResponse</code> (tự chạy thật 100%
                  sau khi merge Lane 1).
                </div>
              )}

              {responseTab === 'json' ? (
                <div className="max-h-[360px] flex-1 overflow-auto rounded-[var(--fs-radius-input)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-3.5">
                  <JsonHighlight code={response.bodyText} />
                </div>
              ) : (
                <PartnerUiPreview verdict={response.parsedVerdict} latencyMs={response.headerLatencyMs ?? String(response.latencyMs)} />
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function PartnerUiPreview({
  verdict,
  latencyMs,
}: {
  verdict?: Partial<RiskVerdict> | null;
  latencyMs: string;
}) {
  if (!verdict || typeof verdict.riskScore !== 'number' || !verdict.riskLevel) {
    return (
      <div className="flex min-h-[300px] flex-1 items-center justify-center rounded-[var(--fs-radius-input)] border border-[var(--fs-border-pale)] bg-[var(--fs-surface-subtle)] p-6 text-center text-xs text-[var(--fs-ink-muted)]">
        Cần phản hồi HTTP 200 hợp lệ (hoặc bấm &ldquo;Xem mẫu Contract Response&rdquo;) để xem trước UI tích hợp ví đối
        tác.
      </div>
    );
  }

  const safe = verdict.riskLevel === 'SAFE';

  return (
    <div className="animate-zen-fade-up flex flex-1 flex-col justify-between rounded-[var(--fs-radius-input)] border border-[var(--fs-border-subtle)] bg-[var(--fs-surface-subtle)] p-4">
      <div>
        <div className="flex items-center justify-between gap-2 border-b border-[var(--fs-border-pale)] pb-2.5 text-[11px]">
          <span className="font-semibold text-[var(--fs-ink-strong)]">
            Partner Pre-OTP Interstitial Preview
          </span>
          <span className="font-mono tabular-nums text-[var(--fs-safe-ink)]">SLA {latencyMs}ms</span>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <RiskRadialGauge score={verdict.riskScore} riskLevel={verdict.riskLevel} size="sm" />
          <div className="min-w-0 flex-1">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                safe
                  ? 'bg-[var(--fs-safe-soft)] text-[var(--fs-safe-ink)]'
                  : 'bg-[var(--fs-danger-soft)] text-[var(--fs-danger-ink)]'
              }`}
            >
              {safe ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
              {RISK_LEVEL_LABELS_VI[verdict.riskLevel]}
            </span>
            {verdict.typology && (
              <p className="mt-1.5 text-xs font-semibold text-[var(--fs-ink-strong)]">
                {SCAM_TYPOLOGY_LABELS_VI[verdict.typology]}
              </p>
            )}
            <p className="mt-0.5 font-mono text-[11px] text-[var(--fs-brand-ink)]">
              action: {verdict.recommendedAction}
            </p>
          </div>
        </div>

        {Array.isArray(verdict.matchedPolicyIds) && verdict.matchedPolicyIds.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--fs-brand-border)] bg-[var(--fs-brand-soft)] px-3 py-2 text-[11px] text-[var(--fs-brand-ink)]">
            <Shield className="h-3.5 w-3.5 shrink-0 text-[var(--fs-brand)]" aria-hidden="true" />
            <span>Matched Ops Policies:</span>
            <code className="font-mono font-semibold">{verdict.matchedPolicyIds.join(', ')}</code>
          </div>
        )}

        {Array.isArray(verdict.signals) && verdict.signals.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {verdict.signals.slice(0, 3).map((sig) => (
              <li
                key={sig.id}
                className="rounded-lg border border-[var(--fs-border-pale)] bg-[var(--fs-surface)] px-3 py-2 text-[11.5px]"
              >
                <span className="font-semibold text-[var(--fs-ink-strong)]">{sig.title}</span>
                <p className="mt-0.5 text-[11px] text-[var(--fs-ink-muted)]">{sig.evidence}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-3 border-t border-[var(--fs-border-pale)] pt-2.5 text-[11px] text-[var(--fs-ink-muted)]">
        Ví điện tử / ngân hàng đối tác chỉ cần đọc <code className="font-mono">recommendedAction</code> để kích hoạt
        Phanh 15s hoặc chặn OTP tức thì.
      </p>
    </div>
  );
}
