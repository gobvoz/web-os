export interface VFSRecord {
  path: string;
  name?: string;
  parent?: string;
  type: 'file' | 'dir';
  content?: Uint8Array | string | null;
  createdAt: number;
  modifiedAt: number;
}

export class IndexedDBVFS {
  private db!: IDBDatabase;

  constructor(private dbName: string) {}

  // ---------------------------------------------
  // INIT
  // ---------------------------------------------
  async init(): Promise<void> {
    this.db = await new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, 1);

      req.onerror = () => reject(req.error);

      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('files')) {
          db.createObjectStore('files', { keyPath: 'path' });
        }
      };

      req.onsuccess = () => resolve(req.result);
    });
  }

  async initDefaultStructure() {
    // Ensure root directory exists
    const root = await this.get('/');
    if (!root) {
      await this.put({
        path: '/',
        name: '',
        parent: '',
        type: 'dir',
        content: null,
        createdAt: Date.now(),
        modifiedAt: Date.now(),
      });
    }

    await this.mkdir('/home');
    await this.mkdir('/home/root');
    await this.mkdir('/home/root/.config');
    await this.mkdir('/system');
    await this.mkdir('/system/fonts');
    await this.mkdir('/system/drivers');
    await this.mkdir('/system/config');
    await this.mkdir('/system/lib');
    await this.mkdir('/system/bin');
    await this.mkdir('/system/apps');
    await this.mkdir('/users');
    await this.mkdir('/users/default');
    await this.mkdir('/users/default/downloads');
    await this.mkdir('/users/default/desktop');
    await this.mkdir('/users/default/music');
    await this.mkdir('/users/default/pictures');
    await this.mkdir('/users/default/documents');
    await this.mkdir('/users/shared');
    await this.mkdir('/users/shared/fonts');
    await this.mkdir('/users/shared/videos');
    await this.mkdir('/users/shared/documents');
    await this.mkdir('/users/shared/pictures');
    await this.mkdir('/users/shared/music');
    await this.mkdir('/users/shared/desktop');
    await this.mkdir('/users/shared/downloads');
    await this.mkdir('/users/public');
    await this.mkdir('/users/public/desktop');
    await this.mkdir('/users/public/videos');
    await this.mkdir('/users/public/pictures');
    await this.mkdir('/users/public/documents');
    await this.mkdir('/users/public/fonts');
    await this.mkdir('/users/public/music');
    await this.mkdir('/users/public/downloads');
    await this.mkdir('/users/admin');
    await this.mkdir('/users/admin/pictures');
    await this.mkdir('/users/admin/music');
    await this.mkdir('/users/admin/documents');
    await this.mkdir('/users/admin/desktop');
    await this.mkdir('/users/admin/downloads');
    await this.mkdir('/users/admin/documents');
    await this.mkdir('/users/admin/desktop');
    await this.mkdir('/users/guest');
  }

  // ---------------------------------------------
  // HELPERS
  // ---------------------------------------------
  private tx(mode: IDBTransactionMode) {
    return this.db.transaction('files', mode).objectStore('files');
  }

  private async get(path: string): Promise<VFSRecord | undefined> {
    return new Promise(resolve => {
      const req = this.tx('readonly').get(path);

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(undefined);
    });
  }

  private async put(record: VFSRecord): Promise<void> {
    return new Promise((resolve, reject) => {
      const req = this.tx('readwrite').put(record);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  private async delete(path: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const req = this.tx('readwrite').delete(path);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // ---------------------------------------------
  // DIRECTORY OPERATIONS
  // ---------------------------------------------

  async mkdir(path: string): Promise<void> {
    if (!path.startsWith('/')) {
      throw new Error("Path must start with '/'");
    }

    // Normalize path (remove duplicate slashes)
    const normalizedPath = path.replace(/\/+/g, '/');

    const existing = await this.get(normalizedPath);
    if (existing) return;

    const now = Date.now();
    const name = normalizedPath.split('/').pop() || '';
    const parent = normalizedPath.split('/').slice(0, -1).join('/') || '/';

    await this.put({
      path: normalizedPath,
      name,
      parent,
      type: 'dir',
      content: null,
      createdAt: now,
      modifiedAt: now,
    });
  }

  async readdir(path: string): Promise<string[]> {
    return new Promise((resolve, reject) => {
      const results: string[] = [];
      const prefix = path.endsWith('/') ? path : path + '/';

      const store = this.tx('readonly');
      const req = store.openCursor();

      req.onerror = () => reject(req.error);
      req.onsuccess = evt => {
        const cursor = req.result;
        if (!cursor) {
          resolve(results);
          return;
        }

        const record = cursor.value as VFSRecord;

        if (record.path.startsWith(prefix)) {
          const rest = record.path.slice(prefix.length);
          // Skip empty strings (e.g., when listing root and finding root itself)
          if (rest && !rest.includes('/')) {
            results.push(rest);
          }
        }

        cursor.continue();
      };
    });
  }

  // ---------------------------------------------
  // FILE OPERATIONS
  // ---------------------------------------------
  async writeFile(path: string, data: string | Uint8Array): Promise<void> {
    const parent = path.split('/').slice(0, -1).join('/') || '/';
    const parentExists = await this.get(parent);

    if (!parentExists) {
      throw new Error(`Parent directory does not exist: ${parent}`);
    }

    const now = Date.now();
    const name = path.split('/').pop() || '';

    await this.put({
      path,
      name,
      parent,
      type: 'file',
      content: data,
      createdAt: now,
      modifiedAt: now,
    });
  }

  async readFile(path: string): Promise<string | Uint8Array | null> {
    const file = await this.get(path);
    if (!file || file.type !== 'file') return null;
    return file.content ?? null;
  }

  async rm(path: string): Promise<void> {
    const rec = await this.get(path);
    if (!rec) return;

    if (rec.type === 'file') {
      await this.delete(path);
      return;
    }

    // Directory: remove children first
    const children = await this.readdir(path);
    for (const c of children) {
      await this.rm(path + '/' + c);
    }

    await this.delete(path);
  }

  async stat(path: string): Promise<VFSRecord | null> {
    return (await this.get(path)) ?? null;
  }

  async rename(oldPath: string, newName: string): Promise<void> {
    const rec = await this.get(oldPath);
    if (!rec) throw new Error('Record not found');

    const parent = rec.parent || '/';
    const newPath = parent === '/' ? '/' + newName : parent + '/' + newName;

    // Переименовываем текущий объект
    await this.put({ ...rec, name: newName, path: newPath });
    await this.delete(oldPath);

    // Если папка — рекурсивно переименовываем детей
    if (rec.type === 'dir') {
      const children = await this.readdir(newPath); // <- читаем уже по новому пути
      for (const child of children) {
        await this.rename(oldPath + '/' + child, child); // сохраняем имя ребёнка, путь строим внутри rename
      }
    }
  }

  async copy(sourcePath: string, destPath: string): Promise<void> {
    const source = await this.get(sourcePath);
    if (!source) throw new Error('Source not found');

    const destName = destPath.split('/').pop() || '';
    const destParent = destPath.substring(0, destPath.lastIndexOf('/')) || '/';

    if (source.type === 'file') {
      await this.put({
        path: destPath,
        name: destName,
        parent: destParent,
        type: 'file',
        content: source.content,
        createdAt: Date.now(),
        modifiedAt: Date.now(),
      });
    } else {
      // Directory: create dest and copy children
      await this.mkdir(destPath);
      const children = await this.readdir(sourcePath);
      for (const child of children) {
        await this.copy(
          sourcePath === '/' ? '/' + child : sourcePath + '/' + child,
          destPath === '/' ? '/' + child : destPath + '/' + child,
        );
      }
    }
  }
}
