import type { Kernel } from './kernel';
import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';
import { UserManager } from '@core/user/user-manager';
import { CurrentUserService } from '@core/user/current-user.service';
import { ShellService } from '@core/shell/shell.service';
import { registerBuiltInCommands } from '@core/shell/commands';
import { AuditLogger } from '@core/security/audit-logger';
import { AppLoader } from '@core/app/app-loader';
import { AppRuntimeService } from '@core/app/app-runtime.service';
import { AppRegistry } from '@core/app/app-registry';
import { InstallerService } from '@core/app/installer.service';
import { TaskbarSettingsService } from '@core/services/taskbar-settings.service';
import { DesktopSettingsService } from '@core/services/desktop-settings.service';
import { NotificationService } from '@core/notifications/notification.service';
import { DialogService } from '@core/ui/dialog.service';
import { WindowManagerService } from '@core/ui/window-manager.service';
import { WorkAreaService } from '@core/ui/work-area.service';
import { WindowRenderer } from '@ui/window-renderer';
import { ensureInitialStructure } from './initial-structure';
import { EventBus } from '@core/ipc/event-bus';
import { ProcessManager } from '@core/process/process-manager';
import BootstrapLogger from '@core/logging/bootstrap-logger';
import { Logger } from '@core/logging/logger';
import { createPermissionChecker } from '@core/ipc/middlewares/permission-checker.middleware';
import { GlobalErrorHandler } from '@core/app/global-error-handler';

/**
 * Boot Sequence - manages initialization order of kernel subsystems.
 * Implements ordered startup phases with dependency management.
 */
export class BootSequence {
  constructor(private kernel: Kernel) {}

  async execute(): Promise<void> {
    console.log('[BootSequence] Starting system initialization...');

    // service sequence below depends on inter-service dependencies
    await this.initVFS(); // Phase 1: VFS (required by all other subsystems)
    await this.initUserManagement(); // Phase 2: User Management (depends on VFS)
    await this.initShell(); // Phase 3: Shell (depends on VFS)
    await this.initAuditLogger(); // Phase 4: Audit Logger (depends on VFS)
    // Phase 5: Application Infrastructure
    await this.initAppLoader();
    await this.initAppRuntime();
    await this.initAppRegistry();

    await this.initUIServices(); // Phase 6: UI Subsystems (includes notifications)
    await this.initGlobalErrorHandler(); // Phase 6.5: Global Error Handler (depends on notifications)
    await this.initWindowRenderer(); // Phase 7: Window Renderer (final UI initialization)
    await this.wireServices(); // Phase 8: Wire services together

    console.log('[BootSequence] System initialization complete');
  }

  /**
   * Wire services together - set up cross-service dependencies
   */
  private async wireServices(): Promise<void> {
    const events = await this.kernel.getService<EventBus>('events');
    const processes = await this.kernel.getService<ProcessManager>('processes');
    const appRegistry = await this.kernel.getService<AppRegistry>('appRegistry');
    const auditLogger = await this.kernel.getService<AuditLogger>('auditLogger');

    // Connect EventBus to ProcessManager
    processes.setEventBus(events);

    // Set app resolver for EventBus (resolves app ID or PID to manifest)
    events.setAppResolver((id: string) => {
      // Try manifest ID first
      const byId = appRegistry.getAppById(id);
      if (byId) return byId;

      // If ID is numeric, try to resolve as PID
      const pid = Number(id);
      if (!Number.isNaN(pid)) {
        const proc = processes.list().find((p: any) => p.pid === pid);
        if (proc && proc.appId) {
          return appRegistry.getAppById(proc.appId);
        }
      }

      return undefined;
    });

    // Set audit logger for EventBus
    events.setAuditLogger(auditLogger);

    // Add permission checker middleware
    const permissionChecker = createPermissionChecker({
      auditLogger,
      getAppManifest: (sender: string) => {
        // Extract app ID from sender string and get manifest
        const appId = sender.startsWith('app:')
          ? sender.substring(4)
          : sender.startsWith('system:')
            ? sender.substring(7)
            : null;

        if (appId) {
          return appRegistry.getAppById(appId);
        }
        return undefined;
      },
    });

    // Register permission middleware (runs before channel-specific handlers)
    events.use(permissionChecker);

    console.log('[BootSequence] Permission system initialized');
  }

  private async initVFS(): Promise<void> {
    const vfs = new IndexedDBVFS('vfs');
    await vfs.init();
    this.kernel.services.registerInstance('vfs', vfs);

    // Ensure default structure exists
    try {
      await ensureInitialStructure(this.kernel);
    } catch (err) {
      console.warn('[BootSequence] Initial structure setup failed:', err);
    }
  }

  private async initUserManagement(): Promise<void> {
    const vfs = await this.kernel.getService<VFSDriver>('vfs');
    const userManager = new UserManager(vfs);
    const currentUser = new CurrentUserService(userManager);

    this.kernel.services.registerInstance('userManager', userManager);
    this.kernel.services.registerInstance('currentUser', currentUser);

    await userManager.init();
    await currentUser.init();
  }

  private async initShell(): Promise<void> {
    const vfs = await this.kernel.getService<VFSDriver>('vfs');
    const shell = new ShellService(vfs);
    registerBuiltInCommands(shell, vfs, this.kernel);

    this.kernel.services.registerInstance('shell', shell);

    // Connect bootstrap logger to shell if available
    try {
      const bootstrap = await this.kernel.getService<BootstrapLogger>('bootstrapLogger');
      const mainLogger = await this.kernel.getService<Logger>('logger');
      if (mainLogger && typeof mainLogger.setCommandHandler === 'function') {
        mainLogger.setCommandHandler(async (line: string) => {
          try {
            const res = await shell.execute(line, { cwd: shell.getCwd() });
            if (res && res.stdout) mainLogger.info(res.stdout);
          } catch (err: any) {
            mainLogger.error(err.message || String(err));
          }
        });
      }
    } catch {
      // Bootstrap logger not available
    }
  }

  private async initAuditLogger(): Promise<void> {
    const auditLogger = new AuditLogger();
    this.kernel.services.registerInstance('auditLogger', auditLogger);
  }

  private async initGlobalErrorHandler(): Promise<void> {
    const notifications = await this.kernel.getService<NotificationService>('notifications');
    const auditLogger = await this.kernel.getService<AuditLogger>('auditLogger');

    const errorHandler = new GlobalErrorHandler(notifications, auditLogger);
    errorHandler.init();

    this.kernel.services.registerInstance('errorHandler', errorHandler);
  }

  private async initAppLoader(): Promise<void> {
    const vfs = await this.kernel.getService<VFSDriver>('vfs');
    const appLoader = new AppLoader(vfs);
    this.kernel.services.registerInstance('appLoader', appLoader);
  }

  private async initAppRuntime(): Promise<void> {
    const appLoader = await this.kernel.getService<AppLoader>('appLoader');
    const appRuntime = new AppRuntimeService(this.kernel, appLoader);
    this.kernel.services.registerInstance('appRuntime', appRuntime);
  }

  private async initAppRegistry(): Promise<void> {
    const events = await this.kernel.getService<EventBus>('events');
    const runtime = await this.kernel.getService<AppRuntimeService>('appRuntime');
    const appRegistry = new AppRegistry(this.kernel, events, runtime);
    await appRegistry.init();
    this.kernel.services.registerInstance('appRegistry', appRegistry);

    // Initialize Installer Service (depends on AppRegistry and AuditLogger)
    const auditLogger = await this.kernel.getService<AuditLogger>('auditLogger');
    const installer = new InstallerService(this.kernel, events, appRegistry, auditLogger);
    this.kernel.services.registerInstance('installer', installer);
  }

  private async initUIServices(): Promise<void> {
    const events = await this.kernel.getService<EventBus>('events');

    const taskbarSettings = new TaskbarSettingsService(this.kernel);
    const desktopSettings = new DesktopSettingsService(this.kernel);
    const notificationService = new NotificationService(events);
    const dialogService = new DialogService(events);
    const windowManager = new WindowManagerService(events);
    const workArea = new WorkAreaService();

    this.kernel.services.registerInstance('taskbarSettings', taskbarSettings);
    this.kernel.services.registerInstance('desktopSettings', desktopSettings);
    this.kernel.services.registerInstance('notifications', notificationService);
    this.kernel.services.registerInstance('dialogs', dialogService);
    this.kernel.services.registerInstance('windowManager', windowManager);
    this.kernel.services.registerInstance('workArea', workArea);

    await windowManager.init();
    await taskbarSettings.init();
    await desktopSettings.init();
  }

  private async initWindowRenderer(): Promise<void> {
    const events = await this.kernel.getService<EventBus>('events');
    const workArea = await this.kernel.getService<WorkAreaService>('workArea');
    const renderer = new WindowRenderer(events, workArea);
    renderer.init();
    this.kernel.services.registerInstance('windowRenderer', renderer);
  }
}
