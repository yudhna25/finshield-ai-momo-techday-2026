import { describe, it, expect } from 'vitest';
import { createSseBuffer, encodeSseEvent, parseSseChunk } from '@/components/shield/sse';

describe('SSE Stream Parser Resilience (Review Focus #5)', () => {
  it('parses valid SSE data frames and safely ignores truncated/malformed frames without throwing', () => {
    const raw = 'data: {"type":"stage","stage":"LAYER1","ms":42}\n\ndata: {broken-json\n\n';
    const events = parseSseChunk(raw);
    expect(events).toHaveLength(1);
    expect(events[0].type).toBe('stage');
  });

  it('ignores JSON frames that are not analyze events', () => {
    expect(parseSseChunk('data: {"hello":"world"}\n\n')).toHaveLength(0);
  });

  it('reassembles a frame split across two network chunks', () => {
    const frame = encodeSseEvent({ type: 'stage', stage: 'VISION_AI', label: 'AI', ms: 900 });
    const buffer = createSseBuffer();
    expect(buffer.push(frame.slice(0, 15))).toHaveLength(0);
    const events = buffer.push(frame.slice(15));
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'stage', stage: 'VISION_AI', ms: 900 });
    expect(buffer.flush()).toHaveLength(0);
  });

  it('keeps Vietnamese text intact through encode/parse', () => {
    const frame = encodeSseEvent({ type: 'error', message: 'Hệ thống đang bận, thử lại sau.' });
    expect(parseSseChunk(frame)[0]).toEqual({ type: 'error', message: 'Hệ thống đang bận, thử lại sau.' });
  });
});
