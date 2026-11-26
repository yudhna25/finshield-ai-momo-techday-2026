'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Clock,
  Loader2,
  Play,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { DEFAULT_SANDBOX_API_KEY } from '@/shared/constants';
import { getMockVerdict } from '@/shared/mocks';
import type { AnalyzeRequest } from '@/shared/types';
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
  isPreviewFallback?: boolean;
}

export function LiveApiPlayground({
  payloadJson,
  onPayloadChange,
  onRequestCompleted,
}: LiveApiPlaygroundProps) {
  const [activePreset, setActivePreset] = useState<string>('quishing');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<PlaygroundResponse | null>(null);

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
      try {
        formatted = JSON.stringify(JSON.parse(rawText), null, 2);
      } catch {
        // Keep raw body text (e.g., 404 before Lane 1 merges)
      }

      setResponse({
        httpStatus: res.status,
        latencyMs: elapsedMs,
        headerLatencyMs: headerLatency,
        bodyText: formatted,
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
      setResponse({
        httpStatus: 200,
        latencyMs: preview.telemetry.totalMs,
        headerLatencyMs: String(preview.telemetry.totalMs),
        bodyText: JSON.stringify(
          {
            verdictId: preview.verdictId,
            riskScore: preview.riskScore,
            riskLevel: preview.riskLevel,
            typology: preview.typology,
            recommendedAction: preview.recommendedAction,
            matchedPolicyIds: preview.matchedPolicyIds,
            signals: preview.signals,
            telemetry: preview.telemetry,
          },
          null,
          2,
        ),
        isPreviewFallback: true,
      });
    } catch {
      setError('Không thể phân tích JSON payload để tạo mẫu contract.');
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-[#0F172A]/85 p-5 shadow-xl backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <h2 className="text-sm font-bold text-white">Live API Playground</h2>
          <code className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
            POST /api/v1/shield/check
          </code>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {DEVELOPER_PLAYGROUND_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id, preset.payloadJson)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                activePreset === preset.id
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-[#090D16] text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {preset.label}
              <span className="font-mono text-[10px] opacity-80">{preset.badge}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Request Editor */}
        <div className="flex flex-col space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono uppercase tracking-wider text-slate-400">
              Request JSON Body
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              Header: x-api-key đã tự gắn
            </span>
          </div>

          <textarea
            value={payloadJson}
            onChange={(e) => onPayloadChange(e.target.value)}
            rows={13}
            spellCheck={false}
            aria-label="JSON payload gửi tới API v1"
            className="w-full flex-1 rounded-xl border border-slate-800 bg-[#090D16] p-3.5 font-mono text-xs leading-relaxed text-cyan-100 focus:border-cyan-500 focus:outline-none"
          />

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={sending}
            onClick={handleSend}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-950/50 transition hover:brightness-110 disabled:opacity-50"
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

        {/* Live Response Viewer */}
        <div className="flex flex-col space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono uppercase tracking-wider text-slate-400">
              Live Response
            </span>
            {response && (
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span
                  className={`rounded px-2 py-0.5 font-bold ${
                    response.httpStatus >= 200 && response.httpStatus < 300
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  HTTP {response.httpStatus}
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-amber-300">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {response.headerLatencyMs
                    ? `X-FinShield-Latency-Ms: ${response.headerLatencyMs}ms`
                    : `${response.latencyMs}ms`}
                </span>
              </div>
            )}
          </div>

          {!response ? (
            <div className="flex min-h-[296px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#090D16] p-6 text-center">
              <Sparkles className="h-7 w-7 text-slate-700" aria-hidden="true" />
              <p className="mt-2 text-xs font-medium text-slate-300">
                Chọn 1 kịch bản bên trên và bấm &ldquo;Gửi Request Thật&rdquo;
              </p>
              <p className="mt-1 max-w-xs text-[11px] text-slate-500">
                API áp dụng đồng bộ các luật đã duyệt trên <code className="font-mono text-cyan-300">/ops</code> ngay lập tức.
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col space-y-2">
              {response.httpStatus === 404 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                  <span>
                    Route <code className="font-mono">/api/v1/shield/check</code> (Lane 1) chưa được merge vào nhánh này.
                  </span>
                  <button
                    type="button"
                    onClick={handleContractPreview}
                    className="rounded-md border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-100 hover:bg-amber-500/30"
                  >
                    Xem mẫu Contract Response
                  </button>
                </div>
              )}

              {response.isPreviewFallback && (
                <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-[11px] text-cyan-200">
                  Đang hiển thị mẫu dữ liệu chuẩn <code className="font-mono">ApiCheckResponse</code> (sẽ chạy thật 100% sau khi merge Lane 1).
                </div>
              )}

              <pre className="max-h-[340px] flex-1 overflow-auto rounded-xl border border-slate-800 bg-[#090D16] p-3.5 font-mono text-xs leading-relaxed text-emerald-200">
                {response.bodyText}
              </pre>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
