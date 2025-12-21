import { Middleware } from '../types/event-bus.type';

// Check VFS channels - only specific operations allowed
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

export const whiteListVfs: Middleware = async (payload, ctx, next) => {
  if (ctx.sender?.startsWith('app:')) {
    if (ctx.channel.startsWith('vfs:')) {
      if (!allowedVfsChannels.includes(ctx.channel)) {
        console.warn(`App attempted to access restricted VFS channel: ${ctx.channel}`);
        return;
      }
    }
  }

  await next();
};
