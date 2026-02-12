import { Signal } from '@ui/framework/reactive';
import { Kernel } from '../kernel/kernel';
import { Scheduler } from '../kernel/scheduler';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';
import { ShellService } from '@core/shell/shell.service';
import { AppDefinition } from './app-definition';
import { AppProcess } from './app-process';
import { createUIApi } from '@ui/framework/create-ui-api';
import { PermissionChecker } from '../security/permission-checker';
import { AuditLogger } from '../security/audit-logger';
import { IPC } from '../ipc/types/ipc-channels.type';

export async function createSandbox(
  kernel: Kernel,
  pid: number,
  appProcess: AppProcess,
  appDef?: AppDefinition,
) {
  const events = await kernel.getService<any>('events');
  const vfs = await kernel.getService<VFSDriver>('vfs');
  const scheduler = await kernel.getService<Scheduler>('scheduler');
  const shell = await kernel.getService<ShellService>('shell');
  const auditLogger = await kernel.getService<AuditLogger>('auditLogger');

  // Install global overrides for native dialogs once (routes to system DialogService)
  if (!(globalThis as any).__webos_dialogs_overridden) {
    try {
      const dialogs = await kernel.getService<any>('dialogs');
      (globalThis as any).__webos_original_alert = (globalThis as any).alert;
      (globalThis as any).__webos_original_confirm = (globalThis as any).confirm;
      (globalThis as any).__webos_original_prompt = (globalThis as any).prompt;

      (globalThis as any).alert = (msg?: any) => {
        try {
          void dialogs.showAlert(String(msg ?? ''));
        } catch {
          try {
            (globalThis as any).__webos_original_alert?.(msg);
          } catch {}
        }
      };

      (globalThis as any).confirm = (msg?: any) => {
        try {
          // Route to system confirm (non-blocking). Do NOT call native confirm.
          void dialogs.showConfirm(String(msg ?? ''));
        } catch {
          /* ignore */
        }
        return false;
      };

      (globalThis as any).prompt = (msg?: any, defaultValue?: any) => {
        try {
          // Route to system prompt (non-blocking). Do NOT call native prompt.
          void dialogs.showPrompt(String(msg ?? ''), defaultValue ?? null);
        } catch {
          /* ignore */
        }
        return null;
      };

      (globalThis as any).__webos_dialogs_overridden = true;
    } catch {
      // best-effort; if dialogs service not available, skip override
    }
  }

  // Create permission checker for this app
  const permissionChecker = appDef ? new PermissionChecker(appDef) : null;
  const isSystemApp = appDef?.system === true;
  const isManifestPath = (p: string) => /^\/apps\/[a-z]+\/[a-z0-9-]+\/manifest\.json$/.test(p);

  // Track IPC subscriptions for automatic cleanup
  const ipcSubscriptions: Array<{ channel: string; callback: (data: any) => void }> = [];

  const sandbox = {
    ipc: {
      // Channel constants for type-safe IPC (app can import these)
      channels: IPC,
      send: (channel: string, data: any) => {
        const sender = appDef && appDef.system ? `system:${appDef.id}` : `app:${pid}`;
        events.emit(channel, data, sender);
      },
      on: (channel: string, callback: (data: any) => void) => {
        const sender = appDef && appDef.system ? `system:${appDef.id}` : `app:${pid}`;
        events.on(channel, callback, sender);
        // Track subscription for cleanup
        ipcSubscriptions.push({ channel, callback });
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
            appIcon: appDef?.icon
              ? appDef.icon.startsWith('/')
                ? appDef.icon
                : `/apps/${appDef.id}/${appDef.icon}`
              : undefined,
            ...windowSettings,
            content: state.value,
          },
          'sandbox',
        );

        return { id, state };
      },

      updateWindowContent: (id: string, content: HTMLElement) => {
        events.emit(IPC.Window.Update, { id, content }, 'sandbox');
      },
      dialog: {
        alert: async (message: string, title?: string) => {
          const dialogs = await kernel.getService<any>('dialogs');
          await dialogs.showAlert(String(message), title);
        },
        confirm: async (message: string, title?: string) => {
          const dialogs = await kernel.getService<any>('dialogs');
          const res = await dialogs.showConfirm(String(message), title);
          return Boolean(res);
        },
        prompt: async (message: string, defaultValue?: string | null, title?: string) => {
          const dialogs = await kernel.getService<any>('dialogs');
          const res = await dialogs.showPrompt(String(message), defaultValue ?? null, title);
          return typeof res === 'string' ? res : null;
        },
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
        // System apps have full read access
        const allowed = isSystemApp || !permissionChecker || permissionChecker.canRead(path);

        auditLogger.log({
          appId: appDef?.id || 'unknown',
          appName: appDef?.name || 'Unknown App',
          operation: 'read',
          path,
          allowed,
          reason: allowed ? undefined : 'No read permission',
        });

        if (!allowed) {
          throw new Error(`Permission denied: ${appDef?.name} cannot read ${path}`);
        }
        return vfs.readFile(path);
      },

      writeFile: async (path: string, data: any) => {
        // Manifest handling: user apps cannot modify manifests; system apps may
        if (isManifestPath(path)) {
          if (!appDef?.system) {
            auditLogger.log({
              appId: appDef?.id || 'unknown',
              appName: appDef?.name || 'Unknown App',
              operation: 'write',
              path,
              allowed: false,
              reason: 'Cannot modify manifest',
            });
            throw new Error(`Permission denied: cannot modify manifest ${path}`);
          }

          // system app - allow manifest write regardless of manifest permissions
          auditLogger.log({
            appId: appDef?.id || 'unknown',
            appName: appDef?.name || 'Unknown App',
            operation: 'write',
            path,
            allowed: true,
          });

          return vfs.writeFile(path, data);
        }

        const allowed = !permissionChecker || permissionChecker.canWrite(path);

        auditLogger.log({
          appId: appDef?.id || 'unknown',
          appName: appDef?.name || 'Unknown App',
          operation: 'write',
          path,
          allowed,
          reason: allowed ? undefined : 'No write permission',
        });

        if (!allowed) {
          throw new Error(`Permission denied: ${appDef?.name} cannot write ${path}`);
        }

        return vfs.writeFile(path, data);
      },

      readdir: async (path: string) => {
        const allowed = !permissionChecker || permissionChecker.canRead(path);

        auditLogger.log({
          appId: appDef?.id || 'unknown',
          appName: appDef?.name || 'Unknown App',
          operation: 'readdir',
          path,
          allowed,
          reason: allowed ? undefined : 'No read permission',
        });

        if (!allowed) {
          throw new Error(`Permission denied: ${appDef?.name} cannot read ${path}`);
        }
        return vfs.readdir(path);
      },

      stat: async (path: string) => {
        // stat is allowed for navigation (cd command), no permission check
        // No audit logging for stat (too noisy, used for cd)
        return vfs.stat(path);
      },

      mkdir: async (path: string) => {
        const allowed = !permissionChecker || permissionChecker.canWrite(path);

        auditLogger.log({
          appId: appDef?.id || 'unknown',
          appName: appDef?.name || 'Unknown App',
          operation: 'mkdir',
          path,
          allowed,
          reason: allowed ? undefined : 'No write permission',
        });

        if (!allowed) {
          throw new Error(`Permission denied: ${appDef?.name} cannot create directory ${path}`);
        }
        return vfs.mkdir(path);
      },

      rm: async (path: string) => {
        // Manifest handling: user apps cannot delete manifests; system apps may
        if (isManifestPath(path)) {
          if (!appDef?.system) {
            auditLogger.log({
              appId: appDef?.id || 'unknown',
              appName: appDef?.name || 'Unknown App',
              operation: 'delete',
              path,
              allowed: false,
              reason: 'Cannot delete manifest',
            });
            throw new Error(`Permission denied: cannot delete manifest ${path}`);
          }

          auditLogger.log({
            appId: appDef?.id || 'unknown',
            appName: appDef?.name || 'Unknown App',
            operation: 'delete',
            path,
            allowed: true,
          });

          return vfs.rm(path);
        }

        const allowed = !permissionChecker || permissionChecker.canDelete(path);

        auditLogger.log({
          appId: appDef?.id || 'unknown',
          appName: appDef?.name || 'Unknown App',
          operation: 'delete',
          path,
          allowed,
          reason: allowed ? undefined : 'No delete permission',
        });

        if (!allowed) {
          throw new Error(`Permission denied: ${appDef?.name} cannot delete ${path}`);
        }

        return vfs.rm(path);
      },

      rename: async (oldPath: string, newName: string) => {
        // Rename requires delete permission on old path and write on parent directory
        // Manifest handling: user apps cannot rename manifests; system apps may
        if (isManifestPath(oldPath)) {
          if (!appDef?.system) {
            auditLogger.log({
              appId: appDef?.id || 'unknown',
              appName: appDef?.name || 'Unknown App',
              operation: 'rename',
              path: oldPath,
              allowed: false,
              reason: 'Cannot rename manifest',
            });
            throw new Error(`Permission denied: cannot rename manifest ${oldPath}`);
          }

          auditLogger.log({
            appId: appDef?.id || 'unknown',
            appName: appDef?.name || 'Unknown App',
            operation: 'rename',
            path: oldPath,
            allowed: true,
          });

          return vfs.rename(oldPath, newName);
        }

        const parentDir = oldPath.substring(0, oldPath.lastIndexOf('/')) || '/';
        const allowed =
          !permissionChecker ||
          (permissionChecker.canDelete(oldPath) && permissionChecker.canWrite(parentDir));

        auditLogger.log({
          appId: appDef?.id || 'unknown',
          appName: appDef?.name || 'Unknown App',
          operation: 'rename',
          path: oldPath,
          allowed,
          reason: allowed ? undefined : 'No delete/write permission',
        });

        if (!allowed) {
          throw new Error(`Permission denied: ${appDef?.name} cannot rename ${oldPath}`);
        }

        return vfs.rename(oldPath, newName);
      },

      /**
       * Get a Data URL for a file in VFS (useful for images, icons, etc.)
       * Returns a data: URL that can be used in img.src
       * Automatically returns default icon on error or if path is empty
       */
      getFileUrl: async (path: string | undefined): Promise<string> => {
        // Return default icon if path is empty
        if (!path) {
          return '/icons/default.svg';
        }

        // System apps have full read access
        const allowed = isSystemApp || !permissionChecker || permissionChecker.canRead(path);

        if (!allowed) {
          return '/icons/default.svg';
        }

        try {
          const content = await vfs.readFile(path);
          if (!content) {
            return '/icons/default.svg';
          }

          // Determine MIME type from extension
          const ext = path.split('.').pop()?.toLowerCase() || '';
          const mimeTypes: Record<string, string> = {
            svg: 'image/svg+xml',
            png: 'image/png',
            jpg: 'image/jpeg',
            jpeg: 'image/jpeg',
            gif: 'image/gif',
            webp: 'image/webp',
            ico: 'image/x-icon',
            css: 'text/css',
            js: 'text/javascript',
            json: 'application/json',
            html: 'text/html',
            txt: 'text/plain',
          };
          const mimeType = mimeTypes[ext] || 'application/octet-stream';

          // Convert to Data URL
          if (typeof content === 'string') {
            // Text content - use base64 encoding
            const base64 = btoa(unescape(encodeURIComponent(content)));
            return `data:${mimeType};base64,${base64}`;
          } else {
            // Binary content (Uint8Array)
            const bytes = content instanceof Uint8Array ? content : new Uint8Array(content);
            let binary = '';
            for (let i = 0; i < bytes.length; i++) {
              binary += String.fromCharCode(bytes[i]);
            }
            const base64 = btoa(binary);
            return `data:${mimeType};base64,${base64}`;
          }
        } catch (err) {
          // Return default icon on any error
          return '/icons/default.svg';
        }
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

  // Internal method for system to cleanup IPC subscriptions
  (sandbox as any).__cleanup = () => {
    const sender = appDef && appDef.system ? `system:${appDef.id}` : `app:${pid}`;
    ipcSubscriptions.forEach(({ channel, callback }) => {
      events.off(channel, callback, sender);
    });
    ipcSubscriptions.length = 0; // Clear array
  };

  return sandbox;
}
