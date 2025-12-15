export type EventPayload = any;

export interface EventContext {
  channel: string;
  sender?: string;
  timestamp: number;
}

export type EventHandler = (payload: EventPayload, ctx: EventContext) => void | Promise<void>;

export type Middleware = (
  payload: EventPayload,
  ctx: EventContext,
  next: () => Promise<void>,
) => void | Promise<void>;

export class EventBus {
  private handlers = new Map<string, Set<EventHandler>>();
  private middlewares: Middleware[] = [];

  constructor() {
    // logging system events middleware
    this.use(async (payload, ctx, next) => {
      if (ctx.channel.startsWith('kernel:')) {
        console.log(`[KernelEvent] ${ctx.channel}`, payload);
      }

      await next();
    });

    // Sandbox: prevent apps from accessing kernel channels (except whitelisted)
    const whitelistedKernelChannels = [
      'kernel:taskbar:get-pinned-apps',
      'kernel:app:set-pinned',
      'kernel:process:kill',
      'kernel:process:list',
      'kernel:app:launch',
      'kernel:get-current-user',
    ];

    this.use(async (payload, ctx, next) => {
      if (ctx.sender?.startsWith('app:')) {
        // Check kernel channels
        if (ctx.channel.startsWith('kernel:')) {
          if (!whitelistedKernelChannels.includes(ctx.channel)) {
            console.warn(`App attempted to access restricted kernel channel: ${ctx.channel}`);
            return;
          }
        }

        // Check VFS channels - only specific operations allowed
        if (ctx.channel.startsWith('vfs:')) {
          const allowedVfsChannels = [
            'vfs:stat',
            'vfs:readdir',
            'vfs:readfile',
            'vfs:writefile',
            'vfs:mkdir',
            'vfs:remove',
            'vfs:rename',
            'vfs:copy',
          ];
          if (!allowedVfsChannels.includes(ctx.channel)) {
            console.warn(`App attempted to access restricted VFS channel: ${ctx.channel}`);
            return;
          }
        }
      }

      await next();
    });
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
    if (!handlers) return;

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
