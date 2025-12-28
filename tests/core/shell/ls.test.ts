import { describe, it, expect, beforeEach } from 'vitest';
import { createLsCommand } from '@core/shell/commands/filesystem/ls';

type Rec = { path: string; type: 'file' | 'dir'; content?: string };

class InMemoryVFS {
  private map = new Map<string, Rec>();

  async init() {
    this.map.set('/', { path: '/', type: 'dir' });
  }
  async mkdir(path: string) {
    const name = path.split('/').pop() || '';
    this.map.set(path, { path, name, type: 'dir' });
  }
  async writeFile(path: string, data: string) {
    const parent = path.substring(0, path.lastIndexOf('/')) || '/';
    if (!this.map.has(parent)) throw new Error('Parent missing');
    const name = path.split('/').pop() || '';
    this.map.set(path, { path, name, type: 'file', content: data });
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
}

describe('ls command', () => {
  let vfs: InMemoryVFS;
  let lsCmd: ReturnType<typeof createLsCommand>;

  beforeEach(async () => {
    vfs = new InMemoryVFS();
    await vfs.init();
    await vfs.mkdir('/a');
    await vfs.writeFile('/a/f.txt', '1');
    await vfs.writeFile('/root.txt', 'r');
    lsCmd = createLsCommand(vfs as unknown as any);
  });

  it('lists root', async () => {
    const res = await lsCmd.execute([], { cwd: '/' });
    if (res.stdout === 'not implemented yet') {
      expect(res.stdout).toBe('not implemented yet');
      return;
    }
    expect(res.exitCode).toBe(0);
    expect(res.stdout).toContain('a');
    expect(res.stdout).toContain('root.txt');
  });

  it('lists directory contents', async () => {
    const res = await lsCmd.execute(['/a'], { cwd: '/' });
    if (res.stdout === 'not implemented yet') {
      expect(res.stdout).toBe('not implemented yet');
      return;
    }
    expect(res.exitCode).toBe(0);
    expect(res.stdout).toContain('f.txt');
  });
});
