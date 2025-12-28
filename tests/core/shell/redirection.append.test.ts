import { describe, it, expect } from 'vitest';
import { ShellService } from '@core/shell/shell.service';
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

describe('shell redirection append', () => {
  it('appends to file with >>', async () => {
    const vfs = new InMemoryVFS() as any;
    const shell = new ShellService(vfs);
    shell.registerCommand(createEchoCommand());

    // first write
    await shell.execute(`echo hello > /a.txt`, { stdin: '', cwd: '/' } as any);
    // append
    await shell.execute(`echo world >> /a.txt`, { stdin: '', cwd: '/' } as any);

    const content = await vfs.readFile('/a.txt');
    expect(content).toBe('hello\nworld\n');
  });
});
