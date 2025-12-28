import { describe, it, expect } from 'vitest';
import { ShellService } from '@core/shell/shell.service';
import { createSortCommand } from '@core/shell/commands/text/sort';
import { createUniqCommand } from '@core/shell/commands/text/uniq';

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

describe('shell piping', () => {
  it('pipes stdout of sort to uniq', async () => {
    const vfs = new InMemoryVFS() as any;
    const shell = new ShellService(vfs);
    shell.registerCommand(createSortCommand());
    shell.registerCommand(createUniqCommand());

    const input = 'b\na\na\nc\n';
    const res = await shell.execute(`sort | uniq`, { stdin: input, cwd: '/' } as any);
    expect(res.exitCode).toBe(0);
    expect(res.stdout).toBe('a\nb\nc');
  });
});
