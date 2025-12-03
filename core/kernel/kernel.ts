import { EventBus } from '@core/ipc/event-bus';
import { ProcessManager } from '@core/process/process-manager';
import { ServiceRegistry } from './service-registry';

export class Kernel {
  public services: ServiceRegistry;

  constructor() {
    this.services = new ServiceRegistry();
  }

  async boot() {
    console.log('Kernel booting...');

    this.registerCoreServices();

    // Initialize core services
    await this.getService<EventBus>('events');
    await this.getService<ProcessManager>('processes');

    console.log('Kernel ready.');
  }

  private registerCoreServices() {
    this.services.registerFactory('events', () => new EventBus());
    this.services.registerFactory('processes', () => new ProcessManager());
  }

  async getService<T>(name: string): Promise<T> {
    return this.services.get<T>(name);
  }
}
