import { describe, it, expect } from 'vitest';
import { ShellService } from '@core/shell/shell.service';
import { createCatCommand } from '@core/shell/commands/filesystem/cat';

class InMemoryVFS {
  private map = new Map<string, string>();
  async init() {
    this.map.set('/', '');
  }
  async readFile(path: string) {
    return this.map.get(path) ?? null;
  }
  async writeFile(path: string, data: string) {
    this.map.set(path, data);
  }
}

describe('shell input redirection', () => {
  it('reads from file with <', async () => {
    const vfs = new InMemoryVFS() as any;
    await vfs.writeFile('/in.txt', 'line1\nline2\n');
    const shell = new ShellService(vfs);
    shell.registerCommand(createCatCommand(vfs as any));

    const res = await shell.execute(`cat < /in.txt`, { cwd: '/' } as any);
    expect(res.exitCode).toBe(0);
    expect(res.stdout).toBe('line1\nline2');
  });
});
