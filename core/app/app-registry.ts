import { EventBus } from '@core/ipc/event-bus';
import { Kernel } from '../kernel/kernel';
import { AppRuntimeService } from './app-runtime.service';
import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';

interface AppDefinition {
  id: string;
  name: string;
  entry: string;
  type?: 'system' | 'user';
  extensions?: string[];
}

const defaultApps: AppDefinition[] = [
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
  { id: 'clock', name: 'Clock', entry: 'main.ts' },
  { id: 'file-manager', name: 'File Manager', entry: 'main.ts' },
  { id: 'text-editor', name: 'Text Editor', entry: 'main.ts' },
];

export class AppRegistry {
  private apps: AppDefinition[] = defaultApps;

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
        const savedApps = JSON.parse(saved) as AppDefinition[];
        this.apps = savedApps;
      } else {
        console.log('No saved apps found, using default apps.');
        await vfs.writeFile(
          '/system/config/app-registry.json',
          JSON.stringify(defaultApps, null, 2),
        );
      }
    } catch {
      console.log('Error reading app registry, initializing with default apps.');
      await vfs.writeFile('/system/config/app-registry.json', JSON.stringify(defaultApps, null, 2));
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

  private async registerApp(appDef: AppDefinition) {
    this.apps.push(appDef);
    const vfs = await this.kernel.getService<IndexedDBVFS>('vfs');
    await vfs.writeFile('/system/config/app-registry.json', JSON.stringify(this.apps, null, 2));
  }

  getInstalledApps(): AppDefinition[] {
    return [...this.apps];
  }

  getAppById(id: string): AppDefinition | undefined {
    return this.apps.find(a => a.id === id);
  }

  getAppsForFileType(fileType: string): AppDefinition[] {
    return this.apps.filter(app => app.extensions?.includes(fileType));
  }
}
