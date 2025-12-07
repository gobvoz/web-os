import { AppManifest } from './app-manifest';
import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';

export class AppLoader {
  constructor(private vfs: IndexedDBVFS) {}

  async loadManifest(id: string): Promise<AppManifest> {
    const manifestPath = `/apps/${id}/manifest.json`;

    const manifestFile = await this.vfs.readFile(manifestPath);

    if (manifestFile) {
      return JSON.parse(manifestFile);
    }

    // fallback — real file
    const mod = await import(`/apps/${id}/manifest.json`);
    return mod.default ?? mod;
  }

  async load(def: { id: string }): Promise<(api: any) => void> {
    const manifest = await this.loadManifest(def.id);

    // application entry point
    const entryPath = `/apps/${manifest.id}/${manifest.entry}`;

    // сначала пробуем VFS
    const code = await this.vfs.readFile(entryPath);

    if (code) {
      return this.loadFromString(code, manifest.id);
    }

    // fallback — реальный файл
    const module = await import(/* @vite-ignore */ `/apps/${manifest.id}/${manifest.entry}`);
    return module.default;
  }

  private async loadFromString(code: string, id: string) {
    const blob = new Blob([code], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const module = await import(/* @vite-ignore */ url);

    if (!module.default) {
      throw new Error(`VFS module for ${id} does not have default export`);
    }

    return module.default;
  }
}
