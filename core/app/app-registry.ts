import { EventBus } from '@core/ipc/event-bus';
import { Kernel } from '../kernel/kernel';
import { AppRuntimeService } from './app-runtime.service';
import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import { AppDefinition } from './app-definition';

// Extended type for internal use
interface AppDefinitionExtended extends AppDefinition {
  type?: 'system' | 'user';
  system?: boolean;
  extensions?: string[];
}

// System apps that boot automatically
const systemApps = [
  { id: 'desktop', type: 'system' as const },
  { id: 'taskbar', type: 'system' as const },
];

// Default user and system apps available in the system
const defaultAppsList = [
  { id: 'app-manager', type: 'system' as const },
  { id: 'audit-viewer', type: 'system' as const },
  { id: 'text-editor', type: 'user' as const },
  { id: 'calculator', type: 'user' as const },
  { id: 'counter', type: 'user' as const },
  { id: 'clock', type: 'user' as const },
  { id: 'file-manager', type: 'user' as const },
  { id: 'terminal', type: 'user' as const },
  { id: 'security-test', type: 'user' as const },
];

export class AppRegistry {
  private apps: AppDefinitionExtended[] = [];

  constructor(
    private kernel: Kernel,
    private events: EventBus,
    private runtime: AppRuntimeService,
  ) {
    // Validate all default app IDs at startup (helps catch errors during development)
    this.validateDefaultAppIds();
  }

  /**
   * Validates all default application IDs on startup
   * Throws error if any default app has invalid ID
   */
  private validateDefaultAppIds() {
    const allApps = [...systemApps, ...defaultAppsList];
    for (const app of allApps) {
      const validation = this.validateAppId(app.id);
      if (!validation.valid) {
        throw new Error(`[AppRegistry] Default app has invalid ID: ${validation.error}`);
      }
    }
  }

  /**
   * Load manifest from file system
   */
  private async loadManifestFromFS(
    id: string,
    type: 'system' | 'user',
  ): Promise<AppDefinitionExtended | null> {
    try {
      const mod = await import(/* @vite-ignore */ `/apps/${type}/${id}/manifest.json`);
      const manifest = mod.default ?? mod;
      return {
        ...manifest,
        type,
        system: type === 'system',
      };
    } catch (err) {
      console.error(`[AppRegistry] Failed to load manifest for ${id}:`, err);
      return null;
    }
  }

  async init() {
    const vfs = await this.kernel.getService<IndexedDBVFS>('vfs');

    // Load all default apps from their manifest files
    const allDefaultApps = [...systemApps, ...defaultAppsList];
    const loadedApps: AppDefinitionExtended[] = [];

    for (const appInfo of allDefaultApps) {
      const manifest = await this.loadManifestFromFS(appInfo.id, appInfo.type);
      if (manifest) {
        this.resolveIconPath(manifest);
        loadedApps.push(manifest);
      }
    }

    try {
      const saved = await vfs.readFile('/system/config/app-registry.json');
      if (typeof saved === 'string') {
        const savedApps = JSON.parse(saved) as AppDefinitionExtended[];

        // Merge loaded apps with saved user settings
        this.apps = loadedApps.map(loadedApp => {
          const savedApp = savedApps.find(s => s.id === loadedApp.id);
          if (savedApp) {
            // Keep loaded manifest data but preserve user settings (like pinned status)
            return { ...loadedApp, ...savedApp };
          }
          return loadedApp;
        });

        // Add any custom user-installed apps that aren't in defaults
        const customApps = savedApps.filter(s => !loadedApps.find(d => d.id === s.id));
        customApps.forEach(app => this.resolveIconPath(app));
        this.apps.push(...customApps);

        console.log(
          '[AppRegistry] Loaded apps:',
          this.apps.map(a => a.id),
        );

        // Update VFS with merged data
        await vfs.writeFile('/system/config/app-registry.json', JSON.stringify(this.apps, null, 2));
      } else {
        console.log('[AppRegistry] No saved apps found, using loaded manifests.');
        this.apps = loadedApps;
        await vfs.writeFile('/system/config/app-registry.json', JSON.stringify(this.apps, null, 2));
        console.log(
          '[AppRegistry] Loaded apps:',
          this.apps.map(a => a.id),
        );
      }
    } catch (err) {
      console.log('[AppRegistry] Error reading app registry, using loaded manifests.', err);
      this.apps = loadedApps;
      await vfs.writeFile('/system/config/app-registry.json', JSON.stringify(this.apps, null, 2));
      console.log(
        '[AppRegistry] Loaded apps:',
        this.apps.map(a => a.id),
      );
    }

    this.events.on('open-file', payload => this.openFile(payload));
    this.events.on('app:start', payload => this.startApp(payload));
    this.events.on('app:register', payload => this.registerApp(payload));
    this.events.on('app:get-installed-apps', () => {
      this.events.emit('app:installed-apps-response', this.getInstalledApps(), 'kernel');
    });
    this.events.on('app:launch', payload => this.startApp(payload));
    // Note: app:set-pinned is now handled by kernel for security
  }

  // --------------------------
  // Open file with appropriate app
  // --------------------------
  private async openFile({ path }: { path: string }) {
    const ext = path.includes('.') ? '.' + path.split('.').pop() : '';

    // Find app by extension
    const app =
      this.apps.find(a => a.extensions?.includes(ext)) ||
      this.apps.find(a => a.id === 'text-editor'); // fallback

    if (!app) {
      console.error('No application found to open this file: ', path);
      return;
    }

    await this.runtime.startApp(app, { path });
  }

  private async startApp({ id, appId, payload }: { id?: string; appId?: string; payload?: any }) {
    const actualId = id || appId;
    const app = this.apps.find(a => a.id === actualId);

    if (!app) {
      console.error('[AppRegistry] No application found with id:', actualId);
      return;
    }

    await this.runtime.startApp(app, payload);
  }

  private resolveIconPath(appDef: AppDefinitionExtended): void {
    // Security: Always resolve icon path within app's own folder
    // Apps cannot access icons outside their directory
    if (appDef.icon) {
      // Skip if already resolved (starts with /apps/ or /icons/)
      if (appDef.icon.startsWith('/apps/') || appDef.icon.startsWith('/icons/')) {
        return;
      }

      // Determine app folder: use type if present, otherwise use system flag
      const appFolder = appDef.type || (appDef.system ? 'system' : 'user');

      // Remove any path traversal attempts (../, ./, /)
      let iconFile = appDef.icon
        .replace(/^\.?\/+/, '') // Remove leading ./ or /
        .replace(/\.\.\//g, '') // Remove ../ attempts
        .replace(/\\/g, '/'); // Normalize backslashes

      // If empty after sanitization, use default
      if (!iconFile) {
        iconFile = 'icon.svg';
      }

      // Force icon to be within app folder
      appDef.icon = `/apps/${appFolder}/${appDef.id}/${iconFile}`;
    } else {
      // No icon specified - use default
      appDef.icon = '/icons/default.svg';
    }
  }

  /**
   * Validates application ID format
   * Rules:
   * - Only lowercase letters (a-z), numbers (0-9), hyphens (-)
   * - Minimum 2 characters
   * - Cannot start or end with hyphen
   * - Cannot contain consecutive hyphens
   */
  private validateAppId(id: string): { valid: boolean; error?: string } {
    if (!id || typeof id !== 'string') {
      return { valid: false, error: 'Application ID is required and must be a string' };
    }

    if (id.length < 2) {
      return { valid: false, error: `Application ID "${id}" is too short (minimum 2 characters)` };
    }

    // Check for valid characters only: a-z, 0-9, hyphen
    const validCharsRegex = /^[a-z0-9-]+$/;
    if (!validCharsRegex.test(id)) {
      return {
        valid: false,
        error: `Application ID "${id}" contains invalid characters. Only lowercase letters, numbers, and hyphens are allowed`,
      };
    }

    // Cannot start with hyphen
    if (id.startsWith('-')) {
      return { valid: false, error: `Application ID "${id}" cannot start with a hyphen` };
    }

    // Cannot end with hyphen
    if (id.endsWith('-')) {
      return { valid: false, error: `Application ID "${id}" cannot end with a hyphen` };
    }

    // Cannot contain consecutive hyphens
    if (id.includes('--')) {
      return { valid: false, error: `Application ID "${id}" cannot contain consecutive hyphens` };
    }

    return { valid: true };
  }

  private async registerApp(appDef: AppDefinitionExtended) {
    // Validate application ID
    const validation = this.validateAppId(appDef.id);
    if (!validation.valid) {
      console.error('[AppRegistry] Invalid application ID:', validation.error);
      throw new Error(validation.error);
    }

    this.resolveIconPath(appDef);

    this.apps.push(appDef);
    const vfs = await this.kernel.getService<IndexedDBVFS>('vfs');
    await vfs.writeFile('/system/config/app-registry.json', JSON.stringify(this.apps, null, 2));
  }
  getInstalledApps(): AppDefinitionExtended[] {
    return [...this.apps];
  }

  getAppById(id: string): AppDefinitionExtended | undefined {
    return this.apps.find(a => a.id === id);
  }

  getAppsForFileType(fileType: string): AppDefinitionExtended[] {
    return this.apps.filter(app => app.extensions?.includes(fileType));
  }
}
