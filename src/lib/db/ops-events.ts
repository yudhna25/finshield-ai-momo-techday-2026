import { EventEmitter } from 'node:events';

export type OpsRealtimeEventType = 'alerts_changed' | 'policies_changed';

export interface OpsRealtimeEvent {
  type: OpsRealtimeEventType;
  timestamp: string;
}

const globalForOpsBus = globalThis as unknown as {
  __finshieldOpsBus?: EventEmitter;
};

function getOpsBus(): EventEmitter {
  if (!globalForOpsBus.__finshieldOpsBus) {
    const bus = new EventEmitter();
    bus.setMaxListeners(100);
    globalForOpsBus.__finshieldOpsBus = bus;
  }
  return globalForOpsBus.__finshieldOpsBus;
}

export function emitOpsRealtimeEvent(type: OpsRealtimeEventType): void {
  const payload: OpsRealtimeEvent = {
    type,
    timestamp: new Date().toISOString(),
  };
  getOpsBus().emit('ops_event', payload);
}

export function subscribeOpsRealtimeEvents(
  listener: (event: OpsRealtimeEvent) => void,
): () => void {
  const bus = getOpsBus();
  bus.on('ops_event', listener);
  return () => {
    bus.off('ops_event', listener);
  };
}
