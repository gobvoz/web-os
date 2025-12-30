import { AppManifest } from './app-manifest.type';
import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';

export type AppFolder = 'system' | 'user';

export class AppLoader {
  constructor(private vfs: IndexedDBVFS) {}

  // ---------------------------------------------
  // ICON LOADING
  // ---------------------------------------------
  /**
   * Resolves icon path for an application
   * - Absolute path (/icons/...) -> use as is (system icon)
   * - Relative path (./icon.svg) -> resolve to /apps/{folder}/{id}/icon.svg
   * - No icon -> use /icons/default.svg
   */
  resolveIconPath(
    iconPath: string | undefined,
    appId: string,
    appFolder: AppFolder = 'user',
  ): string {
    if (!iconPath) {
      return '/icons/default.svg';
    }

    // Absolute path - use as is
    if (iconPath.startsWith('/')) {
      return iconPath;
    }

    // Relative path - resolve to app folder
    if (iconPath.startsWith('./')) {
      const fileName = iconPath.slice(2); // Remove './'
      return `/apps/${appFolder}/${appId}/${fileName}`;
    }

    // Legacy: assume it's a filename in app folder
    return `/apps/${appFolder}/${appId}/${iconPath}`;
  }

  // ---------------------------------------------
  // MANIFEST LOADING
  // ---------------------------------------------
  async loadManifest(id: string, appFolder: AppFolder = 'user'): Promise<AppManifest> {
    const vfsPath = `/apps/${appFolder}/${id}/manifest.json`;

    // 1. Try to load from VFS
    const file = await this.vfs.readFile(vfsPath);

    if (file) {
      try {
        return JSON.parse(typeof file === 'string' ? file : new TextDecoder().decode(file));
      } catch (err) {
        throw new Error(`Invalid manifest in VFS at ${vfsPath}: ${err}`);
      }
    }

    // 2. fallback — system folder (real file)
    try {
      const mod = await import(/* @vite-ignore */ `/apps/${appFolder}/${id}/manifest.json`);
      return mod.default ?? mod;
    } catch (err) {
      throw new Error(`Manifest not found for app "${id}"`);
    }
  }

  // ---------------------------------------------
  // ENTRYPOINT LOADING
  // ---------------------------------------------
  async load(def: { id: string; system?: boolean }): Promise<(api: any) => void> {
    const appType = def.system ? 'system' : 'user';
    const manifest = await this.loadManifest(def.id, appType as AppFolder);

    const entryPath = `/apps/${appType}/${manifest.id}/${manifest.entry}`;

    // 1. Try to load from VFS
    const code = await this.vfs.readFile(entryPath);

    if (code) {
      return this.loadFromString(code, manifest.id);
    }

    // 2. fallback — system file
    const module = await import(
      /* @vite-ignore */ `/apps/${appType}/${manifest.id}/${manifest.entry}`
    );

    if (typeof module.default !== 'function') {
      throw new Error(`Entrypoint of app "${manifest.id}" must export default function`);
    }

    return module.default;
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
