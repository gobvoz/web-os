import type { ServiceMap, ServiceName } from './service-map.type';

export interface Service {
  init?(): Promise<void> | void;
  dispose?(): Promise<void> | void;
}

export type ServiceFactory<T> = () => T | Promise<T>;

export interface RegisteredService<T> {
  instance?: T;
  factory?: ServiceFactory<T>;
  singleton: boolean;
  initializing: boolean;
}

export class ServiceRegistry {
  private services = new Map<string, RegisteredService<any>>();

  /**
   * Register service instance (type-safe)
   */
  registerInstance<K extends ServiceName>(name: K, instance: ServiceMap[K]): void {
    if (this.services.has(name)) {
      throw new Error(`Service '${name}' already registered`);
    }

    this.services.set(name, {
      instance,
      singleton: true,
      initializing: false,
    });
  }

  /**
   * Register service factory (type-safe)
   */
  registerFactory<K extends ServiceName>(
    name: K,
    factory: ServiceFactory<ServiceMap[K]>,
    singleton = true,
  ): void {
    if (this.services.has(name)) {
      throw new Error(`Service '${name}' already registered`);
    }

    this.services.set(name, {
      factory,
      singleton,
      initializing: false,
    });
  }

  /**
   * Get service by name (type-safe)
   * Returns correct type based on service name
   */
  async get<K extends ServiceName>(name: K): Promise<ServiceMap[K]> {
    const entry = this.services.get(name);

    if (!entry) {
      throw new Error(`Service '${name}' not found`);
    }

    // Already initialized singleton
    if (entry.instance && entry.singleton) {
      return entry.instance as ServiceMap[K];
    }

    // Lazy init via factory
    if (entry.factory) {
      if (entry.initializing) {
        throw new Error(`Circular dependency detected while initializing '${name}'`);
      }

      entry.initializing = true;

      const instance = await entry.factory();
      entry.initializing = false;

      // Run init() lifecycle if exists
      if ((instance as any).init) {
        await (instance as any).init();
      }

      if (entry.singleton) {
        entry.instance = instance;
      }

      return instance;
    }

    // Only instance exists (no factory)
    return entry.instance as ServiceMap[K];
  }

  async dispose(): Promise<void> {
    for (const [name, entry] of this.services) {
      if (entry.instance && entry.instance.dispose) {
        await entry.instance.dispose();
      }
    }
  }
}
