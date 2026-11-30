export const NUDGES = ['Bạn vừa bị lừa? Báo cáo ngay', 'Nhận được tin nhắn lạ? Hỏi mình nhé', 'Định quyên góp? Kiểm tra tài khoản trước'];
export function nudgeSchedule({ reducedMotion, dismissed, shownCount }: { reducedMotion: boolean; dismissed: boolean; shownCount: number }): { delayMs: number; visibleMs: number; index: number } | null {
  if (reducedMotion || dismissed || !Number.isInteger(shownCount) || shownCount < 0 || shownCount >= 3) return null;
  return { delayMs: 20_000, visibleMs: 6_000, index: shownCount };
}
