'use client';

import { useCallback, useRef, useState } from 'react';
import type { AnalyzeRequest, AnalyzeStreamEvent, RiskVerdict } from '@/shared/types';
import { createSseBuffer } from '@/components/shield/sse';

export type StageEvent = Extract<AnalyzeStreamEvent, { type: 'stage' }>;

export type AnalysisStatus = 'idle' | 'running' | 'done' | 'error';

export interface ShieldAnalysisState {
  status: AnalysisStatus;
  stages: StageEvent[];
  verdict: RiskVerdict | null;
  error: string | null;
  lastRequest: AnalyzeRequest | null;
}

const INITIAL: ShieldAnalysisState = {
  status: 'idle',
  stages: [],
  verdict: null,
  error: null,
  lastRequest: null,
};

const CLIENT_TIMEOUT_MS = 45_000;

export function useShieldAnalysis() {
  const [state, setState] = useState<ShieldAnalysisState>(INITIAL);
  const abortRef = useRef<AbortController | null>(null);

  const analyze = useCallback(async (request: AnalyzeRequest) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

    setState({ status: 'running', stages: [], verdict: null, error: null, lastRequest: request });

    const fail = (message: string) =>
      setState((s) => ({ ...s, status: 'error', error: message }));

    try {
      const res = await fetch('/api/shield/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        fail(data?.error ?? 'Không kết nối được máy chủ phân tích. Vui lòng thử lại.');
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      const buffer = createSseBuffer();
      let gotVerdict = false;

      const handle = (events: AnalyzeStreamEvent[]) => {
        for (const event of events) {
          if (event.type === 'stage') {
            setState((s) => ({ ...s, stages: [...s.stages, event] }));
          } else if (event.type === 'verdict') {
            gotVerdict = true;
            setState((s) => ({ ...s, status: 'done', verdict: event.verdict }));
          } else {
            fail(event.message);
          }
        }
      };

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        handle(buffer.push(decoder.decode(value, { stream: true })));
      }
      handle(buffer.flush());

      if (!gotVerdict) {
        setState((s) =>
          s.status === 'error'
            ? s
            : { ...s, status: 'error', error: 'Kết nối bị gián đoạn trước khi có kết quả. Vui lòng thử lại.' },
        );
      }
    } catch (err) {
      if (controller.signal.aborted && abortRef.current !== controller) return; // bị thay bằng lượt mới
      fail(
        controller.signal.aborted
          ? 'Phân tích quá lâu nên đã dừng. Vui lòng thử lại.'
          : 'Mất kết nối mạng. Kiểm tra mạng rồi thử lại.',
      );
      if (!(err instanceof DOMException)) console.error(err);
    } finally {
      clearTimeout(timeout);
    }
  }, []);

  const retry = useCallback(() => {
    if (state.lastRequest) void analyze(state.lastRequest);
  }, [analyze, state.lastRequest]);

  const reset = useCallback(() => {
    const current = abortRef.current;
    abortRef.current = null;
    current?.abort();
    setState(INITIAL);
  }, []);

  return { ...state, analyze, retry, reset };
}
