import { ServiceRegistry } from './service-registry';
import { EventBus } from '@core/ipc/event-bus';
import { ProcessManager } from '@core/process/process-manager';
import { Scheduler } from './scheduler';
import { TarGzService } from '@core/archive/targz.service';

/**
 * Service Configurator - centralizes service registration and dependency injection.
 * All core services are registered here in a declarative way.
 */
export class ServiceConfigurator {
  configure(registry: ServiceRegistry): void {
    // Core infrastructure services
    this.registerCoreServices(registry);
  }

  private registerCoreServices(registry: ServiceRegistry): void {
    registry.registerInstance('events', new EventBus()); // central message broker
    registry.registerInstance('processes', new ProcessManager()); // manages app processes
    registry.registerInstance('scheduler', new Scheduler()); // periodic task execution
    registry.registerInstance('tarGz', new TarGzService()); // tar/tar.gz extraction
  }
}
