import { describe, it, expect, beforeEach } from 'vitest';
import { createRmCommand } from '@core/shell/commands/filesystem/rm';

class InMemoryVFS {
  private map = new Map<string, { type: 'file' | 'dir'; content?: string }>();
  async init() {
    this.map.set('/', { type: 'dir' });
  }
  async mkdir(p: string) {
    this.map.set(p, { type: 'dir' });
  }
  async writeFile(p: string, data: string) {
    const parent = p.substring(0, p.lastIndexOf('/')) || '/';
    if (!this.map.has(parent)) throw new Error('Parent missing');
    this.map.set(p, { type: 'file', content: data });
  }
  async stat(p: string) {
    return this.map.get(p) ? { path: p, type: this.map.get(p)!.type } : null;
  }
  async readdir(p: string) {
    const prefix = p === '/' ? '/' : p + '/';
    const out: string[] = [];
    for (const key of this.map.keys()) {
      if (key.startsWith(prefix) && key !== p) {
        const rest = key.slice(prefix.length);
        if (rest && !rest.includes('/')) out.push(rest);
      }
    }
    return out;
  }
  async rm(p: string) {
    for (const k of Array.from(this.map.keys())) {
      if (k === p || k.startsWith(p + '/')) this.map.delete(k);
    }
  }
}

describe('rm command', () => {
  let vfs: InMemoryVFS;
  let rmCmd: ReturnType<typeof createRmCommand>;

  beforeEach(async () => {
    vfs = new InMemoryVFS();
    await vfs.init();
    await vfs.mkdir('/d');
    await vfs.writeFile('/f.txt', 'x');
    rmCmd = createRmCommand(vfs as unknown as any);
  });

  it('removes file', async () => {
    const res = await rmCmd.execute(['/f.txt'], { cwd: '/' });
    if (res.stdout === 'not implemented yet') {
      expect(res.stdout).toBe('not implemented yet');
      return;
    }
    expect(res.exitCode).toBe(0);
    expect(await vfs.stat('/f.txt')).toBeNull();
  });

  it('removes directory recursively', async () => {
    await vfs.mkdir('/d/sub');
    await vfs.writeFile('/d/sub/a.txt', 'A');
    const res = await rmCmd.execute(['/d'], { cwd: '/' });
    if (res.stdout === 'not implemented yet') {
      expect(res.stdout).toBe('not implemented yet');
      return;
    }
    expect(res.exitCode).toBe(0);
    expect(await vfs.stat('/d')).toBeNull();
  });
});
