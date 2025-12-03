export interface EventPayload<T = any> {
  type: string;
  data?: T;
}

type EventHandler<T = any> = (payload: EventPayload<T>) => void | Promise<void>;

export class EventBus {
  private listeners: Map<string, Set<EventHandler>> = new Map();
  private middleware: Array<(payload: EventPayload) => EventPayload | Promise<EventPayload>> = [];

  on(event: string, handler: EventHandler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
  }

  off(event: string, handler: EventHandler) {
    this.listeners.get(event)?.delete(handler);
  }

  use(mw: (payload: EventPayload) => EventPayload | Promise<EventPayload>) {
    this.middleware.push(mw);
  }

  async emit(event: string, data?: any) {
    let payload: EventPayload = { type: event, data };

    // middleware pipeline
    for (const mw of this.middleware) {
      payload = await mw(payload);
    }

    const handlers = this.listeners.get(event);
    if (!handlers) return;

    for (const handler of handlers) {
      await handler(payload);
    }
  }
}
