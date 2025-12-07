export class IndexedDBVFS {
  private db!: IDBDatabase;

  private constructor() {}

  static async create(): Promise<IndexedDBVFS> {
    const vfs = new IndexedDBVFS();
    await vfs.open();
    return vfs;
  }

  private open(): Promise<void> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('vfs', 1);

      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('files')) {
          db.createObjectStore('files');
        }
      };

      req.onsuccess = () => {
        this.db = req.result;
        resolve();
      };

      req.onerror = () => reject(req.error);
    });
  }

  // ---------------------------
  // FS METHODS
  // ---------------------------

  async writeFile(path: string, content: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('files', 'readwrite');
      tx.objectStore('files').put({ content, path });

      tx.oncomplete = () => resolve();
      tx.onerror = e => reject(e);
    });
  }

  async readFile(path: string): Promise<string | null> {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('files', 'readonly');
      const req = tx.objectStore('files').get(path);

      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = e => reject(e);
    });
  }

  async mkdir(path: string): Promise<void> {
    if (!path.endsWith('/')) path = path + '/';
    await this.writeFile(path, '');
  }

  async initDefaultStructure(): Promise<void> {
    await this.mkdir('/system');
    await this.mkdir('/system/apps');
    await this.mkdir('/user');
    await this.mkdir('/user/apps');
    await this.mkdir('/user/system-overrides');
  }
}
