import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import { Kernel } from '@core/kernel/kernel';

/**
 * TaskbarSettings Service
 * Manages user-specific taskbar settings (pinned apps)
 * Settings are stored in user directory, not in app-registry
 */
export class TaskbarSettingsService {
  private pinnedApps: string[] = [];
  private settingsPath: string;

  constructor(private kernel: Kernel) {
    // TODO: Replace with actual user service when implemented
    // For now, use root user directory
    const userId = 'root';
    this.settingsPath = `/home/${userId}/.config/taskbar.json`;
  }

  async init() {
    await this.load();
  }

  /**
   * Load taskbar settings from VFS
   */
  private async load() {
    try {
      const vfs = await this.kernel.getService<IndexedDBVFS>('vfs');
      const content = await vfs.readFile(this.settingsPath);

      if (content) {
        const settings = JSON.parse(content.toString());

        if (Array.isArray(settings.pinnedApps) && settings.pinnedApps.length > 0) {
          this.pinnedApps = settings.pinnedApps;
          return; // Successfully loaded
        }
      }

      // If no content or invalid data, use defaults
      this.pinnedApps = ['calculator', 'text-editor', 'file-manager', 'clock'];
      await this.save();
    } catch {
      // Default pinned apps
      this.pinnedApps = ['calculator', 'text-editor', 'file-manager', 'clock'];
      await this.save();
    }
  }

  /**
   * Save taskbar settings to VFS
   */
  private async save() {
    const vfs = await this.kernel.getService<IndexedDBVFS>('vfs');
    const settings = {
      pinnedApps: this.pinnedApps,
    };
    await vfs.writeFile(this.settingsPath, JSON.stringify(settings, null, 2));
  }

  /**
   * Get list of pinned app IDs
   */
  getPinnedApps(): string[] {
    return [...this.pinnedApps];
  }

  /**
   * Check if app is pinned
   */
  isPinned(appId: string): boolean {
    return this.pinnedApps.includes(appId);
  }

  /**
   * Pin an app to taskbar
   */
  async pin(appId: string) {
    if (!this.pinnedApps.includes(appId)) {
      this.pinnedApps.push(appId);
      await this.save();
    }
  }

  /**
   * Unpin an app from taskbar
   */
  async unpin(appId: string) {
    const index = this.pinnedApps.indexOf(appId);
    if (index !== -1) {
      this.pinnedApps.splice(index, 1);
      await this.save();
    }
  }

  /**
   * Set pin state for an app
   */
  async setPinned(appId: string, pinned: boolean) {
    if (pinned) {
      await this.pin(appId);
    } else {
      await this.unpin(appId);
    }
  }
}
