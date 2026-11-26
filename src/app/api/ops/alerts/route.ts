import { NextResponse } from 'next/server';
import { BatchAlertsSchema } from '@/shared/schemas';
import { getDbMode, getServerRepos } from '@/lib/db';
import { scoreBatchRowDeterministic } from '@/lib/db/batch-scorer';
import {
  CsvValidationError,
  getBatchRowError,
  parseAlertsCsv,
  type ParsedCsvRow,
} from '@/lib/db/csv-parser';
import { emitOpsRealtimeEvent } from '@/lib/db/ops-events';
import { requireOpsSession } from '@/lib/db/ops-session';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const repos = getServerRepos();
    const [alerts, latestEval, activePolicies] = await Promise.all([
      repos.alerts.listAlerts(60),
      repos.evalRuns.getLatest(),
      repos.policies.listActivePolicies(),
    ]);

    return NextResponse.json({
      alerts,
      latestEval: latestEval?.id === 'eval-seed-01' ? null : latestEval,
      activePoliciesCount: activePolicies.length,
      dbMode: getDbMode(),
      analystName: auth.session.analystName,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load alerts';
    return NextResponse.json({ error: 'OPS_ALERTS_LOAD_ERROR', message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = requireOpsSession(request);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const contentType = request.headers.get('content-type') ?? '';
    let rows: ParsedCsvRow[];

    if (contentType.includes('text/csv') || contentType.includes('text/plain')) {
      const csvText = await request.text();
      rows = parseAlertsCsv(csvText);
    } else {
      const body = (await request.json()) as { csv?: string; rows?: unknown };
      if (typeof body?.csv === 'string') {
        rows = parseAlertsCsv(body.csv);
      } else {
        const validated = BatchAlertsSchema.safeParse(body);
        if (!validated.success) {
          return NextResponse.json(
            {
              error: 'VALIDATION_ERROR',
              message: validated.error.issues.map((i) => i.message).join('; '),
            },
            { status: 400 },
          );
        }
        rows = validated.data.rows;
        for (const [index, row] of rows.entries()) {
          const rowError = getBatchRowError(row);
          if (rowError) {
            return NextResponse.json(
              { error: 'VALIDATION_ERROR', message: `Giao dịch ${index + 1}: ${rowError}` },
              { status: 400 },
            );
          }
        }
      }
    }

    const repos = getServerRepos();
    const activePolicies = await repos.policies.listActivePolicies();

    const importedAlerts = [];
    let safeCount = 0;

    for (const row of rows) {
      const scored = scoreBatchRowDeterministic(row, activePolicies);
      if (scored.riskScore >= 30) {
        const saved = await repos.alerts.upsertAlert(scored);
        importedAlerts.push(saved);
      } else {
        safeCount += 1;
      }
    }

    await repos.audit.append({
      actor: 'HUMAN_ANALYST',
      action: 'BATCH_IMPORT_ALERTS',
      metadata: {
        analystName: auth.session.analystName,
        sessionId: auth.session.sid,
        totalRows: rows.length,
        flaggedCount: importedAlerts.length,
        safeCount,
        costVnd: 0,
      },
    });

    if (importedAlerts.length > 0) {
      emitOpsRealtimeEvent('alerts_changed');
    }

    return NextResponse.json(
      {
        totalRows: rows.length,
        flaggedCount: importedAlerts.length,
        safeCount,
        costVnd: 0,
        alerts: importedAlerts,
      },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof CsvValidationError) {
      return NextResponse.json(
        { error: 'BATCH_PARSE_ERROR', message: err.message },
        { status: 400 },
      );
    }
    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'BATCH_PARSE_ERROR', message: 'Body JSON không hợp lệ.' },
        { status: 400 },
      );
    }
    const message = err instanceof Error ? err.message : 'Failed to import batch';
    return NextResponse.json(
      { error: 'BATCH_IMPORT_ERROR', message },
      { status: 500 },
    );
  }
}
