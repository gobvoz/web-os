import type { EventBus } from '@core/ipc/event-bus';
import type { Kernel } from './kernel';
import { CurrentUserService } from '@core/user/current-user.service';
import { TaskbarSettingsService } from '@core/services/taskbar-settings.service';
import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import { WorkAreaService } from '@core/ui/work-area.service';
import { DesktopSettingsService } from '@core/services/desktop-settings.service';
import { ProcessManager } from '@core/process/process-manager';
import { AppRegistry } from '@core/app/app-registry';
import { InstallerService } from '@core/app/installer.service';
import { AuditLogger } from '@core/security/audit-logger';

/**
 * IPC Router - registers all kernel IPC channel handlers.
 * Separates IPC routing logic from kernel initialization.
 */
export class IPCRouter {
  constructor(
    private events: EventBus,
    private kernel: Kernel,
  ) {}

  /**
   * Register all kernel IPC handlers
   */
  async registerAll(): Promise<void> {
    await this.registerUserHandlers();
    await this.registerTaskbarHandlers();
    await this.registerDesktopHandlers();
    await this.registerProcessHandlers();
    await this.registerWorkAreaHandlers();
    await this.registerVFSHandlers();
    await this.registerAppHandlers();
    await this.registerInstallerHandlers();
    await this.registerAuditHandlers();
  }

  private async registerUserHandlers(): Promise<void> {
    const currentUser = await this.kernel.getService<CurrentUserService>('currentUser');

    this.events.on('kernel:get-current-user', () => {
      const user = currentUser.getCurrentUser();
      const userInfo = {
        username: user.username,
        isAdmin: currentUser.isAdmin(),
      };
      this.events.emit('kernel:current-user-info', userInfo, 'kernel');
    });
  }

  private async registerTaskbarHandlers(): Promise<void> {
    const taskbarSettings = await this.kernel.getService<TaskbarSettingsService>('taskbarSettings');

    // Set app pinned/unpinned
    this.events.on('kernel:app:set-taskbar-pinned', async ({ appId, pinned }) => {
      if (typeof appId !== 'string' || typeof pinned !== 'boolean') {
        console.warn('[IPCRouter] Invalid app:set-taskbar-pinned request:', { appId, pinned });
        return;
      }
      await taskbarSettings.setPinned(appId, pinned);

      if (pinned) {
        this.events.emit('kernel:taskbar:app-pinned', { appId }, 'kernel');
      } else {
        this.events.emit('kernel:taskbar:app-unpinned', { appId }, 'kernel');
      }
    });

    // Get pinned apps
    this.events.on('kernel:taskbar:get-pinned-apps', () => {
      const pinnedApps = taskbarSettings.getPinnedApps();
      this.events.emit('kernel:taskbar:pinned-apps-response', pinnedApps, 'kernel');
    });
  }

  private async registerDesktopHandlers(): Promise<void> {
    const desktopSettings = await this.kernel.getService<DesktopSettingsService>('desktopSettings');

    // Get desktop apps
    this.events.on('desktop:get-apps', () => {
      const apps = desktopSettings.getApps();
      this.events.emit('desktop:apps-response', { apps }, 'kernel');
    });

    // Save desktop apps
    this.events.on('desktop:save-apps', async ({ apps }) => {
      if (Array.isArray(apps)) {
        await desktopSettings.saveApps(apps);
      }
    });

    // Get desktop apps list (IDs only)
    this.events.on('desktop:get-apps-list', () => {
      const apps = desktopSettings.getApps();
      this.events.emit('desktop:apps-list', { apps: apps.map(icon => icon.appId) }, 'kernel');
    });
  }

  private async registerProcessHandlers(): Promise<void> {
    const processes = await this.kernel.getService<ProcessManager>('processes');

    // Kill process
    this.events.on('kernel:process:kill', ({ pid }) => {
      if (pid === undefined) {
        this.events.emit('kernel:process:kill-response', { error: 'No PID provided' }, 'kernel');
        return;
      }

      try {
        processes.stopProcess(pid);
        this.events.emit('kernel:process:kill-response', { error: null }, 'kernel');
      } catch (error) {
        this.events.emit(
          'kernel:process:kill-response',
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    // List processes
    this.events.on('kernel:process:list', () => {
      const processList = processes.list();
      this.events.emit('kernel:process:list-response', processList, 'kernel');
    });
  }

  private async registerWorkAreaHandlers(): Promise<void> {
    const workArea = await this.kernel.getService<WorkAreaService>('workArea');

    // Register work area
    this.events.on('workarea:register', ({ id, area }) => {
      workArea.registerReservedArea(id, area);
      console.log(`[WorkArea] Registered ${id}:`, area);
    });

    // Unregister work area
    this.events.on('workarea:unregister', ({ id }) => {
      workArea.unregisterReservedArea(id);
      console.log(`[WorkArea] Unregistered ${id}`);
    });
  }

  private async registerVFSHandlers(): Promise<void> {
    const vfs = await this.kernel.getService<IndexedDBVFS>('vfs');

    // VFS: stat
    this.events.on('vfs:stat', async ({ path, responseChannel }) => {
      try {
        const stat = await vfs.stat(path);
        this.events.emit(responseChannel, { ...stat, error: null }, 'kernel');
      } catch (error) {
        this.events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    // VFS: readdir
    this.events.on('vfs:readdir', async ({ path, responseChannel }) => {
      try {
        const names = await vfs.readdir(path);
        const entries = await Promise.all(
          names.map(async name => {
            const fullPath = path === '/' ? `/${name}` : `${path}/${name}`;
            const stat = await vfs.stat(fullPath);
            return {
              name,
              isDirectory: stat?.type === 'dir',
            };
          }),
        );
        this.events.emit(responseChannel, { entries, error: null }, 'kernel');
      } catch (error) {
        this.events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    // VFS: readfile
    this.events.on('vfs:readfile', async ({ path, responseChannel }) => {
      try {
        const content = await vfs.readFile(path);
        this.events.emit(responseChannel, { content, error: null }, 'kernel');
      } catch (error) {
        this.events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    // VFS: writefile
    this.events.on('vfs:writefile', async ({ path, content, responseChannel }) => {
      try {
        await vfs.writeFile(path, content);
        this.events.emit(responseChannel, { error: null }, 'kernel');
      } catch (error) {
        this.events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    // VFS: mkdir
    this.events.on('vfs:mkdir', async ({ path, responseChannel }) => {
      try {
        await vfs.mkdir(path);
        this.events.emit(responseChannel, { error: null }, 'kernel');
      } catch (error) {
        this.events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    // VFS: remove
    this.events.on('vfs:remove', async ({ path, responseChannel }) => {
      try {
        await vfs.rm(path);
        this.events.emit(responseChannel, { error: null }, 'kernel');
      } catch (error) {
        this.events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    // VFS: rename
    this.events.on('vfs:rename', async ({ oldPath, newPath, responseChannel }) => {
      try {
        const newName = newPath.split('/').pop() || '';
        await vfs.rename(oldPath, newName);
        this.events.emit(responseChannel, { error: null }, 'kernel');
      } catch (error) {
        this.events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    // VFS: copy
    this.events.on('vfs:copy', async ({ sourcePath, destPath, responseChannel }) => {
      try {
        await vfs.copy(sourcePath, destPath);
        this.events.emit(responseChannel, { error: null }, 'kernel');
      } catch (error) {
        this.events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });
  }

  private async registerAppHandlers(): Promise<void> {
    // App launch request
    this.events.on('kernel:app:launch', async ({ appId, args }) => {
      try {
        this.events.emit('app:launch', { appId, payload: args });
      } catch (error) {
        console.error('[IPCRouter] Failed to launch app:', error);
      }
    });
  }

  private async registerInstallerHandlers(): Promise<void> {
    const currentUser = await this.kernel.getService<CurrentUserService>('currentUser');
    const appRegistry = await this.kernel.getService<AppRegistry>('appRegistry');
    const installer = await this.kernel.getService<InstallerService>('installer');

    // List pending installs
    this.events.on(
      'installer:list-pending',
      async ({ responseChannel }: { responseChannel: string }, ctx) => {
        if (!ctx.sender?.startsWith('system:')) {
          console.warn('[Security] Non-system app attempted to list pending installs:', ctx.sender);
          return;
        }
        const pending = appRegistry.listPendingInstalls();
        this.events.emit(responseChannel, { pending }, 'kernel');
      },
    );

    // Approve install
    this.events.on(
      'installer:approve',
      async (
        { installId, responseChannel }: { installId: string; responseChannel?: string },
        ctx,
      ) => {
        if (!ctx.sender?.startsWith('system:')) {
          console.warn('[Security] Non-system app attempted to approve install:', ctx.sender);
          if (responseChannel)
            this.events.emit(responseChannel, { error: 'unauthorized' }, 'kernel');
          return;
        }
        try {
          await installer.approveInstall(installId);
          this.events.emit('installer:approve:done', { installId }, 'kernel');
          if (responseChannel) this.events.emit(responseChannel, { ok: true, installId }, 'kernel');
        } catch (err) {
          console.error('[IPCRouter] approveInstall failed:', err);
          this.events.emit(
            'installer:approve:failed',
            { installId, reason: String(err) },
            'kernel',
          );
          if (responseChannel)
            this.events.emit(responseChannel, { error: String(err), installId }, 'kernel');
        }
      },
    );

    // Reject install
    this.events.on(
      'installer:reject',
      async (
        {
          installId,
          reason,
          responseChannel,
        }: { installId: string; reason?: string; responseChannel?: string },
        ctx,
      ) => {
        if (!ctx.sender?.startsWith('system:')) {
          console.warn('[Security] Non-system app attempted to reject install:', ctx.sender);
          if (responseChannel)
            this.events.emit(responseChannel, { error: 'unauthorized' }, 'kernel');
          return;
        }
        try {
          await installer.rejectInstall(installId, reason);
          this.events.emit('installer:reject:done', { installId }, 'kernel');
          if (responseChannel) this.events.emit(responseChannel, { ok: true, installId }, 'kernel');
        } catch (err) {
          console.error('[IPCRouter] rejectInstall failed:', err);
          this.events.emit('installer:reject:failed', { installId, reason: String(err) }, 'kernel');
          if (responseChannel)
            this.events.emit(responseChannel, { error: String(err), installId }, 'kernel');
        }
      },
    );

    // Install from VFS
    this.events.on(
      'installer:install-from-vfs',
      async (
        {
          path,
          source,
          responseChannel,
        }: { path: string; source?: 'vfs' | 'download' | 'system'; responseChannel?: string },
        ctx,
      ) => {
        if (!ctx.sender?.startsWith('system:') && !currentUser.isAdmin()) {
          console.warn('[Security] Unauthorized installer request:', ctx.sender);
          if (responseChannel)
            this.events.emit(responseChannel, { error: 'unauthorized' }, 'kernel');
          return;
        }

        try {
          const res = await installer.installFromVFS(path, { source });
          if (responseChannel)
            this.events.emit(responseChannel, { installId: res.installId }, 'kernel');
        } catch (err) {
          console.error('[IPCRouter] install-from-vfs failed:', err);
          if (responseChannel) this.events.emit(responseChannel, { error: String(err) }, 'kernel');
        }
      },
    );
  }

  private async registerAuditHandlers(): Promise<void> {
    const auditLogger = await this.kernel.getService<AuditLogger>('auditLogger');

    // Get audit logs (system apps only)
    this.events.on(
      'audit:get-logs',
      (payload: { filter?: unknown; responseChannel: string }, ctx) => {
        if (!ctx.sender?.startsWith('system:')) {
          console.warn('[Security] Non-system app attempted to access audit logs:', ctx.sender);
          return;
        }

        const logs = auditLogger.getLogs(payload.filter as any);
        this.events.emit(payload.responseChannel, logs, 'kernel');
      },
    );

    // Get audit stats (system apps only)
    this.events.on('audit:get-stats', (payload: { responseChannel: string }, ctx) => {
      if (!ctx.sender?.startsWith('system:')) {
        console.warn('[Security] Non-system app attempted to access audit stats:', ctx.sender);
        return;
      }

      const stats = auditLogger.getStats();
      this.events.emit(payload.responseChannel, stats, 'kernel');
    });

    // Clear audit logs (system apps only)
    this.events.on('audit:clear-logs', (_payload: unknown, ctx) => {
      if (!ctx.sender?.startsWith('system:')) {
        console.warn('[Security] Non-system app attempted to clear audit logs:', ctx.sender);
        return;
      }

      auditLogger.clear();
    });
  }
}
