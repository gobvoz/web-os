import { Signal } from '@ui/framework/reactive';
import { Kernel } from '../kernel/kernel';

export async function createSandbox(kernel: Kernel, pid: number) {
  const events = await kernel.getService<any>('events');

  return {
    ipc: {
      send: (channel: string, data: any) => {
        events.emit(channel, data, `app:${pid}`);
      },
      on: (channel: string, callback: (data: any) => void) => {
        events.on(channel, callback, `app:${pid}`);
      },
      // TODO: remove this (only for system apps)
      systemOn: (channel: string, callback: (data: any) => void) => {
        events.on(channel, callback, `app:${pid}`);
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

    // ------------------------------
    // Virtual File System (VFS) operations
    // TODO rewrite it to events
    // ------------------------------
    vfs: {
      readFile: async (path: string) => {
        const vfs = await kernel.getService<any>('vfs');
        return vfs.readFile(path);
      },
      writeFile: async (path: string, data: any) => {
        const vfs = await kernel.getService<any>('vfs');
        return vfs.writeFile(path, data);
      },
      readdir: async (path: string) => {
        const vfs = await kernel.getService<any>('vfs');
        return vfs.readdir(path);
      },
      stat: async (path: string) => {
        const vfs = await kernel.getService<any>('vfs');
        return vfs.stat(path);
      },
      mkdir: async (path: string) => {
        const vfs = await kernel.getService<any>('vfs');
        return vfs.mkdir(path);
      },
      rm: async (path: string) => {
        const vfs = await kernel.getService<any>('vfs');
        return vfs.rm(path);
      },
      rename: async (oldPath: string, newName: string) => {
        const vfs = await kernel.getService<any>('vfs');
        return vfs.rename(oldPath, newName);
      },
    },

    Signal,
  };
}
