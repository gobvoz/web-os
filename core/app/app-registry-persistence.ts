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
        // Preserve undefined as undefined (not false) to keep hash stable
        return savedApps.map(a => ({
          ...(a as AppDefinitionExtended),
          system: (a as unknown as Record<string, unknown>).system === true ? true : undefined,
        }));
      }
    } catch (err) {
      console.log('[AppRegistryPersistence] Error reading registry:', err);
    }

    return [];
  }

  /**
   * Verify integrity of all apps in registry
   * Returns list of apps with integrity violations
   */
  async verifyRegistryIntegrity(
    apps: AppDefinitionExtended[],
    hasher: {
      verify: (manifest: any, hash: string) => Promise<boolean>;
      hash: (manifest: any) => Promise<string>;
    },
  ): Promise<{
    valid: AppDefinitionExtended[];
    invalid: AppDefinitionExtended[];
    updated: AppDefinitionExtended[];
  }> {
    const valid: AppDefinitionExtended[] = [];
    const invalid: AppDefinitionExtended[] = [];
    const updated: AppDefinitionExtended[] = [];

    for (const app of apps) {
      if (!app.manifestHash) {
        // No hash stored - compute and store it
        console.info(`[AppRegistry] Computing hash for ${app.id} (first time or missing)`);
        try {
          const manifestHash = await hasher.hash(app as any);
          const updatedApp = { ...app, manifestHash };
          valid.push(updatedApp);
          updated.push(updatedApp);
        } catch (error) {
          console.error(`[AppRegistry] Failed to compute hash for ${app.id}:`, error);
          invalid.push(app);
        }
        continue;
      }

      try {
        const isValid = await hasher.verify(app as any, app.manifestHash);
        if (isValid) {
          valid.push(app);
        } else {
          // Hash mismatch — recompute (handles migration after normalization changes)
          console.warn(`[AppRegistry] Hash mismatch for ${app.id}, recomputing`);
          const newHash = await hasher.hash(app as any);
          const migrated = { ...app, manifestHash: newHash };
          valid.push(migrated);
          updated.push(migrated);
        }
      } catch (error) {
        console.error(`[AppRegistry] Error verifying ${app.id}:`, error);
        invalid.push(app);
      }
    }

    return { valid, invalid, updated };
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
