import { AuditLogger } from '@core/security/audit-logger';
import { EventContext, EventHandler, EventPayload, Middleware } from './types/event-bus.type';
import { IPCChannel, IPCPayload } from './types/ipc-channels.type';
import { createChannelAllowed } from './middlewares/channel-allowed.middleware';
import { logKernelChannel } from './middlewares/log-kernel-channel.middleware';
import { whiteListKernel } from './middlewares/white-list-kernel.middleware';
import { whiteListVfs } from './middlewares/white-list-vfs.middleware';
import { EventTracer } from './event-tracer';

export class EventBus {
  private handlers = new Map<string, Set<EventHandler>>();
  private middlewares: Middleware[] = [];
  private tracer = new EventTracer();
  private tracingEnabled = true;

  // Optional resolver and audit logger - can be set by kernel after AppRegistry is initialized
  private appResolver?: (id: string) => unknown;
  private auditLogger?: AuditLogger;

  constructor() {
    this.tracer.setEnabled(this.tracingEnabled);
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
  setAppResolver(resolver: (id: string) => unknown) {
    this.appResolver = resolver;
  }

  setAuditLogger(audit: AuditLogger) {
    this.auditLogger = audit;
  }

  // Typed for known channels
  on<T extends IPCChannel>(
    channel: T,
    handler: (payload: IPCPayload<T>, ctx: EventContext) => void | Promise<void>,
  ): void;
  // Fallback for dynamic response channels
  on(channel: string, handler: EventHandler): void;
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

  // Enable/disable tracing for debugging
  enableTracing(enabled = true) {
    this.tracingEnabled = enabled;
    this.tracer.setEnabled(enabled);
  }

  // Get tracer for developer tools
  getTracer(): EventTracer {
    return this.tracer;
  }

  // Get subscription overview
  getSubscriptions(): Map<string, number> {
    const subscriptions = new Map<string, number>();
    for (const [channel, handlers] of this.handlers.entries()) {
      subscriptions.set(channel, handlers.size);
    }
    return subscriptions;
  }

  // Typed for known channels
  emit<T extends IPCChannel>(channel: T, payload: IPCPayload<T>, sender?: string): Promise<void>;
  // Fallback for dynamic response channels
  emit(channel: string, payload: EventPayload, sender?: string): Promise<void>;
  async emit(channel: string, payload: EventPayload, sender?: string): Promise<void> {
    const ctx: EventContext = {
      channel,
      sender,
      timestamp: Date.now(),
    };

    // Start tracing if enabled
    let traceId: string | undefined;
    if (this.tracingEnabled) {
      traceId = this.tracer.startTrace(ctx, payload);
    }

    try {
      const handlers = this.handlers.get(channel);
      if (!handlers) {
        // No handlers registered for this channel, but still run middlewares
        // (e.g. logging or audit middlewares should observe events).
        await this.runMiddlewares(payload, ctx, async () => {}, traceId);
        return;
      }

      for (const handler of handlers) {
        await this.runMiddlewares(payload, ctx, handler, traceId);
      }
    } catch (error) {
      // Record error if tracing
      if (traceId) {
        this.tracer.recordError(traceId, error as Error);
      }
      throw error;
    } finally {
      // Finish trace
      if (traceId) {
        this.tracer.finishTrace(traceId);
      }
    }
  }

  private async runMiddlewares(
    payload: EventPayload,
    ctx: EventContext,
    finalHandler: EventHandler,
    traceId?: string,
  ) {
    let index = -1;
    let blocked = false;

    const next = async (): Promise<void> => {
      index++;
      if (index < this.middlewares.length) {
        const middleware = this.middlewares[index];

        // Record middleware execution if tracing
        if (traceId) {
          const middlewareName = middleware.name || `middleware_${index}`;
          this.tracer.recordMiddleware(traceId, middlewareName);
        }

        const nextCalled = { value: false };
        const trackedNext = async () => {
          nextCalled.value = true;
          await next();
        };

        await middleware(payload, ctx, trackedNext);

        // If middleware didn't call next(), event is blocked
        if (!nextCalled.value) {
          blocked = true;
          if (traceId) {
            const middlewareName = middleware.name || `middleware_${index}`;
            this.tracer.recordBlocked(traceId, middlewareName);
          }
        }
      } else if (!blocked) {
        // Only call final handler if not blocked
        if (traceId) {
          this.tracer.recordHandler(traceId);
        }
        await finalHandler(payload, ctx);
      }
    };

    await next();
  }
}
