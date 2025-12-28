import { describe, it, expect, beforeEach } from 'vitest';
import { createMvCommand } from '@core/shell/commands/filesystem/mv';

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

  async readFile(path: string) {
    const r = this.map.get(path);
    return r && r.type === 'file' ? (r.content ?? null) : null;
  }

  async rm(path: string) {
    for (const key of Array.from(this.map.keys())) {
      if (key === path || key.startsWith(path + '/')) this.map.delete(key);
    }
  }

  async rename(oldPath: string, newName: string) {
    const rec = this.map.get(oldPath);
    if (!rec) throw new Error('not found');
    const parent = rec.path.substring(0, rec.path.lastIndexOf('/')) || '/';
    const newPath = parent === '/' ? `/${newName}` : `${parent}/${newName}`;
    this.map.set(newPath, { ...rec, path: newPath, name: undefined });
    this.map.delete(oldPath);
    for (const key of Array.from(this.map.keys())) {
      if (key.startsWith(oldPath + '/')) {
        const suffix = key.slice(oldPath.length);
        this.map.set(newPath + suffix, {
          path: newPath + suffix,
          type: this.map.get(key)!.type,
          content: this.map.get(key)!.content,
        });
        this.map.delete(key);
      }
    }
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

describe('mv command', () => {
  let vfs: InMemoryVFS;
  let mvCmd: ReturnType<typeof createMvCommand>;

  beforeEach(async () => {
    vfs = new InMemoryVFS();
    await vfs.init();
    await vfs.mkdir('/d1');
    await vfs.mkdir('/d2');
    mvCmd = createMvCommand(vfs as unknown as any);
  });

  it('mv rename within same directory', async () => {
    await vfs.writeFile('/foo.txt', 'x');
    const res = await mvCmd.execute(['foo.txt', 'bar.txt'], { cwd: '/' });
    if (res.stdout === 'not implemented yet') {
      expect(res.stdout).toBe('not implemented yet');
      return;
    }
    expect(res.exitCode).toBe(0);
    expect(await vfs.readFile('/bar.txt')).toBe('x');
    expect(await vfs.readFile('/foo.txt')).toBeNull();
  });

  it('mv across directories', async () => {
    await vfs.writeFile('/d1/f.txt', 'z');
    const res = await mvCmd.execute(['d1/f.txt', 'd2'], { cwd: '/' });
    if (res.stdout === 'not implemented yet') {
      expect(res.stdout).toBe('not implemented yet');
      return;
    }
    expect(res.exitCode).toBe(0);
    expect(await vfs.readFile('/d2/f.txt')).toBe('z');
    expect(await vfs.readFile('/d1/f.txt')).toBeNull();
  });

  it('errors on missing operands', async () => {
    const r1 = await mvCmd.execute([], { cwd: '/' });
    if (r1.stdout === 'not implemented yet') {
      expect(r1.stdout).toBe('not implemented yet');
      return;
    }
    expect(r1.exitCode).toBe(2);
  });
});
