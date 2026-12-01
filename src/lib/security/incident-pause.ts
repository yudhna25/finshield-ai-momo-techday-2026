/** Operators control this switch in the deployment environment. */
export function incidentPauseResponse(): Response | undefined {
  if (process.env.FINSHIELD_PAUSE_PUBLIC_INGEST !== '1') return;
  return Response.json({ error: 'Temporarily paused for maintenance' }, {
    status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' },
  });
}
