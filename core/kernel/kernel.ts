import { ServiceRegistry } from './service-registry';
import { BootstrapLogger } from '@core/logging/bootstrap-logger';
import { Logger } from '@core/logging/logger';
import { ServiceConfigurator } from './service-configurator';
import { BootSequence } from './boot-sequence';
import { IPCRouter } from './ipc-router';

/**
 * Kernel - minimal coordinator for system initialization.
 * Delegates to specialized modules for boot sequence, service configuration, and IPC routing.
 */
export class Kernel {
  public services: ServiceRegistry;

  constructor() {
    this.services = new ServiceRegistry();
    this.initializeLogging();
  }

  /**
   * Initialize bootstrap logging early for visibility during boot
   */
  private initializeLogging(): void {
    try {
      const bootstrap = new BootstrapLogger();
      this.services.registerInstance('bootstrapLogger', bootstrap);

      // Patch console to route through bootstrap logger
      const origLog = console.log.bind(console);
      const origWarn = console.warn.bind(console);
      const origError = console.error.bind(console);

      console.log = (...args: any[]) => {
        try {
          bootstrap.log('info', ...args);
        } catch {}
        origLog(...args);
      };
      console.warn = (...args: any[]) => {
        try {
          bootstrap.log('warn', ...args);
        } catch {}
        origWarn(...args);
      };
      console.error = (...args: any[]) => {
        try {
          bootstrap.log('error', ...args);
        } catch {}
        origError(...args);
      };

      // Create main Logger
      const mainLogger = new Logger(bootstrap);
      this.services.registerInstance('logger', mainLogger);
    } catch (e) {
      // DOM not available (tests/SSR) - skip bootstrap overlay
      console.log('[Kernel] Bootstrap logger init skipped:', e);
    }
  }

  /**
   * Boot the system - main entry point
   */
  async boot(): Promise<void> {
    console.log('[Kernel] Booting...');

    // Configure core services
    const configurator = new ServiceConfigurator();
    configurator.configure(this.services);

    // Execute boot sequence
    const bootSequence = new BootSequence(this);
    await bootSequence.execute();

    // Setup IPC routing
    const events = await this.getService<any>('events');
    const ipcRouter = new IPCRouter(events, this);
    await ipcRouter.registerAll();

    console.log('[Kernel] Ready.');
  }

  /**
   * Get a service from the registry
   */
  async getService<T>(name: string): Promise<T> {
    return this.services.get<T>(name);
  }
}
