/** Count bytes from the stream, including requests without a Content-Length. */
export async function readBoundedJson(request: Request, maxBytes: number): Promise<
  { ok: true; value: unknown } | { ok: false; status: 400 | 413 }
> {
  const stream = request.body;
  if (!stream) return { ok: false, status: 400 };
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  function oversized() {
    void reader.cancel().catch(() => {});
    return { ok: false, status: 413 } as const;
  }
  try {
    if (Number(request.headers.get('content-length')) > maxBytes) return oversized();
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > maxBytes) return oversized();
      text += decoder.decode(chunk.value, { stream: true });
    }
    return { ok: true, value: JSON.parse(text + decoder.decode()) };
  } catch {
    return { ok: false, status: 400 };
  } finally {
    reader.releaseLock();
  }
}
