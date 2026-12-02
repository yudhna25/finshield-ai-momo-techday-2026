/** Operators control this switch in the deployment environment. */
export function incidentPauseResponse(language: 'vi' | 'en' = 'en'): Response | undefined {
  if (process.env.FINSHIELD_PAUSE_PUBLIC_INGEST !== '1') return;
  return Response.json({ error: language === 'vi' ? 'Tính năng này đang tạm dừng. Bạn vui lòng thử lại sau.' : 'Temporarily paused for maintenance' }, {
    status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' },
  });
}
