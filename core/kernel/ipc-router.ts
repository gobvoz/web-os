import type { EventBus } from '@core/ipc/event-bus';
import type { Kernel } from './kernel';
import { IPC } from '@core/ipc/types/ipc-channels.type';
import { CurrentUserService } from '@core/user/current-user.service';
import { TaskbarSettingsService } from '@core/services/taskbar-settings.service';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';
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
    await this.registerEventTracerHandlers();
  }

  private async registerUserHandlers(): Promise<void> {
    const currentUser = await this.kernel.getService<CurrentUserService>('currentUser');

    this.events.on(IPC.Kernel.GetCurrentUser, () => {
      const user = currentUser.getCurrentUser();
      const userInfo = {
        username: user.username,
        isAdmin: currentUser.isAdmin(),
      };
      this.events.emit(IPC.Kernel.CurrentUserInfo, userInfo, 'kernel');
    });
  }

  private async registerTaskbarHandlers(): Promise<void> {
    const taskbarSettings = await this.kernel.getService<TaskbarSettingsService>('taskbarSettings');

    // Set app pinned/unpinned
    this.events.on(IPC.Kernel.AppSetTaskbarPinned, async ({ appId, pinned }) => {
      if (typeof appId !== 'string' || typeof pinned !== 'boolean') {
        console.warn('[IPCRouter] Invalid app:set-taskbar-pinned request:', { appId, pinned });
        return;
      }
      await taskbarSettings.setPinned(appId, pinned);

      if (pinned) {
        this.events.emit(IPC.Kernel.TaskbarAppPinned, { appId }, 'kernel');
      } else {
        this.events.emit(IPC.Kernel.TaskbarAppUnpinned, { appId }, 'kernel');
      }
    });

    // Get pinned apps
    this.events.on(IPC.Kernel.TaskbarGetPinnedApps, () => {
      const pinnedApps = taskbarSettings.getPinnedApps();
      this.events.emit(IPC.Kernel.TaskbarPinnedAppsResponse, pinnedApps, 'kernel');
    });
  }

  private async registerDesktopHandlers(): Promise<void> {
    const desktopSettings = await this.kernel.getService<DesktopSettingsService>('desktopSettings');

    // Get desktop apps
    this.events.on(IPC.Desktop.GetApps, () => {
      const apps = desktopSettings.getApps();
      this.events.emit(IPC.Desktop.AppsResponse, { apps }, 'kernel');
    });

    // Save desktop apps
    this.events.on(IPC.Desktop.SaveApps, async ({ apps }) => {
      if (Array.isArray(apps)) {
        await desktopSettings.saveApps(apps);
      }
    });

    // Get desktop apps list (IDs only)
    this.events.on(IPC.Desktop.GetAppsList, () => {
      const apps = desktopSettings.getApps();
      this.events.emit(IPC.Desktop.AppsList, { apps: apps.map(icon => icon.appId) }, 'kernel');
    });
  }

  private async registerProcessHandlers(): Promise<void> {
    const processes = await this.kernel.getService<ProcessManager>('processes');

    // Kill process
    this.events.on(IPC.Kernel.ProcessKill, ({ pid }) => {
      if (pid === undefined) {
        this.events.emit(IPC.Kernel.ProcessKillResponse, { error: 'No PID provided' }, 'kernel');
        return;
      }

      try {
        processes.stopProcess(pid);
        this.events.emit(IPC.Kernel.ProcessKillResponse, { error: null }, 'kernel');
      } catch (error) {
        this.events.emit(
          IPC.Kernel.ProcessKillResponse,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    // List processes
    this.events.on(IPC.Kernel.ProcessList, () => {
      const processList = processes.list();
      this.events.emit(IPC.Kernel.ProcessListResponse, processList, 'kernel');
    });
  }

  private async registerWorkAreaHandlers(): Promise<void> {
    const workArea = await this.kernel.getService<WorkAreaService>('workArea');

    // Register work area
    this.events.on(IPC.WorkArea.Register, ({ id, area }) => {
      workArea.registerReservedArea(id, area);
      console.log(`[WorkArea] Registered ${id}:`, area);
    });

    // Unregister work area
    this.events.on(IPC.WorkArea.Unregister, ({ id }) => {
      workArea.unregisterReservedArea(id);
      console.log(`[WorkArea] Unregistered ${id}`);
    });
  }

  private async registerVFSHandlers(): Promise<void> {
    const vfs = await this.kernel.getService<VFSDriver>('vfs');

    // VFS: stat
    this.events.on(IPC.VFS.Stat, async ({ path, responseChannel }) => {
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
    this.events.on(IPC.VFS.ReadDir, async ({ path, responseChannel }) => {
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
    this.events.on(IPC.VFS.ReadFile, async ({ path, responseChannel }) => {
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
    this.events.on(IPC.VFS.WriteFile, async ({ path, content, responseChannel }) => {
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
    this.events.on(IPC.VFS.MkDir, async ({ path, responseChannel }) => {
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
    this.events.on(IPC.VFS.Remove, async ({ path, responseChannel }) => {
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
    this.events.on(IPC.VFS.Rename, async ({ oldPath, newPath, responseChannel }) => {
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
    this.events.on(IPC.VFS.Copy, async ({ sourcePath, destPath, responseChannel }) => {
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
    this.events.on(IPC.Kernel.AppLaunch, async ({ appId, args }) => {
      try {
        this.events.emit(IPC.App.Launch, { appId, payload: args }, 'kernel');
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
      IPC.Installer.ListPending,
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
      IPC.Installer.Approve,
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
          this.events.emit(IPC.Installer.ApproveDone, { installId }, 'kernel');
          if (responseChannel) this.events.emit(responseChannel, { ok: true, installId }, 'kernel');
        } catch (err) {
          console.error('[IPCRouter] approveInstall failed:', err);
          this.events.emit(
            IPC.Installer.ApproveFailed,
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
      IPC.Installer.Reject,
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
          this.events.emit(IPC.Installer.RejectDone, { installId }, 'kernel');
          if (responseChannel) this.events.emit(responseChannel, { ok: true, installId }, 'kernel');
        } catch (err) {
          console.error('[IPCRouter] rejectInstall failed:', err);
          this.events.emit(
            IPC.Installer.RejectFailed,
            { installId, reason: String(err) },
            'kernel',
          );
          if (responseChannel)
            this.events.emit(responseChannel, { error: String(err), installId }, 'kernel');
        }
      },
    );

    // Install from VFS
    this.events.on(
      IPC.Installer.InstallFromVFS,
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
      IPC.Audit.GetLogs,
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
    this.events.on(IPC.Audit.GetStats, (payload: { responseChannel: string }, ctx) => {
      if (!ctx.sender?.startsWith('system:')) {
        console.warn('[Security] Non-system app attempted to access audit stats:', ctx.sender);
        return;
      }

      const stats = auditLogger.getStats();
      this.events.emit(payload.responseChannel, stats, 'kernel');
    });

    // Clear audit logs (system apps only)
    this.events.on(IPC.Audit.ClearLogs, (_payload: unknown, ctx) => {
      if (!ctx.sender?.startsWith('system:')) {
        console.warn('[Security] Non-system app attempted to clear audit logs:', ctx.sender);
        return;
      }

      auditLogger.clear();
    });
  }

  private async registerEventTracerHandlers(): Promise<void> {
    const tracer = this.events.getTracer();

    // Get event traces (system apps only)
    this.events.on(
      IPC.EventTracer.GetEvents,
      (
        payload: { filter?: { channel?: string; limit?: number }; responseChannel: string },
        ctx,
      ) => {
        if (!ctx.sender?.startsWith('system:')) {
          console.warn('[Security] Non-system app attempted to access event traces:', ctx.sender);
          return;
        }

        let events = tracer.getTraces();

        // Apply filters if provided
        if (payload.filter?.channel) {
          events = events.filter(e => e.channel === payload.filter!.channel);
        }
        if (payload.filter?.limit) {
          events = events.slice(-payload.filter.limit);
        }

        this.events.emit(payload.responseChannel, events, 'kernel');
      },
    );

    // Clear event traces (system apps only)
    this.events.on(IPC.EventTracer.Clear, (_payload: unknown, ctx) => {
      if (!ctx.sender?.startsWith('system:')) {
        console.warn('[Security] Non-system app attempted to clear event traces:', ctx.sender);
        return;
      }

      tracer.clear();
    });
  }
}
