import { COMMUNITY_BODY_MAX, COMMUNITY_TITLE_MAX } from '@/shared/constants';
import { COMPOSER_PREFILL_KEY } from './community-copy';
import type { CommunityDraft } from './draft-from-verdict';
import { sanitizeAssistantDraft } from '@/lib/assistant/privacy';

export function consumeComposerPrefill(
  search: string,
  storage: Pick<Storage, 'getItem' | 'removeItem'>,
): CommunityDraft | null {
  if (new URLSearchParams(search).get('soan-canh-bao') !== '1') return null;
  try {
    const raw = storage.getItem(COMPOSER_PREFILL_KEY);
    storage.removeItem(COMPOSER_PREFILL_KEY);
    const draft: unknown = raw ? JSON.parse(raw) : null;
    if (!draft || typeof draft !== 'object' || !('title' in draft) || !('body' in draft)
      || typeof draft.title !== 'string' || typeof draft.body !== 'string') return null;
    return sanitizeAssistantDraft({ title: draft.title.slice(0, COMMUNITY_TITLE_MAX), body: draft.body.slice(0, COMMUNITY_BODY_MAX) });
  } catch {
    return null;
  }
}
