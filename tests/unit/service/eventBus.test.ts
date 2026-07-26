import { describe, it, expect, vi } from 'vitest';

// Isolate: create a fresh EventBus for each test
class EventBus {
  private listeners: Map<string, Set<(data: unknown) => void>> = new Map();

  subscribe(channel: string, listener: (data: unknown) => void): () => void {
    if (!this.listeners.has(channel)) {
      this.listeners.set(channel, new Set());
    }
    this.listeners.get(channel)!.add(listener);
    return () => {
      this.listeners.get(channel)?.delete(listener);
    };
  }

  publish(channel: string, data: unknown): void {
    this.listeners.get(channel)?.forEach((l) => l(data));
  }
}

describe('EventBus', () => {
  it('calls listener when event published on subscribed channel', () => {
    const bus = new EventBus();
    const listener = vi.fn();
    bus.subscribe('ewa', listener);
    bus.publish('ewa', { type: 'WageAccrued', amount: '8000000' });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ type: 'WageAccrued', amount: '8000000' });
  });

  it('does not call listener for other channels', () => {
    const bus = new EventBus();
    const listener = vi.fn();
    bus.subscribe('ewa', listener);
    bus.publish('other', { type: 'irrelevant' });
    expect(listener).not.toHaveBeenCalled();
  });

  it('unsubscribe stops receiving events', () => {
    const bus = new EventBus();
    const listener = vi.fn();
    const unsub = bus.subscribe('ewa', listener);
    bus.publish('ewa', { type: 'first' });
    unsub();
    bus.publish('ewa', { type: 'second' });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('supports multiple listeners on same channel', () => {
    const bus = new EventBus();
    const l1 = vi.fn();
    const l2 = vi.fn();
    bus.subscribe('ewa', l1);
    bus.subscribe('ewa', l2);
    bus.publish('ewa', { type: 'test' });
    expect(l1).toHaveBeenCalledTimes(1);
    expect(l2).toHaveBeenCalledTimes(1);
  });

  it('supports multiple channels independently', () => {
    const bus = new EventBus();
    const l1 = vi.fn();
    const l2 = vi.fn();
    bus.subscribe('ewa', l1);
    bus.subscribe('other', l2);
    bus.publish('ewa', { a: 1 });
    expect(l1).toHaveBeenCalledTimes(1);
    expect(l2).not.toHaveBeenCalled();
  });

  it('publishing to channel with no listeners is safe', () => {
    const bus = new EventBus();
    expect(() => bus.publish('ewa', { type: 'test' })).not.toThrow();
  });
});
