import { describe, expect, it, vi } from 'vitest';
import { createAssistantConversation } from '@/components/assistant/conversation';
import { handleAssistant } from '@/app/api/assistant/_lib/handler';
import { createInMemoryRepos } from '@/shared/in-memory-repos';

const deviceId = 'synthetic-conversation-a';
describe('assistant client conversation lifecycle', () => {
  it.each(['ANALYZE', 'CHARITY', 'DRAFT_POST'] as const)('consumes %s after processing content so the next typed turn can recover', async (chip) => {
    const transport = vi.fn(async (body: Parameters<typeof handleAssistant>[0]) =>
      handleAssistant(body, { repos: createInMemoryRepos(), hmacSecret: 'test', deepseekCall: null }));
    const conversation = createAssistantConversation(transport);
    await conversation.send({ deviceId, chip });
    expect(conversation.mode).toBe(chip);
    const sample = await conversation.send({ deviceId, message: 'Họ gửi tin: “Chuyển khoản trước khi nhận hàng”' });
    expect(sample.intent).toBe(chip);
    expect(conversation.mode).toBeUndefined();
    const recovery = await conversation.send({ deviceId, message: 'Tôi vừa bị lừa. Giờ tôi phải làm gì?' });
    expect(recovery.intent).toBe('RECOVERY');
    expect(transport.mock.calls[2][0]).not.toHaveProperty('chip');
  });

  it('keeps context on a failed content request and consumes it on successful retry', async () => {
    let fail = false;
    const transport = vi.fn(async (body: Parameters<typeof handleAssistant>[0]) => {
      if (fail) throw new Error('offline');
      return handleAssistant(body, { repos: createInMemoryRepos(), hmacSecret: 'test', deepseekCall: null });
    });
    const conversation = createAssistantConversation(transport);
    await conversation.send({ deviceId, chip: 'CHARITY' });
    fail = true;
    await expect(conversation.send({ deviceId, message: 'Xem lời kêu gọi này giúp tôi.' })).rejects.toThrow('offline');
    expect(conversation.mode).toBe('CHARITY');
    fail = false;
    await conversation.send({ deviceId, message: 'Xem lời kêu gọi này giúp tôi.' });
    expect(conversation.mode).toBeUndefined();
  });

  it('lets urgent victim status override even a chip that has not been consumed', async () => {
    const transport = vi.fn(async (body: Parameters<typeof handleAssistant>[0]) =>
      handleAssistant(body, { repos: createInMemoryRepos(), hmacSecret: 'test', deepseekCall: null }));
    const conversation = createAssistantConversation(transport);
    await conversation.send({ deviceId, chip: 'ANALYZE' });
    const response = await conversation.send({ deviceId, message: 'Tôi vừa bị lừa. Tin nhắn: “Bạn đã bị lừa”' });
    expect(response.intent).toBe('RECOVERY');
    expect(transport.mock.calls[1][0]).not.toHaveProperty('chip');
    const quote = await conversation.send({ deviceId, message: 'Tin nhắn: “Bạn đã bị lừa, bấm vào đây”' });
    expect(quote.intent).toBe('ANALYZE');
  });
});
