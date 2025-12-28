import { AuditLogger } from '@core/security/audit-logger';
import { EventContext, EventHandler, EventPayload, Middleware } from './types/event-bus.type';
import { createChannelAllowed } from './middlewares/channel-allowed.middleware';
import { logKernelChannel } from './middlewares/log-kernel-channel.middleware';
import { whiteListKernel } from './middlewares/white-list-kernel.middleware';
import { whiteListVfs } from './middlewares/white-list-vfs.middleware';

export class EventBus {
  private handlers = new Map<string, Set<EventHandler>>();
  private middlewares: Middleware[] = [];

  // Optional resolver and audit logger - can be set by kernel after AppRegistry is initialized
  private appResolver?: (id: string) => any;
  private auditLogger?: AuditLogger;

  constructor() {
    this.use(
      createChannelAllowed(
        () => this.appResolver,
        () => this.auditLogger,
      ),
    );
    this.use(whiteListKernel);
    this.use(logKernelChannel);
    this.use(whiteListVfs);
  }

  // Allow kernel to provide a resolver once AppRegistry is ready
  setAppResolver(resolver: (id: string) => any) {
    this.appResolver = resolver;
  }

  setAuditLogger(audit: AuditLogger) {
    this.auditLogger = audit;
  }

  on(channel: string, handler: EventHandler) {
    if (!this.handlers.has(channel)) {
      this.handlers.set(channel, new Set());
    }
    this.handlers.get(channel)!.add(handler);
  }

  off(channel: string, handler: EventHandler) {
    this.handlers.get(channel)?.delete(handler);
  }

  use(mw: Middleware) {
    this.middlewares.push(mw);
  }

  async emit(channel: string, payload: EventPayload, sender?: string) {
    const ctx: EventContext = {
      channel,
      sender,
      timestamp: Date.now(),
    };

    const handlers = this.handlers.get(channel);
    if (!handlers) {
      // No handlers registered for this channel, but still run middlewares
      // (e.g. logging or audit middlewares should observe events).
      await this.runMiddlewares(payload, ctx, async () => {});
      return;
    }

    for (const handler of handlers) {
      await this.runMiddlewares(payload, ctx, handler);
    }
  }

  private async runMiddlewares(
    payload: EventPayload,
    ctx: EventContext,
    finalHandler: EventHandler,
  ) {
    let index = -1;

    const next = async (): Promise<void> => {
      index++;
      if (index < this.middlewares.length) {
        await this.middlewares[index](payload, ctx, next);
      } else {
        await finalHandler(payload, ctx);
      }
    };

    await next();
  }
}
