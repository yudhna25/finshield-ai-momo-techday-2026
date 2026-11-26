import { ReportEscalateSchema } from '@/shared/schemas';
import type { FinShieldRepos } from '@/shared/db-interfaces';

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/**
 * POST /api/shield/report — người dùng bấm "Báo cáo ưu tiên".
 * Chỉ NÂNG CẤP cảnh báo AUTO_SIGNAL đã có (theo `verdictId`) thành `user_reported = true`,
 * không tạo dòng mới, nên bấm nhiều lần cũng không sinh bản ghi trùng trên /ops.
 */
export async function handleReportEscalate(
  body: unknown,
  deps: { repos: Pick<FinShieldRepos, 'alerts'> & Partial<Pick<FinShieldRepos, 'audit'>> },
): Promise<Response> {
  const parsed = ReportEscalateSchema.safeParse(body);
  if (!parsed.success) return json(400, { error: 'Thiếu mã kết quả kiểm tra.' });

  const alert = await deps.repos.alerts.escalateUserReport(parsed.data.verdictId);
  if (!alert) {
    return json(404, { error: 'Không tìm thấy kết quả kiểm tra này. Hãy bấm "Kiểm tra ngay" lại rồi báo cáo.' });
  }

  try {
    await deps.repos.audit?.append({ actor: 'CONSUMER', action: 'USER_REPORT_ESCALATED', targetId: alert.id });
  } catch (err) {
    console.error('[shield/report] audit failed', err);
  }
  return json(200, { reported: true, alertId: alert.id });
}
