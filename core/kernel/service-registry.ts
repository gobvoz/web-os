export class ServiceRegistry {
  private services = new Map<string, any>();

  register<T>(name: string, service: T) {
    if (this.services.has(name)) {
      throw new Error(`Service "${name}" already exists`);
    }
    this.services.set(name, service);
  }

  get<T>(name: string): T {
    const service = this.services.get(name);
    if (!service) {
      throw new Error(`Service "${name}" not found`);
    }
    return service as T;
  }

  has(name: string): boolean {
    return this.services.has(name);
  }
}
