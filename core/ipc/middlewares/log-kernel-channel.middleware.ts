import { Middleware } from '../types/event-bus.type';

// logging system events middleware
export const logKernelChannel: Middleware = async (payload, ctx, next) => {
  if (ctx.channel && typeof ctx.channel === 'string' && ctx.channel.startsWith('kernel:')) {
    console.log(`[KernelEvent] ${ctx.channel}`, payload);
  }

  await next();
};
