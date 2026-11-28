export type OpsViewState = 'checking' | 'gate' | 'workspace';

export interface OpsSessionProbeResult {
  authenticated: boolean;
  passcodeRequired: boolean;
  dbMode: string;
  analystName: string | null;
  sessionMode: 'DEMO' | 'VERIFIED' | null;
}

/**
 * Quyết định màn hiển thị trên `/ops` (I5, spec §2.10):
 * - Chưa kiểm tra xong phiên (`!sessionChecked`) → `'checking'` (tuyệt đối không lóe dashboard).
 * - Đã kiểm tra xong và chưa có phiên → `'gate'` (cổng passcode).
 * - Đã có phiên hợp lệ → `'workspace'` (bảng điều khiển chuyên viên).
 */
export function resolveOpsViewState(
  sessionChecked: boolean,
  analystName: string | null,
): OpsViewState {
  if (!sessionChecked) return 'checking';
  return analystName ? 'workspace' : 'gate';
}

export async function fetchOpsSessionState(
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<OpsSessionProbeResult> {
  const res = await fetchImpl('/api/ops/session', { cache: 'no-store', signal });
  if (!res.ok) {
    return {
      authenticated: false,
      passcodeRequired: false,
      dbMode: 'in-memory',
      analystName: null,
      sessionMode: null,
    };
  }
  const data = (await res.json()) as {
    authenticated?: boolean;
    passcodeRequired?: boolean;
    dbMode?: string;
    session?: { analystName?: string; mode?: 'DEMO' | 'VERIFIED' };
  };
  const authenticated = Boolean(data.authenticated && data.session?.analystName);
  return {
    authenticated,
    passcodeRequired: Boolean(data.passcodeRequired),
    dbMode: data.dbMode ?? 'in-memory',
    analystName: authenticated ? String(data.session!.analystName) : null,
    sessionMode: authenticated ? (data.session?.mode ?? 'DEMO') : null,
  };
}
