export type EventHandler = (payload: EventPayload, ctx: EventContext) => void | Promise<void>;

export type EventPayload = any;

export interface EventContext {
  channel: string;
  sender: string; // Always present - defaults to 'kernel' if not specified
  timestamp: number;
  blocked?: boolean; // Set by middleware to block handler execution
  blockReason?: string; // Reason why event was blocked
}

export type Middleware = (
  payload: EventPayload,
  ctx: EventContext,
  next: () => Promise<void>,
) => void | Promise<void>;
