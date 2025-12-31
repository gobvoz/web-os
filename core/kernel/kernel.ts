import { EventBus } from '@core/ipc/event-bus';
import { ProcessManager } from '@core/process/process-manager';
import { WindowManagerService } from '@core/ui/window-manager.service';
import { WorkAreaService } from '@core/ui/work-area.service';
import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import { TarGzService } from '@core/archive/targz.service';
import { ServiceRegistry } from './service-registry';
import { AppLoader } from '@core/app/app-loader';
import { AppRuntimeService } from '@core/app/app-runtime.service';
import { AppRegistry } from '@core/app/app-registry';
import { InstallerService } from '@core/app/installer.service';
import { WindowRenderer } from '@ui/window-renderer';
import { Scheduler } from './scheduler';
import { TaskbarSettingsService } from '@core/services/taskbar-settings.service';
import { DesktopSettingsService } from '@core/services/desktop-settings.service';
import { ShellService } from '@core/shell/shell.service';
import { registerBuiltInCommands } from '@core/shell/commands';
import { UserManager } from '@core/user/user-manager';
import { CurrentUserService } from '@core/user/current-user.service';
import { AuditLogger } from '@core/security/audit-logger';
import { NotificationService } from '@core/notifications/notification.service';
import { DialogService } from '@core/ui/dialog.service';
import { BootstrapLogger } from '@core/logging/bootstrap-logger';
import { Logger } from '@core/logging/logger';
import { ensureInitialStructure } from './initial-structure';

export class Kernel {
  public services: ServiceRegistry;

  constructor() {
    this.services = new ServiceRegistry();
    // Create bootstrap logger as early as possible so we can show messages
    // during kernel initialization (before UI is ready).
    try {
      const bootstrap = new BootstrapLogger();
      this.services.registerInstance('bootstrapLogger', bootstrap);

      // Patch console to route through bootstrap logger while preserving originals
      const origLog = console.log.bind(console);
      const origWarn = console.warn.bind(console);
      const origError = console.error.bind(console);

      console.log = (...args: any[]) => {
        try {
          bootstrap.log('info', ...args);
        } catch {}
        origLog(...args);
      };
      console.warn = (...args: any[]) => {
        try {
          bootstrap.log('warn', ...args);
        } catch {}
        origWarn(...args);
      };
      console.error = (...args: any[]) => {
        try {
          bootstrap.log('error', ...args);
        } catch {}
        origError(...args);
      };

      // Create main Logger and register it early so other services can use it.
      const mainLogger = new Logger(bootstrap);
      this.services.registerInstance('logger', mainLogger);
    } catch (e) {
      // If DOM not available (tests/SSR), just skip bootstrap overlay but still continue
      // eslint-disable-next-line no-console
      console.log('[Kernel] bootstrap logger init skipped:', e);
    }
  }

  async boot() {
    console.log('Kernel booting...');

    // Initialize VFS BEFORE anything else
    await this.initVFS();

    // Ensure default files/directories in VFS are present before further init
    try {
      await ensureInitialStructure(this);
    } catch (err) {
      console.warn('[Kernel] initial structure ensure failed:', err);
    }

    // Initialize User Management (after VFS)
    await this.initUserManagement();

    // Initialize Shell Service after VFS
    await this.initShell();

    // If a bootstrap logger exists, connect typed commands to shell.execute
    try {
      const bootstrap = await this.getService<any>('bootstrapLogger');
      const shell = await this.getService<any>('shell');
      const mainLogger = await this.getService<any>('logger');
      if (mainLogger && typeof mainLogger.setCommandHandler === 'function') {
        mainLogger.setCommandHandler(async (line: string) => {
          try {
            const res = await shell.execute(line, { cwd: shell.getCwd() });
            if (res && res.stdout) mainLogger.info(res.stdout);
            if (res && res.stderr) mainLogger.error(res.stderr);
          } catch (err) {
            mainLogger.error(String(err));
          }
        });
      }
      if (bootstrap && shell && typeof bootstrap.onCommand === 'function') {
        bootstrap.onCommand(async (cmd: string) => {
          try {
            const res = await shell.execute(cmd);
            if (res && res.stdout) bootstrap.log('info', res.stdout);
            if (res && res.stderr) bootstrap.log('error', res.stderr);
          } catch (err) {
            bootstrap.log('error', String(err));
          }
        });
      }
    } catch (err) {
      console.warn('[Kernel] bootstrap-shell wiring skipped:', err);
    }

    this.registerCoreServices();

    // Initialize Audit Logger (after EventBus is registered)
    await this.initAuditLogger();

    // Initialize core services
    const events = await this.getService<EventBus>('events');
    const processes = await this.getService<ProcessManager>('processes');
    await this.getService<Scheduler>('scheduler');
    await this.getService<WindowManagerService>('windowManager');

    // Connect EventBus to ProcessManager
    processes.setEventBus(events);
    // Note: windowManager.init() is called automatically by ServiceRegistry

    await this.initAppLoader();
    await this.initAppRuntime();
    await this.initAppRegistry();

    await this.initWindowRenderer();

    // Initialize taskbar settings before connecting channels
    await this.getService<TaskbarSettingsService>('taskbarSettings');

    this.connectBuiltInChannels();

    console.log('Kernel ready.');
  }

  private async initVFS() {
    const vfs = new IndexedDBVFS('vfs');

    await vfs.init();
    await vfs.initDefaultStructure();

    this.services.registerInstance('vfs', vfs);
  }

  private async initUserManagement() {
    const vfs = await this.getService<IndexedDBVFS>('vfs');

    const userManager = new UserManager(vfs);
    await userManager.init();
    this.services.registerInstance('userManager', userManager);

    const currentUser = new CurrentUserService(userManager);
    await currentUser.init();
    this.services.registerInstance('currentUser', currentUser);

    console.log('[Kernel] User Management initialized:', currentUser.getCurrentUser().username);
  }

  private async initAuditLogger() {
    const auditLogger = new AuditLogger();
    this.services.registerInstance('auditLogger', auditLogger);

    // IPC handlers for audit log access
    const events = await this.getService<EventBus>('events');

    events.on('audit:get-logs', (payload: { filter?: unknown; responseChannel: string }, ctx) => {
      // Only system apps can access audit logs
      if (!ctx.sender?.startsWith('system:')) {
        console.warn('[Security] Non-system app attempted to access audit logs:', ctx.sender);
        return;
      }

      const logs = auditLogger.getLogs(payload.filter as any);
      events.emit(payload.responseChannel, logs, 'kernel');
    });

    events.on('audit:get-stats', (payload: { responseChannel: string }, ctx) => {
      if (!ctx.sender?.startsWith('system:')) {
        console.warn('[Security] Non-system app attempted to access audit stats:', ctx.sender);
        return;
      }

      const stats = auditLogger.getStats();
      events.emit(payload.responseChannel, stats, 'kernel');
    });

    events.on('audit:clear-logs', (_payload: unknown, ctx) => {
      if (!ctx.sender?.startsWith('system:')) {
        console.warn('[Security] Non-system app attempted to clear audit logs:', ctx.sender);
        return;
      }

      auditLogger.clear();
    });

    console.log('[Kernel] Audit Logger initialized');
  }

  private async initShell() {
    const vfs = await this.getService<IndexedDBVFS>('vfs');
    const shell = new ShellService(vfs, this);

    // Register built-in commands (pass kernel for user commands)
    registerBuiltInCommands(shell, vfs, this);

    this.services.registerInstance('shell', shell);
  }

  private async initAppLoader() {
    const vfs = await this.getService<IndexedDBVFS>('vfs');
    const loader = new AppLoader(vfs);

    this.services.registerInstance('appLoader', loader);
  }

  private async initAppRuntime() {
    const loader = await this.getService<AppLoader>('appLoader');
    const runtime = new AppRuntimeService(this, loader);

    this.services.registerInstance('appRuntime', runtime);
  }

  private async initAppRegistry() {
    const events = await this.getService<EventBus>('events');
    const runtime = await this.getService<AppRuntimeService>('appRuntime');

    const registry = new AppRegistry(this, events, runtime);
    await registry.init();
    // Register AppRegistry so other kernel components and middleware can query manifests
    this.services.registerInstance('appRegistry', registry);

    // Wire EventBus with AppRegistry resolver and AuditLogger so EventBus can enforce manifests
    const audit = await this.getService<AuditLogger>('auditLogger');
    // Resolver: accept either manifest id (e.g. 'text-editor') or a runtime PID string (e.g. '4')
    const processes = await this.getService<ProcessManager>('processes');
    events.setAppResolver((id: string) => {
      // try manifest id first
      const byId = registry.getAppById(id);
      if (byId) return byId;

      // if id is numeric, try to resolve as PID -> find process -> map to appId -> get manifest
      const pid = Number(id);
      if (!Number.isNaN(pid) && processes && typeof processes.list === 'function') {
        const proc = processes.list().find((p: any) => p.pid === pid);
        if (proc && proc.appId) {
          return registry.getAppById(proc.appId);
        }
      }

      return undefined;
    });
    events.setAuditLogger(audit);
    // Register Installer service now that AppRegistry and AuditLogger exist
    const installer = new InstallerService(this, events, registry, audit);
    this.services.registerInstance('installer', installer);
  }

  private async initWindowRenderer() {
    const events = await this.getService<EventBus>('events');
    const workArea = await this.getService<WorkAreaService>('workArea');
    const renderer = new WindowRenderer(events, workArea);
    renderer.init();
  }

  private registerCoreServices() {
    this.services.registerFactory('events', () => new EventBus());
    this.services.registerFactory('processes', () => new ProcessManager());
    this.services.registerFactory('scheduler', () => new Scheduler());
    // Notification service depends on EventBus; register as factory so it can be lazy
    this.services.registerFactory('notifications', async () => {
      const events = await this.getService<EventBus>('events');
      return new NotificationService(events);
    });
    this.services.registerInstance('archive', new TarGzService());
    this.services.registerInstance('workArea', new WorkAreaService());

    // TaskbarSettings lazy singleton
    this.services.registerFactory('taskbarSettings', async () => {
      const settings = new TaskbarSettingsService(this);
      await settings.init();
      return settings;
    });

    // DesktopSettings lazy singleton
    this.services.registerFactory('desktopSettings', async () => {
      const settings = new DesktopSettingsService(this);
      await settings.init();
      return settings;
    });

    // WindowManagerService lazy singleton
    this.services.registerFactory('windowManager', async () => {
      const events = await this.getService<EventBus>('events');
      const wm = new WindowManagerService(events);
      return wm;
    });

    // Dialog service (UI modals)
    this.services.registerFactory('dialogs', async () => {
      const events = await this.getService<EventBus>('events');
      return new DialogService(events);
    });
  }

  async getService<T>(name: string): Promise<T> {
    return this.services.get<T>(name);
  }

  // Connect built-in IPC channels
  private async connectBuiltInChannels() {
    const events = await this.getService<EventBus>('events');
    const processes = await this.getService<ProcessManager>('processes');
    const workArea = await this.getService<WorkAreaService>('workArea');
    const taskbarSettings = await this.getService<TaskbarSettingsService>('taskbarSettings');
    const desktopSettings = await this.getService<DesktopSettingsService>('desktopSettings');
    const vfs = await this.getService<IndexedDBVFS>('vfs');
    const currentUser = await this.getService<CurrentUserService>('currentUser');

    // Get current user info
    events.on('kernel:get-current-user', () => {
      const user = currentUser.getCurrentUser();
      const userInfo = {
        username: user.username,
        isAdmin: currentUser.isAdmin(),
      };
      events.emit('kernel:current-user-info', userInfo, 'kernel');
    });

    // App pin/unpin request - only kernel can modify user settings
    events.on('kernel:app:set-taskbar-pinned', async ({ appId, pinned }) => {
      if (typeof appId !== 'string' || typeof pinned !== 'boolean') {
        console.warn('[Kernel] Invalid app:set-taskbar-pinned request:', { appId, pinned });
        return;
      }
      await taskbarSettings.setPinned(appId, pinned);

      // Notify listeners (Taskbar, AppManager, etc.) about change
      if (pinned) {
        events.emit('kernel:taskbar:app-pinned', { appId }, 'kernel');
      } else {
        events.emit('kernel:taskbar:app-unpinned', { appId }, 'kernel');
      }
    });

    // Get pinned apps for taskbar
    events.on('kernel:taskbar:get-pinned-apps', () => {
      const pinnedApps = taskbarSettings.getPinnedApps();
      events.emit('kernel:taskbar:pinned-apps-response', pinnedApps, 'kernel');
    });

    // Desktop: get apps
    events.on('desktop:get-apps', () => {
      const apps = desktopSettings.getApps();
      events.emit('desktop:apps-response', { apps }, 'kernel');
    });

    // Desktop: save apps
    events.on('desktop:save-apps', async ({ apps }) => {
      if (Array.isArray(apps)) {
        await desktopSettings.saveApps(apps);
      }
    });

    // Desktop: get apps list (only IDs)
    events.on('desktop:get-apps-list', () => {
      const apps = desktopSettings.getApps();
      events.emit('desktop:apps-list', { apps: apps.map(icon => icon.appId) }, 'kernel');
    });

    // process ask to kill myself
    events.on('kernel:process:kill', ({ pid }) => {
      if (pid === undefined) {
        console.warn('No PID provided for process kill request.');
        return;
      }

      processes.stopProcess(pid);
    });

    // list processes request
    events.on('kernel:process:list', _ => {
      const list = processes.list();
      events.emit('kernel:response', { list }, 'kernel');
    });

    // Register/unregister work area
    events.on('workarea:register', ({ id, area }) => {
      workArea.registerReservedArea(id, area);
      console.log(`[WorkArea] Registered ${id}:`, area);
    });

    events.on('workarea:unregister', ({ id }) => {
      workArea.unregisterReservedArea(id);
      console.log(`[WorkArea] Unregistered ${id}`);
    });

    // VFS operations for Terminal and other apps
    events.on('vfs:stat', async ({ path, responseChannel }) => {
      try {
        const stat = await vfs.stat(path);
        events.emit(responseChannel, { ...stat, error: null }, 'kernel');
      } catch (error) {
        events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    events.on('vfs:readdir', async ({ path, responseChannel }) => {
      try {
        const names = await vfs.readdir(path);
        // Get full info for each entry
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
        events.emit(responseChannel, { entries, error: null }, 'kernel');
      } catch (error) {
        events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    events.on('vfs:readfile', async ({ path, responseChannel }) => {
      try {
        const content = await vfs.readFile(path);
        events.emit(responseChannel, { content, error: null }, 'kernel');
      } catch (error) {
        events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    events.on('vfs:writefile', async ({ path, content, responseChannel }) => {
      try {
        await vfs.writeFile(path, content);
        events.emit(responseChannel, { error: null }, 'kernel');
      } catch (error) {
        events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    events.on('vfs:mkdir', async ({ path, responseChannel }) => {
      try {
        await vfs.mkdir(path);
        events.emit(responseChannel, { error: null }, 'kernel');
      } catch (error) {
        events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    events.on('vfs:remove', async ({ path, responseChannel }) => {
      try {
        await vfs.rm(path);
        events.emit(responseChannel, { error: null }, 'kernel');
      } catch (error) {
        events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    events.on('vfs:rename', async ({ oldPath, newPath, responseChannel }) => {
      try {
        const newName = newPath.split('/').pop() || '';
        await vfs.rename(oldPath, newName);
        events.emit(responseChannel, { error: null }, 'kernel');
      } catch (error) {
        events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    events.on('vfs:copy', async ({ sourcePath, destPath, responseChannel }) => {
      try {
        await vfs.copy(sourcePath, destPath);
        events.emit(responseChannel, { error: null }, 'kernel');
      } catch (error) {
        events.emit(
          responseChannel,
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    // Process list response with proper channel name
    events.on('kernel:process:list', () => {
      const processList = processes.list();
      events.emit('kernel:process:list-response', processList, 'kernel');
    });

    // Kill process response
    events.on('kernel:process:kill', ({ pid }) => {
      if (pid === undefined) {
        events.emit('kernel:process:kill-response', { error: 'No PID provided' }, 'kernel');
        return;
      }

      try {
        processes.stopProcess(pid);
        events.emit('kernel:process:kill-response', { error: null }, 'kernel');
      } catch (error) {
        events.emit(
          'kernel:process:kill-response',
          { error: error instanceof Error ? error.message : String(error) },
          'kernel',
        );
      }
    });

    // App launch request
    events.on('kernel:app:launch', async ({ appId, args }) => {
      try {
        events.emit('app:launch', { appId, payload: args });
      } catch (error) {
        console.error('[Kernel] Failed to launch app:', error);
      }
    });

    // Installer management IPC (only system apps allowed)
    events.on(
      'installer:list-pending',
      async ({ responseChannel }: { responseChannel: string }, ctx) => {
        if (!ctx.sender?.startsWith('system:')) {
          console.warn('[Security] Non-system app attempted to list pending installs:', ctx.sender);
          return;
        }
        const registry = await this.getService<AppRegistry>('appRegistry');
        const pending = registry.listPendingInstalls();
        events.emit(responseChannel, { pending }, 'kernel');
      },
    );

    events.on(
      'installer:approve',
      async (
        { installId, responseChannel }: { installId: string; responseChannel?: string },
        ctx,
      ) => {
        if (!ctx.sender?.startsWith('system:')) {
          console.warn('[Security] Non-system app attempted to approve install:', ctx.sender);
          if (responseChannel) events.emit(responseChannel, { error: 'unauthorized' }, 'kernel');
          return;
        }
        const installer = await this.getService<InstallerService>('installer');
        try {
          await installer.approveInstall(installId);
          // Emit both global and responseChannel if provided
          events.emit('installer:approve:done', { installId }, 'kernel');
          if (responseChannel) events.emit(responseChannel, { ok: true, installId }, 'kernel');
        } catch (err) {
          console.error('[Kernel] approveInstall failed:', err);
          events.emit('installer:approve:failed', { installId, reason: String(err) }, 'kernel');
          if (responseChannel)
            events.emit(responseChannel, { error: String(err), installId }, 'kernel');
        }
      },
    );

    events.on(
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
          if (responseChannel) events.emit(responseChannel, { error: 'unauthorized' }, 'kernel');
          return;
        }
        const installer = await this.getService<InstallerService>('installer');
        try {
          await installer.rejectInstall(installId, reason);
          events.emit('installer:reject:done', { installId }, 'kernel');
          if (responseChannel) events.emit(responseChannel, { ok: true, installId }, 'kernel');
        } catch (err) {
          console.error('[Kernel] rejectInstall failed:', err);
          events.emit('installer:reject:failed', { installId, reason: String(err) }, 'kernel');
          if (responseChannel)
            events.emit(responseChannel, { error: String(err), installId }, 'kernel');
        }
      },
    );

    // Install from VFS (dev flow) - allow system apps or admin users
    events.on(
      'installer:install-from-vfs',
      async (
        {
          path,
          source,
          responseChannel,
        }: { path: string; source?: 'vfs' | 'download' | 'system'; responseChannel?: string },
        ctx,
      ) => {
        // Allow if system sender or current user is admin
        if (!ctx.sender?.startsWith('system:') && !currentUser.isAdmin()) {
          console.warn('[Security] Unauthorized installer request:', ctx.sender);
          if (responseChannel) events.emit(responseChannel, { error: 'unauthorized' }, 'kernel');
          return;
        }

        const installer = await this.getService<InstallerService>('installer');
        try {
          const res = await installer.installFromVFS(path, { source });
          if (responseChannel) events.emit(responseChannel, { installId: res.installId }, 'kernel');
        } catch (err) {
          console.error('[Kernel] install-from-vfs failed:', err);
          if (responseChannel) events.emit(responseChannel, { error: String(err) }, 'kernel');
        }
      },
    );
  }
}
