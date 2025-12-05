import { Kernel } from '../kernel/kernel';

export async function createSandbox(kernel: Kernel, pid: number) {
  const events = await kernel.getService<any>('events');

  return {
    ipc: {
      send: (channel: string, data: any) => {
        events.emit(`app:${pid}:${channel}`, data);
      },
    },

    ui: {
      openWindow: (options: any) => {
        events.emit('ui:window:create', { pid, ...options }, 'sandbox');
      },
    },
  };
}
