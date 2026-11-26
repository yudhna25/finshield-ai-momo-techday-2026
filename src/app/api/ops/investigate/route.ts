import { NextResponse } from 'next/server';
import { OpsInvestigateSchema } from '@/shared/schemas';
import type { OpsStreamEvent } from '@/shared/types';
import { getServerRepos } from '@/lib/db';
import { emitOpsRealtimeEvent } from '@/lib/db/ops-events';
import { buildDynamicInvestigation } from '@/lib/db/ops-investigation-service';
import { requireOpsSession } from '@/lib/db/ops-session';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

function encodeSseEvent(event: OpsStreamEvent): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth) return auth.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'INVALID_JSON', message: 'Body JSON không hợp lệ.' },
      { status: 400 },
    );
  }

  const parsed = OpsInvestigateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues.map((i) => i.message).join('; '),
      },
      { status: 400 },
    );
  }

  const repos = getServerRepos();
  const alert = await repos.alerts.getById(parsed.data.alertId);
  if (!alert) {
    return NextResponse.json(
      { error: 'ALERT_NOT_FOUND', message: `Không tìm thấy cảnh báo ${parsed.data.alertId}.` },
      { status: 404 },
    );
  }

  // An approval can contain the alert after this read but before the update.
  if (alert.status === 'NEW') {
    const started = await repos.alerts.updateStatus(alert.id, 'INVESTIGATING', 'NEW');
    if (started) emitOpsRealtimeEvent('alerts_changed');
  }
  const [allAlerts, patterns] = await Promise.all([
    repos.alerts.listAlerts(100),
    repos.patterns.listAll(),
  ]);

  const investigation = buildDynamicInvestigation(alert, allAlerts, patterns);

  let closed = false;
  const abortSignal = request.signal;
  const onAbort = () => {
    closed = true;
  };
  abortSignal?.addEventListener('abort', onAbort, { once: true });

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const safeEnqueue = (evt: OpsStreamEvent): boolean => {
        if (closed || abortSignal?.aborted) return false;
        try {
          controller.enqueue(encodeSseEvent(evt));
          return true;
        } catch {
          closed = true;
          return false;
        }
      };

      const safeClose = () => {
        if (closed) return;
        closed = true;
        try {
          controller.close();
        } catch {
          // Stream already closed/cancelled by client
        }
      };

      try {
        for (const step of investigation.traces) {
          if (!safeEnqueue({ type: 'agent_step', step })) return;
          await sleep(180);
          if (closed || abortSignal?.aborted) return;
        }

        // Persist AI draft policy (status = DRAFT_BY_AI — NEVER auto-ACTIVE!) & dossier
        await repos.policies.saveDraft(investigation.draftPolicy);
        await repos.investigations.saveInvestigation(investigation);
        await repos.audit.append({
          actor: 'AI_AGENT',
          action: 'OPS_3AGENT_INVESTIGATION',
          targetId: investigation.caseId,
          metadata: {
            alertId: alert.id,
            draftPolicyId: investigation.draftPolicy.id,
            draftPolicyCode: investigation.draftPolicy.code,
            nodeCount: investigation.graph.nodes.length,
            triggeredBy: auth.session.analystName,
            sessionId: auth.session.sid,
          },
        });

        safeEnqueue({ type: 'result', result: investigation });
        safeClose();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Lỗi trong quá trình điều tra 3-Agent.';
        safeEnqueue({ type: 'error', message });
        safeClose();
      } finally {
        abortSignal?.removeEventListener('abort', onAbort);
      }
    },
    cancel() {
      closed = true;
      abortSignal?.removeEventListener('abort', onAbort);
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
