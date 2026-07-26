type Listener = (data: unknown) => void;

class EventBus {
  private listeners: Map<string, Set<Listener>> = new Map();

  subscribe(channel: string, listener: Listener): () => void {
    if (!this.listeners.has(channel)) {
      this.listeners.set(channel, new Set());
    }
    this.listeners.get(channel)!.add(listener);
    return () => {
      this.listeners.get(channel)?.delete(listener);
    };
  }

  publish(channel: string, data: unknown): void {
    this.listeners.get(channel)?.forEach((listener) => {
      try {
        listener(data);
      } catch (e) {
        console.error('[eventBus] listener error', e);
      }
    });
  }
}

const globalForBus = globalThis as unknown as { __ewaBus?: EventBus };
export const eventBus = globalForBus.__ewaBus ?? new EventBus();
if (process.env.NODE_ENV !== 'production') {
  globalForBus.__ewaBus = eventBus;
}
