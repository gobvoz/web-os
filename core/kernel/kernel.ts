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
import { WindowRenderer } from '@ui/window-renderer';
import { Scheduler } from './scheduler';
import { TaskbarSettingsService } from '@core/services/taskbar-settings.service';

export class Kernel {
  public services: ServiceRegistry;

  constructor() {
    this.services = new ServiceRegistry();
  }

  async boot() {
    console.log('Kernel booting...');

    // Initialize VFS BEFORE anything else
    await this.initVFS();

    this.registerCoreServices();

    // Initialize core services
    await this.getService<EventBus>('events');
    await this.getService<ProcessManager>('processes');
    await this.getService<Scheduler>('scheduler');
    await this.getService<WindowManagerService>('windowManager');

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
    this.services.registerInstance('archive', new TarGzService());
    this.services.registerInstance('workArea', new WorkAreaService());

    // TaskbarSettings lazy singleton
    this.services.registerFactory('taskbarSettings', async () => {
      const settings = new TaskbarSettingsService(this);
      await settings.init();
      return settings;
    });

    // WindowManagerService lazy singleton
    this.services.registerFactory('windowManager', async () => {
      const events = await this.getService<EventBus>('events');
      const wm = new WindowManagerService(events);
      return wm;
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

    // App pin/unpin request - only kernel can modify user settings
    events.on('kernel:app:set-pinned', async ({ appId, pinned }) => {
      if (typeof appId !== 'string' || typeof pinned !== 'boolean') {
        console.warn('[Kernel] Invalid app:set-pinned request:', { appId, pinned });
        return;
      }
      await taskbarSettings.setPinned(appId, pinned);
    });

    // Get pinned apps for taskbar
    events.on('kernel:taskbar:get-pinned-apps', () => {
      const pinnedApps = taskbarSettings.getPinnedApps();
      events.emit('kernel:taskbar:pinned-apps-response', pinnedApps, 'kernel');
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
  }
}
