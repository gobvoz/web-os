import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';

export function createTreeCommand(vfs: VFSDriver): ShellCommand {
  return {
    name: 'tree',
    description: 'Show directory tree',
    help: {
      usage: 'tree [path]',
      examples: ['tree', 'tree /usr/local'],
    },
    async execute(_args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const cwd = options?.cwd ?? '/';

      async function walk(path: string, prefix = ''): Promise<string[]> {
        const out: string[] = [];
        const items = await vfs.readdir(path);
        for (let i = 0; i < items.length; i++) {
          const name = items[i];
          const itemPath = path === '/' ? `/${name}` : `${path}/${name}`;
          const stat = await vfs.stat(itemPath);
          const isDir = stat && stat.type === 'dir';
          const marker = i === items.length - 1 ? '└─ ' : '├─ ';
          out.push(`${prefix}${marker}${name}`);
          if (isDir) {
            const childPrefix = prefix + (i === items.length - 1 ? '   ' : '│  ');
            const children = await walk(itemPath, childPrefix);
            out.push(...children);
          }
        }
        return out;
      }

      try {
        const lines = await walk(cwd, '');
        return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
      } catch (err) {
        return {
          stdout: '',
          stderr: `tree: ${err instanceof Error ? err.message : String(err)}`,
          exitCode: 1,
        };
      }
    },
  };
}

export default createTreeCommand;
