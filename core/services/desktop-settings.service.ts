import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import { Kernel } from '@core/kernel/kernel';

interface DesktopIcon {
  appId: string;
  position: { x: number; y: number };
}

interface DesktopSettings {
  apps: DesktopIcon[];
}

/**
 * DesktopSettings Service
 * Manages user-specific desktop settings (app icons and positions)
 * Settings are stored in user directory in VFS
 */
export class DesktopSettingsService {
  private settings: DesktopSettings = {
    apps: [],
  };
  private settingsPath: string;

  constructor(private kernel: Kernel) {
    // TODO: Replace with actual user service when implemented
    // For now, use root user directory
    const userId = 'root';
    this.settingsPath = `/home/${userId}/.config/desktop.json`;
  }

  async init() {
    await this.load();
  }

  /**
   * Load desktop settings from VFS
   */
  private async load() {
    try {
      const vfs = await this.kernel.getService<IndexedDBVFS>('vfs');
      const content = await vfs.readFile(this.settingsPath);

      if (content) {
        const settings = JSON.parse(content.toString());

        if (Array.isArray(settings.apps)) {
          this.settings.apps = settings.apps;
          return; // Successfully loaded
        }
      }

      // If no content or invalid data, use defaults
      this.settings.apps = [];
      await this.save();
    } catch {
      // Default: empty desktop
      this.settings.apps = [];
      await this.save();
    }
  }

  /**
   * Save desktop settings to VFS
   */
  private async save() {
    const vfs = await this.kernel.getService<IndexedDBVFS>('vfs');
    await vfs.writeFile(this.settingsPath, JSON.stringify(this.settings, null, 2));
  }

  /**
   * Get all desktop icons with positions
   */
  public getApps(): DesktopIcon[] {
    return [...this.settings.apps];
  }

  /**
   * Save complete apps array (used when positions change)
   */
  public async saveApps(apps: DesktopIcon[]): Promise<void> {
    this.settings.apps = apps;
    await this.save();
  }

  /**
   * Add app to desktop or update position
   */
  public async addApp(appId: string, position: { x: number; y: number }): Promise<void> {
    // Check if already exists
    const existingIndex = this.settings.apps.findIndex(icon => icon.appId === appId);
    if (existingIndex !== -1) {
      // Update position
      this.settings.apps[existingIndex].position = position;
    } else {
      // Add new
      this.settings.apps.push({ appId, position });
    }
    await this.save();
  }

  /**
   * Remove app from desktop
   */
  public async removeApp(appId: string): Promise<void> {
    this.settings.apps = this.settings.apps.filter(icon => icon.appId !== appId);
    await this.save();
  }

  /**
   * Check if app is on desktop
   */
  public isAppOnDesktop(appId: string): boolean {
    return this.settings.apps.some(icon => icon.appId === appId);
  }

  /**
   * Get app position
   */
  public getAppPosition(appId: string): { x: number; y: number } | null {
    const icon = this.settings.apps.find(icon => icon.appId === appId);
    return icon ? icon.position : null;
  }
}
