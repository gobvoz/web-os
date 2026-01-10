import type { VFSDriver } from '@core/vfs/vfs-driver.interface';
import type { AppDefinitionExtended } from './app-validation';

export interface InstallRecord {
  id: string; // install job id
  appId: string;
  source: 'download' | 'vfs' | 'system';
  manifest: AppDefinitionExtended;
  manifestHash: string;
  signature?: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'done' | 'failed';
  createdAt: number;
  updatedAt: number;
  reason?: string;
}

/**
 * App Registry Persistence - handles saving/loading app registry and install records
 */
export class AppRegistryPersistence {
  private readonly registryPath = '/system/config/app-registry.json';
  private readonly installsPath = '/system/config/install-jobs.json';

  constructor(private vfs: VFSDriver) {}

  /**
   * Load app registry from VFS
   */
  async loadRegistry(): Promise<AppDefinitionExtended[]> {
    try {
      const saved = await this.vfs.readFile(this.registryPath);
      if (typeof saved === 'string') {
        const savedApps = JSON.parse(saved) as AppDefinitionExtended[];

        // Normalize entries: rely only on explicit `system` boolean
        return savedApps.map(a => ({
          ...(a as AppDefinitionExtended),
          system: Boolean((a as unknown as Record<string, unknown>).system),
        }));
      }
    } catch (err) {
      console.log('[AppRegistryPersistence] Error reading registry:', err);
    }

    return [];
  }

  /**
   * Save app registry to VFS
   */
  async saveRegistry(apps: AppDefinitionExtended[]): Promise<void> {
    await this.vfs.writeFile(this.registryPath, JSON.stringify(apps, null, 2));
  }

  /**
   * Load install records from VFS
   */
  async loadInstalls(): Promise<InstallRecord[]> {
    try {
      const saved = await this.vfs.readFile(this.installsPath);
      if (typeof saved === 'string') {
        return JSON.parse(saved) as InstallRecord[];
      }
    } catch (err) {
      console.log('[AppRegistryPersistence] Error reading install records:', err);
    }

    return [];
  }

  /**
   * Save install records to VFS
   */
  async saveInstalls(installs: InstallRecord[]): Promise<void> {
    await this.vfs.writeFile(this.installsPath, JSON.stringify(installs, null, 2));
  }
}
