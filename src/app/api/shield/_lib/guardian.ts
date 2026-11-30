import { createHash } from 'node:crypto';
import { GuardianCreateSchema, GuardianRespondSchema } from '@/shared/schemas';
import { RISK_LEVEL_LABELS_VI } from '@/shared/constants';
import { typologyLabelVi } from '@/lib/typology-display';
import type { FinShieldRepos } from '@/shared/db-interfaces';
import type { GuardianApprovalRequest, GuardianDecisionStatus, ScamAlertRecord } from '@/shared/types';
import { ON_CALL_SUMMARY_LINE } from '@/components/shield/guardian-message';
import {
  ESCALATED_STOP_CODE,
  isGuardianNudgeCode,
  NUDGE_MAX_PER_LINK,
  NUDGE_MIN_INTERVAL_MS,
  type GuardianNudge,
  type StoredGuardianEvent,
} from '@/components/shield/guardian-nudges';
import type { GuardianNudgeStore } from './guardian-nudges-store';
import type { GuardianEscalator } from './guardian-escalation';
import { redactPii } from './redact';

/** Token do repo sinh ra: 16 byte ngẫu nhiên dạng hex. Chặn sớm mọi chuỗi lạ. */
const TOKEN_PATTERN = /^[a-f0-9]{32}$/;

export type GuardianDecision = Exclude<GuardianDecisionStatus, 'PENDING'>;

/** Phần được phép hiện cho người thân (không có alertId / requestId nội bộ). */
export interface GuardianPublicView {
  senderAlias: string;
  guardianName: string;
  amountVnd: number;
  riskSummary: string;
  status: GuardianDecisionStatus;
  expiresAt: string;
  respondedAt?: string;
  /** Lúc tạo yêu cầu: người thân biết tin này mới hay đã cũ. */
  createdAt: string;
  /**
   * Cặp từ đối chiếu (vd "Mèo Vàng") hiện ở CẢ màn hình người gửi lẫn trang người thân, đọc cho nhau qua
   * điện thoại để chắc link là thật. Cố ý dùng chữ, KHÔNG dùng số: người lớn tuổi được dạy không bao giờ
   * đọc dãy số trên màn hình (OTP) cho ai.
   */
  verificationCode: string;
  /** Lời nhắn nhanh người thân đã gửi (câu soạn sẵn), cũ trước mới sau. */
  nudges: GuardianNudge[];
  /** true khi người thân đã nâng từ "Tôi đã gọi nói chuyện" lên "Khuyên DỪNG". */
  escalated: boolean;
}

/** Từ ngắn, quen thuộc, khó nghe nhầm qua điện thoại. 16 × 8 = 128 cặp. */
const CODE_NOUNS = ['Mèo', 'Chó', 'Gà', 'Vịt', 'Cá', 'Chim', 'Trâu', 'Ngựa', 'Thỏ', 'Rùa', 'Ong', 'Bướm', 'Voi', 'Hổ', 'Gấu', 'Cò'];
const CODE_COLORS = ['Vàng', 'Xanh', 'Đỏ', 'Tím', 'Trắng', 'Nâu', 'Hồng', 'Cam'];

/**
 * Cặp từ đối chiếu suy ra từ token (không cần thêm cột DB). Ai có link đều thấy — đó là chủ ý:
 * kẻ mạo danh gửi link của chính họ sẽ có cặp từ khác với màn hình của người thân thật.
 */
export function guardianVerificationCode(token: string): string {
  const digest = createHash('sha256').update(`finshield-guardian:${token}`).digest();
  return `${CODE_NOUNS[digest[0] % CODE_NOUNS.length]} ${CODE_COLORS[digest[1] % CODE_COLORS.length]}`;
}

export interface GuardianDeps {
  repos: Pick<FinShieldRepos, 'alerts' | 'guardian'> &
    Partial<Pick<FinShieldRepos, 'audit'>> & {
      alerts: FinShieldRepos['alerts'] & {
        getByVerdictId?: (verdictId: string) => Promise<ScamAlertRecord | null>;
      };
    };
  /** Kho lời nhắn nhanh; bỏ trống thì coi như chưa có lời nhắn nào. */
  nudges?: GuardianNudgeStore;
  now?: () => Date;
  /** Cấp JWT ngắn hạn gắn claim `guardian_token` cho kênh Supabase Private Broadcast. */
  mintRealtimeJwt?: (token: string, ttlSeconds: number) => string | null;
}

/** Phát sự kiện realtime cho người gửi (Supabase Broadcast nếu đã cấu hình). */
export type GuardianEventEmitter = (
  token: string,
  event: 'decision' | 'nudge',
  payload: Record<string, unknown>,
) => Promise<unknown>;

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Ghi nhật ký không được làm hỏng thao tác chính (đã lưu xong) của người dùng. */
async function safeAudit(deps: GuardianDeps, entry: { actor: 'CONSUMER' | 'GUARDIAN'; action: string; targetId?: string }) {
  try {
    await deps.repos.audit?.append(entry);
  } catch (err) {
    console.error('[shield/guardian] audit failed', err);
  }
}

const cleanName = (value: string) => value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * `events` là mọi thứ trong kho lời nhắn (4 câu soạn sẵn + sự kiện nội bộ ESCALATED_STOP).
 * Trạng thái hiển thị chỉ có thể NÂNG lên "Khuyên DỪNG", không bao giờ hạ xuống.
 */
export function toGuardianPublicView(req: GuardianApprovalRequest, events: StoredGuardianEvent[] = []): GuardianPublicView {
  const escalated = events.some((e) => e.code === ESCALATED_STOP_CODE);
  const nudges = events.filter((e): e is GuardianNudge => e.code !== ESCALATED_STOP_CODE);
  return {
    nudges,
    escalated,
    senderAlias: req.senderAlias,
    guardianName: req.guardianName,
    amountVnd: req.amountVnd,
    riskSummary: req.riskSummary,
    status: escalated ? 'REJECTED_STOP_TRANSFER' : req.status,
    expiresAt: req.expiresAt,
    respondedAt: req.respondedAt,
    createdAt: req.createdAt,
    verificationCode: guardianVerificationCode(req.shareToken),
  };
}

/**
 * Tóm tắt rủi ro cho người thân, dựng từ cảnh báo ĐÃ LƯU trên máy chủ (đã che PII):
 * dòng 1 là mức rủi ro, (nếu có) dòng "đang nghe điện thoại với người lạ", rồi tối đa 3 bằng chứng.
 */
export function buildRiskSummary(
  alert: Pick<ScamAlertRecord, 'riskScore' | 'riskLevel' | 'typology' | 'signals'>,
  options: { senderOnCall?: boolean } = {},
): string {
  const head = `${alert.riskScore}/100 — ${RISK_LEVEL_LABELS_VI[alert.riskLevel]} · ${typologyLabelVi(alert)}`;
  const evidence = alert.signals
    .filter((s) => s.severity !== 'SAFE')
    .slice(0, 3)
    .map((s) => redactPii(s.title));
  return [head, ...(options.senderOnCall ? [ON_CALL_SUMMARY_LINE] : []), ...evidence].join('\n').slice(0, 500);
}

async function findAlertByVerdictId(repos: GuardianDeps['repos'], verdictId: string) {
  if (repos.alerts.getByVerdictId) {
    return repos.alerts.getByVerdictId(verdictId);
  }
  return (await repos.alerts.listAlerts(500)).find((a) => a.verdictId === verdictId) ?? null;
}

/**
 * POST /api/shield/guardian — tạo link nhờ người thân đồng duyệt.
 * `alertId` trong body là `verdictId` của kết quả. Số tiền và tóm tắt rủi ro lấy từ cảnh báo
 * đã lưu, KHÔNG lấy theo body, để không ai dùng trang của FinShield gửi nội dung tự bịa cho người thân.
 */
export async function handleGuardianCreate(
  body: unknown,
  deps: GuardianDeps & { allowCreate?: () => boolean },
): Promise<Response> {
  // Chặn việc dùng FinShield để rải hàng loạt link "người thân sắp mất tiền" gây hoảng.
  if (deps.allowCreate && !deps.allowCreate()) {
    return json(429, { error: 'Bạn vừa tạo nhiều link liên tiếp. Hãy gọi điện trực tiếp cho người thân, hoặc thử lại sau ít phút.' });
  }
  const parsed = GuardianCreateSchema.safeParse(body);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    if (field === 'senderAlias') return json(400, { error: 'Hãy nhập tên của bạn (tối đa 80 ký tự).' });
    if (field === 'guardianName') return json(400, { error: 'Hãy nhập tên người thân (tối đa 80 ký tự).' });
    return json(400, { error: 'Thông tin gửi lên không hợp lệ.' });
  }
  const senderAlias = cleanName(parsed.data.senderAlias);
  const guardianName = cleanName(parsed.data.guardianName);
  if (!senderAlias || !guardianName) return json(400, { error: 'Hãy nhập đủ tên của bạn và tên người thân.' });

  const alert = await findAlertByVerdictId(deps.repos, parsed.data.alertId);
  if (!alert) {
    return json(404, { error: 'Không tìm thấy kết quả kiểm tra này. Hãy bấm "Kiểm tra ngay" lại rồi thử lần nữa.' });
  }

  // Cờ "đang nghe điện thoại với người lạ" do người gửi tự đánh dấu (ngoài schema chung).
  // Lấy từ trình duyệt là chấp nhận được: nó chỉ THÊM cảnh báo cho người thân, không thể dùng để trấn an.
  const senderOnCall =
    typeof body === 'object' && body !== null && (body as { isOnSuspiciousCall?: unknown }).isOnSuspiciousCall === true;

  const created = await deps.repos.guardian.createRequest({
    alertId: alert.id,
    senderAlias,
    guardianName,
    amountVnd: alert.amountVnd ?? 0,
    riskSummary: buildRiskSummary(alert, { senderOnCall }),
  });
  await safeAudit(deps, { actor: 'CONSUMER', action: 'GUARDIAN_REQUEST_CREATED', targetId: alert.id });

  return json(201, { shareToken: created.shareToken, expiresAt: created.expiresAt, request: toGuardianPublicView(created) });
}

/** GET /api/shield/guardian/[token] — 404 không có, 410 hết hạn (khi chưa trả lời); đã trả lời vẫn trả 200 kèm kết quả. */
export async function handleGuardianGet(token: string, deps: GuardianDeps): Promise<Response> {
  if (!TOKEN_PATTERN.test(token)) return json(404, { error: 'Link không tồn tại.' });
  const found = await deps.repos.guardian.getByToken(token);
  if (!found) return json(404, { error: 'Link không tồn tại.' });
  const now = deps.now?.() ?? new Date();
  const nudges = (await deps.nudges?.list(token)) ?? [];
  const remainingSeconds = Math.floor((Date.parse(found.expiresAt) - now.getTime()) / 1000);
  if (found.status === 'PENDING' && Date.parse(found.expiresAt) <= now.getTime()) {
    return json(410, { error: 'Link đã hết hạn sau 30 phút.', request: toGuardianPublicView(found, nudges) });
  }
  const realtimeAccessToken =
    remainingSeconds >= 1 ? deps.mintRealtimeJwt?.(token, remainingSeconds) ?? undefined : undefined;
  return json(200, {
    request: toGuardianPublicView(found, nudges),
    ...(realtimeAccessToken ? { realtimeAccessToken } : {}),
  });
}

/**
 * POST /api/shield/guardian/[token]/nudge — người thân gửi 1 câu nhắn SOẠN SẴN tới màn hình người gửi.
 * Gửi được nhiều lần (kể cả sau khi đã trả lời) cho tới khi link hết hạn.
 * 400 mã câu lạ, 404 link sai, 410 hết hạn, 429 gửi quá nhanh / quá nhiều.
 */
export async function handleGuardianNudge(
  token: string,
  body: unknown,
  deps: GuardianDeps & { nudges: GuardianNudgeStore; emitGuardianEvent: GuardianEventEmitter },
): Promise<Response> {
  if (!TOKEN_PATTERN.test(token)) return json(404, { error: 'Link không tồn tại.' });
  const code = typeof body === 'object' && body !== null ? (body as { nudge?: unknown }).nudge : undefined;
  if (!isGuardianNudgeCode(code)) return json(400, { error: 'Lời nhắn không hợp lệ.' });

  const found = await deps.repos.guardian.getByToken(token);
  if (!found) return json(404, { error: 'Link không tồn tại.' });
  const now = deps.now?.() ?? new Date();
  if (new Date(found.expiresAt) <= now) return json(410, { error: 'Link đã hết hạn sau 30 phút.' });

  // Chỉ đếm lời nhắn thật; sự kiện nội bộ ESCALATED_STOP không được ăn vào giới hạn 3 giây / 20 tin.
  const existing = (await deps.nudges.list(token)).filter((e) => e.code !== ESCALATED_STOP_CODE);
  const last = existing.at(-1);
  if (existing.length >= NUDGE_MAX_PER_LINK) {
    return json(429, { error: 'Đã gửi quá nhiều lời nhắn. Hãy thử gọi điện hoặc đến tận nơi.' });
  }
  if (last && now.getTime() - new Date(last.sentAt).getTime() < NUDGE_MIN_INTERVAL_MS) {
    return json(429, { error: 'Vừa gửi xong, chờ vài giây rồi gửi tiếp.' });
  }

  const nudges = await deps.nudges.add(token, code, now);
  try {
    await deps.emitGuardianEvent(token, 'nudge', { nudge: code });
  } catch (err) {
    console.error('[shield/guardian] nudge broadcast failed', err); // người gửi vẫn nhận qua hỏi lại định kỳ
  }
  await safeAudit(deps, { actor: 'GUARDIAN', action: `GUARDIAN_NUDGE_${code}`, targetId: found.alertId });
  return json(200, { request: toGuardianPublicView(found, nudges) });
}

/**
 * Ý nghĩa 2 lựa chọn (giữ giá trị enum của schema chung):
 * - REJECTED_STOP_TRANSFER: người thân khuyên DỪNG giao dịch.
 * - APPROVED: người thân "đã gọi nói chuyện với người gửi". KHÔNG có nghĩa giao dịch an toàn —
 *   giao diện không bao giờ hiện chữ "an toàn" từ lựa chọn này, vì kẻ gian có thể tự bấm nếu
 *   ép nạn nhân gửi link cho chúng.
 */
const AUDIT_ACTION: Record<GuardianDecision, string> = {
  REJECTED_STOP_TRANSFER: 'GUARDIAN_ADVISED_STOP',
  APPROVED: 'GUARDIAN_CALLED_SENDER',
};

/**
 * POST /api/shield/guardian/[token] — người thân trả lời.
 * Trả lời 1 lần, NGOẠI TRỪ được nâng "đã gọi" → "Khuyên DỪNG". 409 nếu đã trả lời (và không phải nâng mức),
 * 410 nếu quá 30 phút. Thành công thì phát Realtime Broadcast cho người gửi.
 */
export async function handleGuardianRespond(
  token: string,
  body: unknown,
  deps: GuardianDeps & {
    emitGuardianBroadcast: (token: string, decision: GuardianDecision) => Promise<unknown>;
    /** Có Supabase: nâng APPROVED → DỪNG nguyên tử trong DB. Không có: dùng sự kiện ESCALATED_STOP trong kho lời nhắn. */
    escalateToStop?: GuardianEscalator;
  },
): Promise<Response> {
  if (!TOKEN_PATTERN.test(token)) return json(404, { error: 'Link không tồn tại.' });
  const parsed = GuardianRespondSchema.safeParse(body);
  if (!parsed.success) return json(400, { error: 'Lựa chọn không hợp lệ.' });

  const found = await deps.repos.guardian.getByToken(token);
  if (!found) return json(404, { error: 'Link không tồn tại.' });
  const events = (await deps.nudges?.list(token)) ?? [];
  const view = toGuardianPublicView(found, events);
  const now = deps.now?.() ?? new Date();

  // Chống "đốt link": kẻ gian cầm link bấm "Tôi đã gọi nói chuyện" trước để người thân thật không bấm
  // DỪNG được nữa. Vì vậy cho phép NÂNG từ "đã gọi" lên "Khuyên DỪNG" (không bao giờ hạ xuống).
  if (view.status === 'APPROVED' && parsed.data.decision === 'REJECTED_STOP_TRANSFER') {
    if (new Date(found.expiresAt) <= now) {
      return json(410, { error: 'Link đã hết hạn sau 30 phút.', request: view });
    }
    let escalatedView: GuardianPublicView;
    try {
      if (deps.escalateToStop) {
        // Supabase: UPDATE nguyên tử APPROVED → DỪNG ngay trong guardian_requests.
        const ok = await deps.escalateToStop(token, now);
        const latest = (await deps.repos.guardian.getByToken(token)) ?? found;
        escalatedView = toGuardianPublicView(latest, events);
        if (!ok) return json(409, { error: 'Link này đã được trả lời rồi.', request: escalatedView });
      } else if (deps.nudges) {
        // Demo in-memory: ghi sự kiện nội bộ ESCALATED_STOP trong kho lời nhắn.
        escalatedView = toGuardianPublicView(found, await deps.nudges.add(token, ESCALATED_STOP_CODE, now));
      } else {
        return json(409, { error: 'Link này đã được trả lời rồi.', request: view });
      }
    } catch (err) {
      console.error('[shield/guardian] escalation not persisted', err);
      return json(503, {
        error: 'Chưa ghi nhận được lời khuyên DỪNG. Hãy bấm lời nhắn “Tắt cuộc gọi, gọi lại cho tôi” ở dưới.',
        request: view,
      });
    }
    try {
      await deps.emitGuardianBroadcast(token, 'REJECTED_STOP_TRANSFER');
    } catch (err) {
      console.error('[shield/guardian] broadcast failed', err);
    }
    await safeAudit(deps, { actor: 'GUARDIAN', action: 'GUARDIAN_ESCALATED_STOP', targetId: found.alertId });
    return json(200, { request: { ...escalatedView, escalated: true } });
  }

  // Kiểm tra "đã trả lời" trước "hết hạn": người đã bấm rồi thì nên thấy câu trả lời của mình.
  if (view.status !== 'PENDING') {
    return json(409, { error: 'Link này đã được trả lời rồi.', request: view });
  }
  if (new Date(found.expiresAt) <= now) {
    return json(410, { error: 'Link đã hết hạn sau 30 phút.', request: view });
  }

  let updated: GuardianApprovalRequest;
  try {
    updated = await deps.repos.guardian.respondByToken(token, parsed.data.decision);
  } catch (err) {
    // Hai người cùng bấm một lúc: repo là nơi quyết định cuối cùng.
    const name = err instanceof Error ? err.name : '';
    if (name === 'GuardianAlreadyRespondedError') return json(409, { error: 'Link này đã được trả lời rồi.' });
    if (name === 'GuardianExpiredError') return json(410, { error: 'Link đã hết hạn sau 30 phút.' });
    if (name === 'GuardianNotFoundError') return json(404, { error: 'Link không tồn tại.' });
    throw err;
  }

  try {
    await deps.emitGuardianBroadcast(token, parsed.data.decision);
  } catch (err) {
    // Người gửi vẫn nhận được nhờ cơ chế hỏi lại định kỳ; không làm hỏng câu trả lời của người thân.
    console.error('[shield/guardian] broadcast failed', err);
  }
  await safeAudit(deps, { actor: 'GUARDIAN', action: AUDIT_ACTION[parsed.data.decision], targetId: found.alertId });

  return json(200, { request: toGuardianPublicView(updated, (await deps.nudges?.list(token)) ?? []) });
}
