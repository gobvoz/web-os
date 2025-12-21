export type EventHandler = (payload: EventPayload, ctx: EventContext) => void | Promise<void>;

export type EventPayload = any;

export interface EventContext {
  channel: string;
  sender?: string;
  timestamp: number;
}

export type Middleware = (
  payload: EventPayload,
  ctx: EventContext,
  next: () => Promise<void>,
) => void | Promise<void>;
