import { EventBus } from '@core/ipc/event-bus';
import { Kernel } from '../kernel/kernel';
import { AppRuntimeService } from './app-runtime.service';
import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import { AppDefinition } from './app-definition';

// Extended type for internal use
interface AppDefinitionExtended extends AppDefinition {
  type?: 'system' | 'user';
  extensions?: string[];
}

const defaultApps: AppDefinitionExtended[] = [
  { id: 'Desktop', name: 'Desktop', entry: 'main.ts', type: 'system' },
  { id: 'Taskbar', name: 'Taskbar', entry: 'main.ts', type: 'system' },
  { id: 'AppManager', name: 'AppManager', entry: 'main.ts', type: 'system' },
  {
    id: 'text-editor',
    name: 'Text Editor',
    entry: 'main.ts',
    icon: 'text-editor.svg',
    extensions: ['.txt', '.md', '.json'],
  },
  {
    id: 'calculator',
    name: 'Calculator',
    entry: 'main.ts',
    icon: 'calculator.svg',
  },
  {
    id: 'counter',
    name: 'Counter',
    entry: 'main.ts',
    icon: 'icon.svg',
  },
  {
    id: 'clock',
    name: 'Clock',
    entry: 'main.ts',
    icon: 'clock.svg',
    window: {
      resizable: false,
      maximizable: false,
      minimizable: true,
      width: 300,
      height: 150,
    },
  },
  {
    id: 'file-manager',
    name: 'File Manager',
    entry: 'main.ts',
    icon: 'file-manager.svg',
  },
  {
    id: 'terminal',
    name: 'Terminal',
    entry: 'main.ts',
    icon: 'terminal.svg',
  },
];
export class AppRegistry {
  private apps: AppDefinitionExtended[] = defaultApps;

  constructor(
    private kernel: Kernel,
    private events: EventBus,
    private runtime: AppRuntimeService,
  ) {}

  async init() {
    const vfs = await this.kernel.getService<IndexedDBVFS>('vfs');

    try {
      const saved = await vfs.readFile('/system/config/app-registry.json');
      if (typeof saved === 'string') {
        const savedApps = JSON.parse(saved) as AppDefinitionExtended[];

        // Merge saved apps with defaultApps to get latest window settings
        // This ensures new default apps are added even if they weren't in saved file
        this.apps = defaultApps.map(defaultApp => {
          const savedApp = savedApps.find(s => s.id === defaultApp.id);
          if (savedApp) {
            // Merge: keep saved data but override with new defaults for window, icon
            const merged = {
              ...savedApp,
              icon: defaultApp.icon || savedApp.icon,
              window: defaultApp.window || savedApp.window, // Use new default if available
            };
            // Resolve icon path if needed
            this.resolveIconPath(merged);
            return merged;
          }
          // New default app that wasn't in saved file - add it
          this.resolveIconPath(defaultApp);
          return defaultApp;
        });

        // Add any saved apps that aren't in defaults (user-installed)
        const customApps = savedApps.filter(s => !defaultApps.find(d => d.id === s.id));
        customApps.forEach(app => this.resolveIconPath(app));
        this.apps.push(...customApps);

        console.log(
          '[AppRegistry] Loaded apps:',
          this.apps.map(a => a.id),
        );

        // Update VFS with merged data
        await vfs.writeFile('/system/config/app-registry.json', JSON.stringify(this.apps, null, 2));
      } else {
        console.log('[AppRegistry] No saved apps found, using default apps.');
        // Resolve icon paths for default apps
        defaultApps.forEach(app => this.resolveIconPath(app));
        await vfs.writeFile(
          '/system/config/app-registry.json',
          JSON.stringify(defaultApps, null, 2),
        );
        this.apps = defaultApps;
        console.log(
          '[AppRegistry] Loaded apps:',
          this.apps.map(a => a.id),
        );
      }
    } catch {
      console.log('[AppRegistry] Error reading app registry, initializing with default apps.');
      // Resolve icon paths for default apps
      defaultApps.forEach(app => this.resolveIconPath(app));
      await vfs.writeFile('/system/config/app-registry.json', JSON.stringify(defaultApps, null, 2));
      this.apps = defaultApps;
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
      const appFolder = (appDef.type || 'user') as 'system' | 'user';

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

  private async registerApp(appDef: AppDefinitionExtended) {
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
