import { Signal } from '@ui/framework/reactive';
import { Kernel } from '../kernel/kernel';
import { Scheduler } from '../kernel/scheduler';
import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import { ShellService } from '@core/shell/shell.service';
import { AppDefinition } from './app-definition';
import { AppProcess } from './app-process';
import { createUIApi } from '@ui/framework/create-ui-api';
import { PermissionChecker } from '../security/permission-checker';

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

  // Create permission checker for this app
  const permissionChecker = appDef ? new PermissionChecker(appDef) : null;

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
      readFile: async (path: string) => {
        if (permissionChecker && !permissionChecker.canRead(path)) {
          throw new Error(`Permission denied: ${appDef?.name} cannot read ${path}`);
        }
        return vfs.readFile(path);
      },

      writeFile: async (path: string, data: any) => {
        if (permissionChecker && !permissionChecker.canWrite(path)) {
          throw new Error(`Permission denied: ${appDef?.name} cannot write ${path}`);
        }
        return vfs.writeFile(path, data);
      },

      readdir: async (path: string) => {
        if (permissionChecker && !permissionChecker.canRead(path)) {
          throw new Error(`Permission denied: ${appDef?.name} cannot read ${path}`);
        }
        return vfs.readdir(path);
      },

      stat: async (path: string) => {
        // stat is allowed for navigation (cd command), no permission check
        return vfs.stat(path);
      },

      mkdir: async (path: string) => {
        if (permissionChecker && !permissionChecker.canWrite(path)) {
          throw new Error(`Permission denied: ${appDef?.name} cannot create directory ${path}`);
        }
        return vfs.mkdir(path);
      },

      rm: async (path: string) => {
        if (permissionChecker && !permissionChecker.canDelete(path)) {
          throw new Error(`Permission denied: ${appDef?.name} cannot delete ${path}`);
        }
        return vfs.rm(path);
      },

      rename: async (oldPath: string, newName: string) => {
        // Rename requires delete permission on old path and write on parent directory
        const parentDir = oldPath.substring(0, oldPath.lastIndexOf('/')) || '/';
        if (
          permissionChecker &&
          (!permissionChecker.canDelete(oldPath) || !permissionChecker.canWrite(parentDir))
        ) {
          throw new Error(`Permission denied: ${appDef?.name} cannot rename ${oldPath}`);
        }
        return vfs.rename(oldPath, newName);
      },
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
