import { EventBus } from '@core/ipc/event-bus';
import { IPC } from '@core/ipc/types/ipc-channels.type';
import { Kernel } from '../kernel/kernel';
import { AppRuntimeService } from './app-runtime.service';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';
import { AppDefinition } from './app-definition';
import { AppDefinitionExtended, AppValidation } from './app-validation';
import { ManifestHasher } from './manifest-hasher';
import { AppRegistryPersistence, InstallRecord } from './app-registry-persistence';
import { AppInstallManager } from './app-install-manager';

/**
 * App Registry - central registry of installed applications
 * Simplified to focus on app lookup and lifecycle coordination
 */
export class AppRegistry {
  private apps: AppDefinitionExtended[] = [];
  private validation: AppValidation;
  private hasher: ManifestHasher;
  private persistence!: AppRegistryPersistence;
  private installManager!: AppInstallManager;

  constructor(
    private kernel: Kernel,
    private events: EventBus,
    private runtime: AppRuntimeService,
  ) {
    this.validation = new AppValidation();
    this.hasher = new ManifestHasher();
  }

  async init() {
    const vfs = await this.kernel.getService<VFSDriver>('vfs');

    // Initialize persistence and install manager
    this.persistence = new AppRegistryPersistence(vfs);
    this.installManager = new AppInstallManager(
      this.persistence,
      this.hasher,
      this.validation,
      this.events,
    );

    // Load apps from VFS
    const loadedApps = await this.persistence.loadRegistry();

    // Verify integrity of all loaded apps
    const { valid, invalid, updated } = await this.persistence.verifyRegistryIntegrity(
      loadedApps,
      this.hasher,
    );

    // Only load apps that passed integrity check
    this.apps = valid;

    // Save registry if any apps had hashes computed
    if (updated.length > 0) {
      console.log(
        '[AppRegistry] Computed hashes for:',
        updated.map(a => a.id),
      );
      await this.persistence.saveRegistry(this.apps);
    }

    // Report integrity violations
    if (invalid.length > 0) {
      console.error(
        '[AppRegistry] Integrity check failed for apps:',
        invalid.map(a => a.id),
      );

      // Emit event for each compromised app
      for (const app of invalid) {
        this.events.emit(
          IPC.App.Error,
          {
            appId: app.id,
            error: 'Manifest integrity violation detected. App will not be loaded.',
          },
          'kernel',
        );
      }
    }

    await this.installManager.init();

    console.log(
      '[AppRegistry] Loaded apps:',
      this.apps.map(a => a.id),
    );

    // Register event handlers
    this.events.on(IPC.App.OpenFile, payload => this.openFile(payload));
    this.events.on(IPC.App.Start, payload => this.startApp(payload));
    this.events.on(IPC.App.Register, payload => this.registerApp(payload));
    this.events.on(IPC.App.GetInstalledApps, () => {
      this.events.emit(IPC.App.InstalledAppsResponse, this.getInstalledApps(), 'kernel');
    });
    this.events.on(IPC.App.Launch, payload => this.startApp(payload));
  }

  // --------------------------
  // Registry / Installer APIs
  // --------------------------

  /**
   * Install package - delegates to InstallManager
   */
  async installPackage(opts: {
    appId: string;
    source: 'download' | 'vfs' | 'system';
    manifest: AppDefinition;
    signature?: string | null;
  }): Promise<{ installId: string }> {
    const existing = this.apps.find(a => a.id === opts.appId);
    return this.installManager.installPackage({ ...opts, existingApp: existing });
  }

  /**
   * List pending installs - delegates to InstallManager
   */
  listPendingInstalls(): InstallRecord[] {
    return this.installManager.listPendingInstalls();
  }

  /**
   * Approve install - delegates to InstallManager and updates registry
   */
  async approveInstall(installId: string): Promise<void> {
    const meta = await this.installManager.approveInstall(installId);

    // Update registry
    const appIndex = this.apps.findIndex(a => a.id === meta.id);
    if (appIndex >= 0) {
      this.apps[appIndex] = { ...this.apps[appIndex], ...meta };
    } else {
      this.apps.push(meta);
    }

    await this.persistence.saveRegistry(this.apps);
  }

  /**
   * Reject install - delegates to InstallManager
   */
  async rejectInstall(installId: string, reason?: string): Promise<void> {
    return this.installManager.rejectInstall(installId, reason);
  }

  /**
   * Get manifest from registry (authoritative source)
   */
  getManifest(appId: string): AppDefinitionExtended | undefined {
    const app = this.apps.find(a => a.id === appId);
    return app ? this.withResolvedIcon(app) : undefined;
  }

  /**
   * Returns a copy of the app definition with the icon path resolved
   * to a full VFS path. The original stored manifest is never mutated,
   * so the hash stays stable.
   */
  private withResolvedIcon(app: AppDefinitionExtended): AppDefinitionExtended {
    if (!app.icon || app.icon.startsWith('/')) return { ...app };
    return { ...app, icon: `/apps/${app.id}/${app.icon}` };
  }

  // --------------------------
  // App Lifecycle
  // --------------------------

  /**
   * Open file with appropriate app based on extension
   */
  private async openFile({ path }: { path: string }) {
    const ext = path.includes('.') ? '.' + path.split('.').pop() : '';

    // Find app by extension
    const app =
      this.apps.find(a => a.extensions?.includes(ext)) ||
      this.apps.find(a => a.id === 'text-editor'); // fallback

    if (!app) {
      console.error('[AppRegistry] No application found to open file:', path);
      return;
    }

    await this.runtime.startApp(app, { path });
  }

  /**
   * Start app by ID
   */
  private async startApp({
    id,
    appId,
    payload,
  }: {
    id?: string;
    appId?: string;
    payload?: unknown;
  }) {
    const actualId = id || appId;
    const app = this.apps.find(a => a.id === actualId);

    if (!app) {
      console.error('[AppRegistry] No application found with id:', actualId);
      return;
    }

    // Verify manifest integrity before starting
    if (app.manifestHash) {
      try {
        await this.hasher.ensureIntegrity(app as AppDefinition, app.manifestHash);
      } catch (error: any) {
        console.error('[AppRegistry] Manifest integrity check failed:', error.message);
        this.events.emit(
          IPC.App.Error,
          {
            appId: app.id,
            error: 'Manifest integrity violation. Please reinstall the application.',
          },
          'kernel',
        );
        return;
      }
    }

    await this.runtime.startApp(app, payload);
  }

  /**
   * Register new app
   */
  private async registerApp(appDef: AppDefinitionExtended) {
    // Validate application ID
    const validation = this.validation.validateAppId(appDef.id);
    if (!validation.valid) {
      console.error('[AppRegistry] Invalid application ID:', validation.error);
      throw new Error(validation.error);
    }

    this.apps.push(appDef);
    await this.persistence.saveRegistry(this.apps);
  }

  // --------------------------
  // Query APIs
  // --------------------------

  getInstalledApps(): AppDefinitionExtended[] {
    return this.apps.map(app => this.withResolvedIcon(app));
  }

  getAppById(id: string): AppDefinitionExtended | undefined {
    const app = this.apps.find(a => a.id === id);
    return app ? this.withResolvedIcon(app) : undefined;
  }

  getAppsForFileType(fileType: string): AppDefinitionExtended[] {
    return this.apps.filter(app => app.extensions?.includes(fileType));
  }

  /**
   * Validates manifest structure
   * Throws error if validation fails
   */
  async validateManifest(manifest: unknown): Promise<void> {
    const result = this.validation.validateManifest(manifest);
    if (!result.valid) {
      throw new Error(result.error || 'Invalid manifest');
    }
  }
}
