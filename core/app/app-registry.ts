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
    extensions: ['.txt', '.md', '.json'],
  },
  { id: 'calculator', name: 'Calculator', entry: 'main.ts' },
  { id: 'counter', name: 'Counter', entry: 'main.ts' },
  {
    id: 'clock',
    name: 'Clock',
    entry: 'main.ts',
    window: {
      resizable: false,
      maximizable: false,
      minimizable: true,
      width: 300,
      height: 150,
    },
  },
  { id: 'file-manager', name: 'File Manager', entry: 'main.ts' },
  { id: 'text-editor', name: 'Text Editor', entry: 'main.ts' },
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
        this.apps = defaultApps.map(defaultApp => {
          const savedApp = savedApps.find(s => s.id === defaultApp.id);
          if (savedApp) {
            // Merge: keep saved data but override with new default window settings
            return {
              ...savedApp,
              window: defaultApp.window || savedApp.window, // Use new default if available
            };
          }
          return defaultApp;
        });

        // Add any saved apps that aren't in defaults (user-installed)
        const customApps = savedApps.filter(s => !defaultApps.find(d => d.id === s.id));
        this.apps.push(...customApps);

        // Update VFS with merged data
        await vfs.writeFile('/system/config/app-registry.json', JSON.stringify(this.apps, null, 2));
      } else {
        console.log('No saved apps found, using default apps.');
        await vfs.writeFile(
          '/system/config/app-registry.json',
          JSON.stringify(defaultApps, null, 2),
        );
        this.apps = defaultApps;
      }
    } catch {
      console.log('Error reading app registry, initializing with default apps.');
      await vfs.writeFile('/system/config/app-registry.json', JSON.stringify(defaultApps, null, 2));
      this.apps = defaultApps;
    }

    this.events.on('open-file', payload => this.openFile(payload));
    this.events.on('app:start', payload => this.startApp(payload));
    this.events.on('app:register', payload => this.registerApp(payload));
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

  private async startApp({ id }: { id: string }) {
    const app = this.apps.find(a => a.id === id);

    if (!app) {
      console.error('No application found with id: ', id);
      return;
    }

    await this.runtime.startApp(app);
  }

  private async registerApp(appDef: AppDefinitionExtended) {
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
