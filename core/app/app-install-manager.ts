import { EventBus } from '@core/ipc/event-bus';
import { IPC } from '@core/ipc/types/ipc-channels.type';
import { AppDefinition } from './app-definition';
import { AppDefinitionExtended, AppValidation } from './app-validation';
import { ManifestHasher } from './manifest-hasher';
import { AppRegistryPersistence, InstallRecord } from './app-registry-persistence';

/**
 * App Install Manager - manages installation workflow and approval process
 */
export class AppInstallManager {
  private installs: InstallRecord[] = [];

  constructor(
    private persistence: AppRegistryPersistence,
    private hasher: ManifestHasher,
    private validation: AppValidation,
    private events: EventBus,
  ) {}

  /**
   * Initialize - load install records from persistence
   */
  async init(): Promise<void> {
    this.installs = await this.persistence.loadInstalls();
  }

  /**
   * Install package (creates install job). Does not apply manifest until approved.
   */
  async installPackage(opts: {
    appId: string;
    source: 'download' | 'vfs' | 'system';
    manifest: AppDefinition;
    signature?: string | null;
    existingApp?: AppDefinitionExtended;
  }): Promise<{ installId: string }> {
    const { appId, source, manifest, signature = null, existingApp } = opts;
    const manifestHash = await this.hasher.hash(manifest);
    const now = Date.now();
    const installId = `${appId}-${now}`;

    const record: InstallRecord = {
      id: installId,
      appId,
      source,
      manifest,
      manifestHash,
      signature,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    // Detect permission expansion when updating existing app
    if (existingApp) {
      const oldPerm = JSON.stringify(existingApp.permissions || {});
      const newPerm = JSON.stringify(manifest.permissions || {});
      if (oldPerm !== newPerm) {
        record.status = 'pending'; // Requires approval
      }
    }

    this.installs.push(record);
    await this.persistence.saveInstalls(this.installs);

    // Emit event for UI
    this.events.emit(IPC.Installer.Pending, { installId, appId, source }, 'kernel');

    return { installId };
  }

  /**
   * List pending install jobs
   */
  listPendingInstalls(): InstallRecord[] {
    return this.installs.filter(i => i.status === 'pending');
  }

  /**
   * Approve install and return metadata to apply to registry
   */
  async approveInstall(installId: string): Promise<AppDefinitionExtended> {
    const rec = this.installs.find(i => i.id === installId);
    if (!rec) throw new Error('Install job not found');

    rec.status = 'approved';
    rec.updatedAt = Date.now();

    // Create metadata for registry
    const meta: AppDefinitionExtended = {
      ...(rec.manifest as AppDefinitionExtended),
      manifestHash: rec.manifestHash,
      source: rec.source,
      trusted: true,
      installedAt: Date.now(),
      pendingApproval: false,
    };

    // Validate and resolve icon
    const validation = this.validation.validateAppId(meta.id);
    if (!validation.valid) {
      throw new Error(validation.error);
    }
    this.validation.resolveIconPath(meta);

    rec.status = 'done';
    rec.updatedAt = Date.now();
    await this.persistence.saveInstalls(this.installs);

    this.events.emit(IPC.Installer.Approved, { installId, appId: rec.appId }, 'kernel');
    this.events.emit(IPC.Installer.Done, { installId, appId: rec.appId }, 'kernel');

    return meta;
  }

  /**
   * Reject install job
   */
  async rejectInstall(installId: string, reason?: string): Promise<void> {
    const rec = this.installs.find(i => i.id === installId);
    if (!rec) throw new Error('Install job not found');

    rec.status = 'rejected';
    rec.reason = reason;
    rec.updatedAt = Date.now();
    await this.persistence.saveInstalls(this.installs);

    this.events.emit(IPC.Installer.Rejected, { installId, appId: rec.appId, reason }, 'kernel');
  }
}
