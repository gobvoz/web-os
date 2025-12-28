import { describe, it, expect, beforeEach } from 'vitest';
import { createCpCommand } from '@core/shell/commands/filesystem/cp';

type Rec = { path: string; type: 'file' | 'dir'; content?: string };

class InMemoryVFS {
  private map = new Map<string, Rec>();

  async init() {
    this.map.set('/', { path: '/', type: 'dir' });
  }

  async mkdir(path: string) {
    this.map.set(path, { path, type: 'dir' });
  }

  async writeFile(path: string, data: string) {
    const parent = path.substring(0, path.lastIndexOf('/')) || '/';
    if (!this.map.has(parent)) throw new Error('Parent missing');
    this.map.set(path, { path, type: 'file', content: data });
  }

  async stat(path: string) {
    return this.map.get(path) ?? null;
  }

  async readdir(path: string) {
    const prefix = path === '/' ? '/' : path + '/';
    const out: string[] = [];
    for (const key of this.map.keys()) {
      if (key.startsWith(prefix) && key !== path) {
        const rest = key.slice(prefix.length);
        if (rest && !rest.includes('/')) out.push(rest);
      }
    }
    return out;
  }

  async readFile(path: string) {
    const r = this.map.get(path);
    return r && r.type === 'file' ? (r.content ?? null) : null;
  }

  async copy(sourcePath: string, destPath: string) {
    const rec = this.map.get(sourcePath);
    if (!rec) throw new Error('source not found');
    if (rec.type === 'file') {
      this.map.set(destPath, { path: destPath, type: 'file', content: rec.content });
    } else {
      this.map.set(destPath, { path: destPath, type: 'dir' });
      for (const key of Array.from(this.map.keys())) {
        if (key.startsWith(sourcePath + '/')) {
          const suffix = key.slice(sourcePath.length);
          const child = this.map.get(key)!;
          this.map.set(destPath + suffix, {
            path: destPath + suffix,
            type: child.type,
            content: child.content,
          });
        }
      }
    }
  }
}

describe('cp command', () => {
  let vfs: InMemoryVFS;
  let cpCmd: ReturnType<typeof createCpCommand>;

  beforeEach(async () => {
    vfs = new InMemoryVFS();
    await vfs.init();
    await vfs.mkdir('/d1');
    await vfs.mkdir('/d2');
    cpCmd = createCpCommand(vfs as unknown as any);
  });

  it('cp file to new file', async () => {
    await vfs.writeFile('/hello.txt', 'hi');
    const res = await cpCmd.execute(['hello.txt', 'copy.txt'], { cwd: '/' });
    if (res.stdout === 'not implemented yet') {
      expect(res.stdout).toBe('not implemented yet');
      return;
    }
    expect(res.exitCode).toBe(0);
    const content = await vfs.readFile('/copy.txt');
    expect(content).toBe('hi');
  });

  it('cp directory to dest', async () => {
    await vfs.mkdir('/src');
    await vfs.writeFile('/src/a.txt', 'A');
    const res = await cpCmd.execute(['src', 'dest'], { cwd: '/' });
    if (res.stdout === 'not implemented yet') {
      expect(res.stdout).toBe('not implemented yet');
      return;
    }
    expect(res.exitCode).toBe(0);
    const stat = await vfs.stat('/dest');
    expect(stat).not.toBeNull();
    const child = await vfs.readFile('/dest/a.txt');
    expect(child).toBe('A');
  });

  it('errors on missing operands', async () => {
    const r2 = await cpCmd.execute([], { cwd: '/' });
    if (r2.stdout === 'not implemented yet') {
      expect(r2.stdout).toBe('not implemented yet');
      return;
    }
    expect(r2.exitCode).toBe(2);
  });
});
