import { describe, it, expect } from 'vitest';
import { ShellService } from '@core/shell/shell.service';
import { createSortCommand } from '@core/shell/commands/text/sort';
import { createEchoCommand } from '@core/shell/commands/utils/echo';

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

describe('shell redirection', () => {
  it('writes stdout to file with >', async () => {
    const vfs = new InMemoryVFS() as any;
    const shell = new ShellService(vfs);
    shell.registerCommand(createEchoCommand());
    shell.registerCommand(createSortCommand());

    // create input file by echoing to stdin and sorting, then redirect
    const res = await shell.execute(`sort > /out.txt`, { stdin: 'b\na\n', cwd: '/' } as any);
    expect(res.exitCode).toBe(0);
    const content = await vfs.readFile('/out.txt');
    expect(content).toBe('a\nb\n');
  });
});
