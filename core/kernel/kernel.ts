import { EventBus } from '../ipc/event-bus';
import { ServiceRegistry } from './service-registry';
import { ProcessManager } from '../process/process-manager';

export class Kernel {
  public events: EventBus;
  public services: ServiceRegistry;
  public processes: ProcessManager;

  constructor() {
    this.events = new EventBus();
    this.services = new ServiceRegistry();
    this.processes = new ProcessManager();
  }

  async boot() {
    console.log('Kernel booting...');

    this.registerCoreServices();
    console.log('Kernel ready.');
  }

  private registerCoreServices() {
    this.services.register('events', this.events);
    this.services.register('processes', this.processes);
  }
}
