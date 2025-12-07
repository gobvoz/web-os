export interface VFSFile {
  path: string;
  content: string;
  isDir: boolean;
}

export class IndexedDBVFS {
  private db!: IDBDatabase;
  private dbName: string;

  constructor(dbName: string = 'vfs') {
    this.dbName = dbName;
  }

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, 1);

      request.onupgradeneeded = event => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('files')) {
          db.createObjectStore('files', { keyPath: 'path' });
        }
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onerror = e => {
        console.error('IndexedDB open error', e);
        reject(e);
      };
    });
  }

  async writeFile(file: VFSFile): Promise<void> {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('files', 'readwrite');
      const store = tx.objectStore('files');

      const req = store.put(file);
      req.onsuccess = () => resolve();
      req.onerror = e => {
        console.error('writeFile error', e);
        reject(e);
      };
    });
  }

  async readFile(path: string): Promise<VFSFile | undefined> {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('files', 'readonly');
      const store = tx.objectStore('files');

      const req = store.get(path);
      req.onsuccess = () => resolve(req.result);
      req.onerror = e => {
        console.error('readFile error', e);
        reject(e);
      };
    });
  }

  async mkdir(path: string): Promise<void> {
    await this.writeFile({ path, content: '', isDir: true });
  }

  async initDefaultStructure(): Promise<void> {
    await this.mkdir('/system');
    await this.mkdir('/system/apps');
    await this.mkdir('/system/config');
    await this.mkdir('/users');
    await this.mkdir('/users/root');
    await this.mkdir('/users/root/apps');
    await this.mkdir('/users/root/docs');
  }

  async listDir(path: string): Promise<VFSFile[]> {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('files', 'readonly');
      const store = tx.objectStore('files');

      const files: VFSFile[] = [];
      const req = store.openCursor();
      req.onsuccess = event => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          if (cursor.value.path.startsWith(path)) {
            files.push(cursor.value);
          }
          cursor.continue();
        } else {
          resolve(files);
        }
      };
      req.onerror = e => {
        console.error('listDir error', e);
        reject(e);
      };
    });
  }
}
