import { describe, it, expect, beforeEach } from 'vitest';
import { createTreeCommand } from '@core/shell/commands/filesystem/tree';

class InMemoryVFS {
  private map = new Map<string, { path: string; type: 'file' | 'dir'; name?: string }>();
  async init() {
    this.map.set('/', { path: '/', type: 'dir' });
  }
  async mkdir(path: string) {
    const name = path.split('/').pop() || '';
    this.map.set(path, { path, type: 'dir', name });
  }
  async writeFile(path: string) {
    const name = path.split('/').pop() || '';
    this.map.set(path, { path, type: 'file', name });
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
  async stat(path: string) {
    return this.map.get(path) ?? null;
  }
}

describe('tree command', () => {
  let vfs: InMemoryVFS;
  let cmd: ReturnType<typeof createTreeCommand>;

  beforeEach(async () => {
    vfs = new InMemoryVFS();
    await vfs.init();
    await vfs.mkdir('/a');
    await vfs.writeFile('/a/f.txt');
    await vfs.writeFile('/root.txt');
    cmd = createTreeCommand(vfs as any);
  });

  it('prints a simple tree', async () => {
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.exitCode).toBe(0);
    expect(res.stdout).toContain('a');
    expect(res.stdout).toContain('f.txt');
    expect(res.stdout).toContain('root.txt');
  });
});
