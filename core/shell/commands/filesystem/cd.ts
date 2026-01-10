import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';
import type { ShellService } from '../../shell.service';

function normalizePath(base: string, target: string): string {
  if (!target) return base;
  let path = target.startsWith('/') ? target : `${base.replace(/\/$/, '')}/${target}`;
  const parts = path.split('/');
  const out: string[] = [];
  for (const p of parts) {
    if (p === '' || p === '.') continue;
    if (p === '..') {
      if (out.length > 0) out.pop();
      continue;
    }
    out.push(p);
  }
  return '/' + out.join('/');
}

export function createCdCommand(shell: ShellService, vfs: VFSDriver): ShellCommand {
  return {
    name: 'cd',
    description: 'Change current directory',
    help: {
      usage: 'cd [directory]',
      examples: ['cd /', 'cd ..', 'cd /path/to/dir'],
    },

    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const target = args[0] || '';
      const cwd = options?.cwd || '/';
      const dest = normalizePath(cwd, target || '/');

      try {
        const stat = await vfs.stat(dest);
        if (!stat || stat.type !== 'dir') {
          return { stdout: '', stderr: `cd: not a directory: ${dest}`, exitCode: 1 };
        }

        shell.setCwd(dest);
        return { stdout: '', stderr: '', exitCode: 0 };
      } catch (err) {
        return {
          stdout: '',
          stderr: `cd: ${err instanceof Error ? err.message : String(err)}`,
          exitCode: 1,
        };
      }
    },
  };
}
