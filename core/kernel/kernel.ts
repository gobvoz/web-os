import { EventBus } from '@core/ipc/event-bus';
import { ProcessManager } from '@core/process/process-manager';
import { WindowManagerService } from '@core/ui/window-manager.service';
import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import { TarGzService } from '@core/archive/targz.service';
import { ServiceRegistry } from './service-registry';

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
    await this.getService<WindowManagerService>('windowManager');

    this.connectBuiltInChannels();

    console.log('Kernel ready.');
  }

  private async initVFS() {
    const vfs = new IndexedDBVFS('vfs');

    await vfs.init();
    await vfs.initDefaultStructure();

    this.services.registerInstance('vfs', vfs);
  }

  private registerCoreServices() {
    this.services.registerFactory('events', () => new EventBus());
    this.services.registerFactory('processes', () => new ProcessManager());

    this.services.registerInstance('archive', new TarGzService());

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
  }
}
