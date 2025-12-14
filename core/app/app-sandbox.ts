import { Signal } from '@ui/framework/reactive';
import { Kernel } from '../kernel/kernel';
import { Scheduler } from '../kernel/scheduler';
import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import { ShellService } from '@core/shell/shell.service';
import { AppDefinition } from './app-definition';
import { AppProcess } from './app-process';
import { createUIApi } from '@ui/framework/create-ui-api';

export async function createSandbox(
  kernel: Kernel,
  pid: number,
  appProcess: AppProcess,
  appDef?: AppDefinition,
) {
  const events = await kernel.getService<any>('events');
  const vfs = await kernel.getService<IndexedDBVFS>('vfs');
  const scheduler = await kernel.getService<Scheduler>('scheduler');
  const shell = await kernel.getService<ShellService>('shell');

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
      ...createUIApi(),

      openWindow: (options: any) => {
        const state = new Signal(options.content || '');
        const id = `win-${crypto.randomUUID()}`;

        // Merge app manifest window settings with runtime options
        const windowSettings = {
          ...appDef?.window, // Defaults from manifest
          ...options, // Runtime overrides
        };

        events.emit(
          'ui:window:create',
          {
            pid,
            id,
            appId: appDef?.id,
            appName: appDef?.name,
            appIcon: appDef?.icon,
            ...windowSettings,
            content: state.value,
          },
          'sandbox',
        );

        return { id, state };
      },

      updateWindowContent: (id: string, content: HTMLElement) => {
        events.emit('ui:window:update', { id, content }, 'sandbox');
      },
    },
    scheduler: {
      throttle: scheduler.throttle.bind(scheduler),
      debounce: scheduler.debounce.bind(scheduler),
      scheduleTask: scheduler.scheduleTask.bind(scheduler),
      cancelTask: scheduler.cancelTask.bind(scheduler),
      requestAnimationFrame: scheduler.requestAnimationFrame.bind(scheduler),
      batchUpdates: scheduler.batchUpdates.bind(scheduler),
      rateLimit: scheduler.rateLimit.bind(scheduler),
    },
    vfs: {
      readFile: async (path: string) => vfs.readFile(path),
      writeFile: async (path: string, data: any) => vfs.writeFile(path, data),
      readdir: async (path: string) => vfs.readdir(path),
      stat: async (path: string) => vfs.stat(path),
      mkdir: async (path: string) => vfs.mkdir(path),
      rm: async (path: string) => vfs.rm(path),
      rename: async (oldPath: string, newName: string) => vfs.rename(oldPath, newName),
    },

    shell: {
      execute: async (commandLine: string, options?: { cwd?: string; stdin?: string }) => {
        return await shell.execute(commandLine, options);
      },
      getCwd: () => shell.getCwd(),
      setCwd: (path: string) => shell.setCwd(path),
    },

    onDestroy: (callback: () => void) => {
      appProcess.setDestroyCallback(callback);
    },

    Signal,
  };
}
