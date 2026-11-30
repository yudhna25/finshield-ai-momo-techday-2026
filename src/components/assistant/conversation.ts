import type { AssistantBody } from '@/app/api/assistant/_lib/handler';
import { resolveAssistantIntent, type Intent } from '@/lib/assistant/router';

export function createAssistantConversation<Result extends { intent: Intent }>(transport: (body: AssistantBody) => Promise<Result>) {
  let mode: Intent | undefined;
  return {
    get mode() { return mode; },
    select(intent?: Intent) {
      mode = intent === 'ANALYZE' || intent === 'CHARITY' || intent === 'DRAFT_POST' ? intent : undefined;
    },
    async send(body: AssistantBody) {
      if (body.chip) this.select(body.chip);
      const { chip: explicit, ...rest } = body;
      const pending = explicit ?? mode;
      const chip = pending && resolveAssistantIntent(body.message ?? '', pending) === pending ? pending : undefined;
      const result = await transport({ ...rest, ...(chip ? { chip } : {}) });
      // Retain selection on a failed request; consume it once content was successfully processed.
      if (body.message?.trim()) mode = undefined;
      return result;
    },
  };
}
