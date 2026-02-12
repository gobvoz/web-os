import { AppManifest } from './app-manifest.type';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';

export class AppLoader {
  constructor(private vfs: VFSDriver) {}

  // ---------------------------------------------
  // ICON LOADING
  // ---------------------------------------------
  /**
   * Resolves icon path for an application.
   * New VFS-only structure: /apps/{id}/icon.svg
   * Falls back to /icons/default.svg if not specified.
   */
  resolveIconPath(iconPath: string | undefined, appId: string): string {
    if (!iconPath) {
      return '/icons/default.svg';
    }

    // Absolute path - use as is
    if (iconPath.startsWith('/')) {
      return iconPath;
    }

    // Relative path - resolve to app folder in VFS
    // New structure: /apps/{id}/icon.svg
    if (iconPath.startsWith('./')) {
      const fileName = iconPath.slice(2); // Remove './'
      return `/apps/${appId}/${fileName}`;
    }

    // Legacy: assume it's a filename in app folder
    return `/apps/${appId}/${iconPath}`;
  }

  // ---------------------------------------------
  // MANIFEST LOADING
  // ---------------------------------------------
  /**
   * Load app manifest from VFS.
   * New VFS-only structure: /apps/{id}/manifest.json
   */
  async loadManifest(id: string): Promise<AppManifest> {
    // New VFS-only path: /apps/{id}/manifest.json
    const vfsPath = `/apps/${id}/manifest.json`;

    // 1. Try to load from VFS (primary method)
    const file = await this.vfs.readFile(vfsPath);

    if (file) {
      try {
        return JSON.parse(typeof file === 'string' ? file : new TextDecoder().decode(file));
      } catch (err) {
        throw new Error(`Invalid manifest in VFS at ${vfsPath}: ${err}`);
      }
    }

    // 2. Fallback: try public/vfs-apps/ URL for development
    try {
      const response = await fetch(`/vfs-apps/${id}/manifest.json`);
      if (response.ok) {
        return await response.json();
      }
    } catch {
      // ignore
    }

    throw new Error(`Manifest not found for app "${id}" at ${vfsPath}`);
  }

  // ---------------------------------------------
  // ENTRYPOINT LOADING
  // ---------------------------------------------
  /**
   * Load app entrypoint from VFS.
   * Apps must be pure JS with export default function.
   */
  async load(def: { id: string; system?: boolean }): Promise<(api: any) => void> {
    const manifest = await this.loadManifest(def.id);
    const entryPath = `/apps/${manifest.id}/${manifest.entry}`;

    // 1. Try to load from VFS (primary method)
    const code = await this.vfs.readFile(entryPath);

    if (code) {
      return this.loadFromString(code, manifest.id);
    }

    // 2. Fallback: try loading from public/vfs-apps/ URL for development
    console.log(`[AppLoader] VFS miss, trying fetch for ${def.id}`);
    try {
      const response = await fetch(`/vfs-apps/${manifest.id}/${manifest.entry}`);
      if (response.ok) {
        const jsCode = await response.text();
        return this.loadFromString(jsCode, manifest.id);
      }
    } catch (err) {
      // ignore fetch errors
    }

    throw new Error(`Entrypoint not found for app "${manifest.id}" at ${entryPath}`);
  }

  /**
   * Load app entrypoint from an arbitrary VFS path (dev mode / user apps).
   * Instead of looking in /apps/<id>/, loads from the given basePath.
   */
  async loadFromPath(basePath: string, manifest: AppManifest): Promise<(api: any) => void> {
    const entryPath = `${basePath}/${manifest.entry}`;

    const code = await this.vfs.readFile(entryPath);
    if (!code) {
      throw new Error(`Entrypoint not found at ${entryPath}`);
    }

    return this.loadFromString(code, manifest.id);
  }

  /**
   * Load app styles from an arbitrary VFS path.
   * Returns cleanup function to remove styles.
   */
  async loadStylesFromPath(
    basePath: string,
    appId: string,
    styles: string[] = [],
  ): Promise<() => void> {
    const styleElements: HTMLStyleElement[] = [];

    for (const stylePath of styles) {
      const fullPath = `${basePath}/${stylePath}`;
      const css = await this.vfs.readFile(fullPath);

      if (css) {
        const cssText = typeof css === 'string' ? css : new TextDecoder().decode(css);
        const style = document.createElement('style');
        style.textContent = cssText;
        style.dataset.app = appId;
        document.head.appendChild(style);
        styleElements.push(style);
      }
    }

    return () => {
      styleElements.forEach(el => el.remove());
    };
  }

  // ---------------------------------------------
  // STYLES LOADING
  // ---------------------------------------------
  /**
   * Load app styles from VFS and inject into document.
   * Returns cleanup function to remove styles.
   */
  async loadStyles(appId: string, styles: string[] = []): Promise<() => void> {
    const styleElements: HTMLStyleElement[] = [];

    for (const stylePath of styles) {
      const fullPath = `/apps/${appId}/${stylePath}`;

      // Try VFS first
      let css = await this.vfs.readFile(fullPath);

      if (!css) {
        // Fallback to public URL
        try {
          const url = `/vfs-apps/${appId}/${stylePath}`;
          const response = await fetch(url);
          if (response.ok) {
            css = await response.text();
          } else {
            // ignore fetch failures
          }
        } catch (err) {
          // ignore fetch errors
          continue;
        }
      }

      if (css) {
        const cssText = typeof css === 'string' ? css : new TextDecoder().decode(css);
        const style = document.createElement('style');
        style.textContent = cssText;
        style.dataset.app = appId;
        document.head.appendChild(style);
        styleElements.push(style);
      }
    }

    // Return cleanup function
    return () => {
      styleElements.forEach(el => el.remove());
    };
  }

  // ---------------------------------------------
  // EXECUTION FROM STRING (VFS)
  // ---------------------------------------------
  private async loadFromString(code: string | Uint8Array, id: string): Promise<(api: any) => void> {
    const jsCode = typeof code === 'string' ? code : new TextDecoder().decode(code);

    const blob = new Blob([jsCode], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);

    let module: any;
    try {
      module = await import(/* @vite-ignore */ url);
    } finally {
      // Clean up the object URL
      URL.revokeObjectURL(url);
    }

    if (typeof module.default !== 'function') {
      throw new Error(`VFS entrypoint of "${id}" must export default function`);
    }

    return module.default;
  }
}
