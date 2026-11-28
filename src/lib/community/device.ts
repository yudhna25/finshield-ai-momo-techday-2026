import { redactPii } from '@/lib/detectors/pii-redactor';

export function hashDeviceId(rawId: string, secret: string): string {
  if (!/^[A-Za-z0-9-]{16,64}$/.test(rawId)) throw new Error('Invalid community device id.');
  const { deviceHash } = redactPii({ clientSessionId: rawId }, secret);
  if (!deviceHash) throw new Error('Could not hash community device id.');
  return deviceHash;
}
