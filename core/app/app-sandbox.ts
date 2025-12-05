import { Signal } from '@ui/framework/reactive';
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
        const state = new Signal(options.content || '');
        const id = `win-${crypto.randomUUID()}`;

        events.emit('ui:window:create', { pid, id, ...options, content: state.value }, 'sandbox');

        return { id, state };
      },

      updateWindowContent: (id: string, content: HTMLElement) => {
        events.emit('ui:window:update', { id, content }, 'sandbox');
      },
    },

    Signal,
  };
}
