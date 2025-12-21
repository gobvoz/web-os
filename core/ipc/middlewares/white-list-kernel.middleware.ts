import { Middleware } from '../types/event-bus.type';

// Sandbox: prevent apps from accessing kernel channels (except whitelisted)
const whitelistedKernelChannels = [
  'kernel:taskbar:get-pinned-apps',
  'kernel:app:set-pinned',
  'kernel:process:kill',
  'kernel:process:list',
  'kernel:app:launch',
  'kernel:get-current-user',
];

export const whiteListKernel: Middleware = async (payload, ctx, next) => {
  if (ctx.sender?.startsWith('app:')) {
    // Check kernel channels
    if (ctx.channel.startsWith('kernel:')) {
      if (!whitelistedKernelChannels.includes(ctx.channel)) {
        console.warn(`App attempted to access restricted kernel channel: ${ctx.channel}`);
        return;
      }
    }
  }

  await next();
};
