import { Kernel } from '../kernel/kernel';
import { AppDefinition } from './app-definition';
import { AppLoader } from './app-loader';
import { createSandbox } from './app-sandbox';
import { AppProcess } from './app-process';
import { EventBus } from '@core/ipc/event-bus';
import { IPC } from '@core/ipc/types/ipc-channels.type';
import { NotificationService } from '@core/notifications/notification.service';
import {
  ErrorRecoveryService,
  DEFAULT_RECOVERY_POLICY,
  SERVICE_RECOVERY_POLICY,
  type RecoveryPolicy,
} from './error-recovery.service';

export class AppRuntimeService {
  private confirmedApps = new Set<string>();
  private confirmedLoaded = false;
  private readonly confirmedFile = '/system/config/confirmed-apps.json';
  private errorRecovery?: ErrorRecoveryService;

  constructor(
    private kernel: Kernel,
    private loader: AppLoader,
  ) {}

  /**
   * Initialize error recovery system lazily
   */
  private async getErrorRecovery(): Promise<ErrorRecoveryService> {
    if (!this.errorRecovery) {
      const processes = await this.kernel.getService('processes');
      const notifications = await this.kernel.getService('notifications');
      const auditLogger = await this.kernel.getService('auditLogger');
      const dialogs = await this.kernel.getService('dialogs');

      this.errorRecovery = new ErrorRecoveryService(processes, notifications, auditLogger, dialogs);
    }
    return this.errorRecovery;
  }

  private async ensureConfirmedLoaded() {
    if (this.confirmedLoaded) return;

    try {
      const vfs = await this.kernel.getService<any>('vfs');
      const raw = await vfs.readFile(this.confirmedFile);
      if (raw) {
        const arr = JSON.parse(raw) as string[];
        for (const id of arr) this.confirmedApps.add(id);
      }
    } catch (err) {
      // ignore missing file or parse errors
    }

    this.confirmedLoaded = true;
  }

  private async persistConfirmed() {
    try {
      const vfs = await this.kernel.getService<any>('vfs');
      const dir = this.confirmedFile.substring(0, this.confirmedFile.lastIndexOf('/')) || '/';
      // ensure parent exists
      try {
        await vfs.mkdir(dir);
      } catch {
        // ignore
      }
      await vfs.writeFile(this.confirmedFile, JSON.stringify([...this.confirmedApps], null, 2));
    } catch {
      // best-effort
    }
  }

  private checkBroadPermissions(appDef: AppDefinition): boolean {
    const perms = appDef.permissions as any;
    if (!perms) return false;

    return (
      perms.vfs?.read?.includes('/**') ||
      perms.vfs?.write?.includes('/**') ||
      perms.system?.executeCommands === true ||
      perms.system?.allowProtectedPaths === true
    );
  }

  private waitForResponse(events: EventBus, channel: string, timeout = 30000) {
    return new Promise<boolean>(resolve => {
      let called = false;
      const handler = (payload: any) => {
        if (called) return;
        called = true;
        resolve(Boolean(payload));
      };

      events.on(channel, handler as any);

      setTimeout(() => {
        if (!called) {
          try {
            events.off(channel, handler as any);
          } catch {
            // ignore - handler may already be removed
          }
          resolve(false);
        }
      }, timeout);
    });
  }

  private async showPermissionWarning(appDef: AppDefinition): Promise<boolean> {
    const events = await this.kernel.getService<EventBus>('events');

    const resp = `permission:resp:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    // emit an event so UI can show dialog and respond on resp channel
    await events.emit(
      IPC.Dialog.PermissionWarning,
      { app: appDef, responseChannel: resp },
      'kernel',
    );

    const ok = await this.waitForResponse(events, resp, 30000);
    return ok;
  }

  async startApp(def: AppDefinition, payload?: any): Promise<number | null> {
    // ensure confirmed apps loaded
    await this.ensureConfirmedLoaded();

    // If app requests broad permissions, ensure the user has confirmed
    const needsWarning = this.checkBroadPermissions(def);
    if (needsWarning && !this.confirmedApps.has(def.id)) {
      const confirmed = await this.showPermissionWarning(def);
      const notifications = await this.kernel.getService<NotificationService>('notifications');
      if (!confirmed) {
        // notify and abort
        notifications.notify(
          'Launch cancelled',
          `${def.name} was not allowed to run with broad permissions`,
          'warn',
        );
        return null;
      }

      // user approved - persist
      this.confirmedApps.add(def.id);
      await this.persistConfirmed();
      notifications.notify(
        'App trusted',
        `${def.name} was allowed to run with elevated permissions`,
        'success',
      );
    }

    // loading the app entry point
    const entry = await this.loader.load(def);

    // Load app styles if defined in manifest
    let cleanupStyles: (() => void) | null = null;
    if (def.styles && Array.isArray(def.styles) && def.styles.length > 0) {
      cleanupStyles = await this.loader.loadStyles(def.id, def.styles);
    }

    // creating PID
    const processes = await this.kernel.getService<any>('processes');

    // creating app process holder
    let appProcess: AppProcess | null = null;

    const pid = processes.startProcess({
      name: def.name,
      appId: def.id,
      status: 'running',
      start() {},
      stop() {
        appProcess?.destroy();
        // Cleanup styles when app stops
        if (cleanupStyles) {
          cleanupStyles();
        }
      },
    });

    // creating app process with real pid
    appProcess = new AppProcess(pid, def, entry);

    // Set up error handler with recovery
    // Choose policy based on app type: services auto-restart, user apps require confirmation
    const recoveryPolicy =
      def.type === 'system' ? SERVICE_RECOVERY_POLICY : DEFAULT_RECOVERY_POLICY;

    appProcess.setErrorHandler(async (error: Error) => {
      const errorRecovery = await this.getErrorRecovery();
      await errorRecovery.handleError(
        {
          pid,
          appId: def.id,
          appName: def.name,
          error,
          timestamp: Date.now(),
        },
        recoveryPolicy,
        async () => {
          // Restart function - kill old process and start new one
          try {
            processes.kill(pid);
          } catch {
            // Process may already be dead
          }

          // Start new instance
          await this.startApp(def, payload);
        },
      );
    });

    // creating sandbox API
    const sandbox = await createSandbox(this.kernel, pid, appProcess, def);

    // Update stop handler to cleanup IPC subscriptions
    const processRef = processes.list().find((p: any) => p.pid === pid);
    if (processRef) {
      const originalStop = processRef.stop;
      processRef.stop = () => {
        // Cleanup IPC subscriptions before destroying
        if ((sandbox as any).__cleanup) {
          (sandbox as any).__cleanup();
        }
        originalStop();
      };
    }

    // starting the app process
    appProcess.start(sandbox, payload);

    return pid;
  }

  /**
   * Start an app from an arbitrary VFS path (dev mode).
   * Loads entry and styles from basePath instead of /apps/<id>/.
   * Does NOT require the app to be registered in the registry.
   */
  async startAppFromPath(
    basePath: string,
    manifest: AppDefinition,
    payload?: any,
  ): Promise<number | null> {
    // Resolve icon to absolute VFS path
    const def: AppDefinition = {
      ...manifest,
      icon: manifest.icon
        ? manifest.icon.startsWith('/')
          ? manifest.icon
          : `${basePath}/${manifest.icon}`
        : undefined,
    };

    // Permission check
    await this.ensureConfirmedLoaded();
    const needsWarning = this.checkBroadPermissions(def);
    if (needsWarning && !this.confirmedApps.has(def.id)) {
      const confirmed = await this.showPermissionWarning(def);
      if (!confirmed) return null;
      this.confirmedApps.add(def.id);
      await this.persistConfirmed();
    }

    // Load entry from custom path
    const entry = await this.loader.loadFromPath(basePath, def);

    // Load styles from custom path
    let cleanupStyles: (() => void) | null = null;
    if (def.styles && Array.isArray(def.styles) && def.styles.length > 0) {
      cleanupStyles = await this.loader.loadStylesFromPath(basePath, def.id, def.styles);
    }

    const processes = await this.kernel.getService<any>('processes');
    let appProcess: AppProcess | null = null;

    const pid = processes.startProcess({
      name: def.name,
      appId: def.id,
      status: 'running',
      start() {},
      stop() {
        appProcess?.destroy();
        if (cleanupStyles) cleanupStyles();
      },
    });

    appProcess = new AppProcess(pid, def, entry);

    appProcess.setErrorHandler(async (error: Error) => {
      const errorRecovery = await this.getErrorRecovery();
      await errorRecovery.handleError(
        { pid, appId: def.id, appName: def.name, error, timestamp: Date.now() },
        DEFAULT_RECOVERY_POLICY,
        async () => {
          try {
            processes.kill(pid);
          } catch {}
          await this.startAppFromPath(basePath, manifest, payload);
        },
      );
    });

    const sandbox = await createSandbox(this.kernel, pid, appProcess, def);

    // IPC cleanup on stop
    const processRef = processes.list().find((p: any) => p.pid === pid);
    if (processRef) {
      const originalStop = processRef.stop;
      processRef.stop = () => {
        if ((sandbox as any).__cleanup) (sandbox as any).__cleanup();
        originalStop();
      };
    }

    appProcess.start(sandbox, payload);
    return pid;
  }
}
