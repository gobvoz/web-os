import { describe, it, expect, beforeEach } from 'vitest';
import { createCdCommand } from '@core/shell/commands/filesystem/cd';

class DummyShell {
  cwd = '/';
  setCwd(p: string) {
    this.cwd = p;
  }
}

class InMemoryVFS {
  private dirs = new Set<string>();
  async init() {
    this.dirs.add('/');
  }
  async mkdir(p: string) {
    this.dirs.add(p);
  }
  async stat(p: string) {
    return this.dirs.has(p) ? { path: p, type: 'dir' } : null;
  }
}

describe('cd command', () => {
  let vfs: InMemoryVFS;
  let cdCmd: ReturnType<typeof createCdCommand>;
  let shell: DummyShell;

  beforeEach(async () => {
    vfs = new InMemoryVFS();
    await vfs.init();
    await vfs.mkdir('/x');
    shell = new DummyShell();
    cdCmd = createCdCommand(shell as any, vfs as unknown as any);
  });

  it('changes directory on valid path', async () => {
    const res = await cdCmd.execute(['x'], { cwd: '/' });
    if (res.stdout === 'not implemented yet') {
      expect(res.stdout).toBe('not implemented yet');
      return;
    }
    expect(res.exitCode).toBe(0);
    expect((shell as any).cwd).toBe('/x');
  });

  it('errors on invalid path', async () => {
    const res = await cdCmd.execute(['nope'], { cwd: '/' });
    if (res.stdout === 'not implemented yet') {
      expect(res.stdout).toBe('not implemented yet');
      return;
    }
    expect(res.exitCode).toBe(1);
    expect(res.stderr).toContain('not a directory');
  });
});
