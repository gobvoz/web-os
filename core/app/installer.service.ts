import { EventBus } from '@core/ipc/event-bus';
import { IPC } from '@core/ipc/types/ipc-channels.type';
import { Kernel } from '../kernel/kernel';
import { AppRegistry } from './app-registry';
import { AuditLogger } from '../security/audit-logger';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';
import type { AppDefinition } from './app-definition';

export class InstallerService {
  constructor(
    private kernel: Kernel,
    private events: EventBus,
    private registry: AppRegistry,
    private audit?: AuditLogger,
  ) {}

  /**
   * Install by reading manifest from VFS path (e.g. /apps/dev/{id}/manifest.json)
   */
  async installFromVFS(path: string, opts?: { source?: 'vfs' | 'download' | 'system' }) {
    const vfs = await this.kernel.getService<VFSDriver>('vfs');
    try {
      // Input validation & normalization
      if (typeof path !== 'string' || path.trim() === '') {
        const msg = 'Path must be a non-empty string';
        this.events.emit(IPC.Installer.Failed, { path, reason: msg }, 'kernel');
        throw new Error(msg);
      }

      // Normalize Windows-style backslashes to forward slashes to be permissive
      // (allow users to paste Windows paths and convert them to VFS-style paths)
      let normalized = path.replace(/\\/g, '/');
      if (!normalized.startsWith('/')) normalized = '/' + normalized;

      // Accept either folder path (with or without trailing slash) or full manifest path
      // If user passed a folder (ends with / or is a dir), we'll look for manifest.json inside it.
      // If user passed a file path that ends with 'manifest.json', use it directly.
      let manifestPath = normalized;
      if (normalized.endsWith('/')) {
        manifestPath = normalized.endsWith('/')
          ? normalized + 'manifest.json'
          : normalized + '/manifest.json';
      } else if (!normalized.toLowerCase().endsWith('manifest.json')) {
        // If it's not manifest.json, treat it as folder (without trailing slash)
        manifestPath = normalized + '/manifest.json';
      }

      // Ensure manifest exists
      const manifestRaw = await vfs.readFile(manifestPath);
      if (manifestRaw == null) {
        const msg = `Manifest not found at path ${manifestPath}`;
        this.events.emit(IPC.Installer.Failed, { path: manifestPath, reason: msg }, 'kernel');
        throw new Error(msg);
      }

      // Normalize different possible storage formats: string, Uint8Array, or already-parsed object
      let manifest: AppDefinition;
      if (typeof manifestRaw === 'string') {
        manifest = JSON.parse(manifestRaw) as AppDefinition;
      } else if (manifestRaw instanceof Uint8Array) {
        const txt = new TextDecoder().decode(manifestRaw);
        manifest = JSON.parse(txt) as AppDefinition;
      } else if (typeof manifestRaw === 'object') {
        manifest = manifestRaw as unknown as AppDefinition;
      } else {
        const msg = `Unsupported manifest format at ${manifestPath}`;
        this.events.emit(IPC.Installer.Failed, { path: manifestPath, reason: msg }, 'kernel');
        throw new Error(msg);
      }

      // Validate manifest structure before installation
      // This ensures the manifest has all required fields and correct types
      try {
        await this.registry.validateManifest(manifest);
      } catch (validationError: any) {
        const msg = `Manifest validation failed: ${validationError.message}`;
        this.events.emit(IPC.Installer.Failed, { path: manifestPath, reason: msg }, 'kernel');
        throw new Error(msg);
      }

      const appId = manifest.id;
      // Try to copy the whole app folder from the provided VFS path into the runtime apps folder
      // so that runtime lookups that expect files under /apps/{user|system}/{id} will succeed.
      try {
        const targetType = opts?.source === 'system' ? 'system' : 'user';
        const targetFolder = `/apps/${targetType}/${appId}`;

        // derive source folder (parent of manifest)
        const srcNormalized = path.replace(/\\/g, '/');
        const idx = srcNormalized.lastIndexOf('/');
        const srcFolder = idx > 0 ? srcNormalized.substring(0, idx) : '/';

        await vfs.copy(srcFolder, targetFolder);
      } catch (copyErr) {
        // Non-fatal: registry will still hold manifest, but runtime may expect files on disk.
        console.warn(
          '[Installer] copy to apps folder failed, continuing to register manifest:',
          copyErr,
        );
      }

      const { installId } = await this.registry.installPackage({
        appId,
        source: opts?.source ?? 'vfs',
        manifest,
      });
      // Audit
      this.audit?.log({
        appId: appId,
        appName: manifest.name,
        operation: 'install',
        path: path,
        allowed: true,
      });

      return { installId };
    } catch (err) {
      this.events.emit(IPC.Installer.Failed, { path, reason: String(err) }, 'kernel');
      throw err;
    }
  }

  /**
   * Install given manifest directly (e.g. from upload)
   */
  async installFromManifest(
    manifest: AppDefinition,
    opts?: { source?: 'download' | 'vfs' | 'system'; signature?: string | null },
  ) {
    const appId = manifest.id;
    const { installId } = await this.registry.installPackage({
      appId,
      source: opts?.source ?? 'download',
      manifest,
      signature: opts?.signature ?? null,
    });
    return { installId };
  }

  async importSystemBuild(meta: {
    id: string;
    manifest: AppDefinition;
    signature?: string | null;
  }) {
    const { id, manifest, signature = null } = meta;
    return this.registry.installPackage({ appId: id, source: 'system', manifest, signature });
  }

  /**
   * Admin approves install job (delegates to registry)
   */
  async approveInstall(installId: string) {
    await this.registry.approveInstall(installId);
  }

  async rejectInstall(installId: string, reason?: string) {
    await this.registry.rejectInstall(installId, reason);
  }
}
