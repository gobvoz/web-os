import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';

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

export function createCpCommand(vfs: VFSDriver): ShellCommand {
  return {
    name: 'cp',
    description: 'Copy file or directory',
    help: {
      usage: 'cp <source> <destination>',
      examples: ['cp file.txt /backup/file.txt'],
    },
    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const src = args[0];
      const dst = args[1];
      const cwd = options?.cwd || '/';

      if (!src || !dst) {
        return { stdout: '', stderr: 'cp: missing file operand', exitCode: 2 };
      }

      try {
        const sourcePath = normalizePath(cwd, src);

        // Resolve destination: if it's an existing directory, copy into it
        const destCandidate = normalizePath(cwd, dst);
        const destStat = await vfs.stat(destCandidate);

        const srcName = sourcePath.split('/').pop() || '';
        let finalDest = destCandidate;

        if (destStat && destStat.type === 'dir') {
          finalDest = destCandidate === '/' ? `/${srcName}` : `${destCandidate}/${srcName}`;
        }

        // Prevent copying directory into its own subtree
        if (sourcePath === finalDest || finalDest.startsWith(sourcePath + '/')) {
          return { stdout: '', stderr: 'cp: cannot copy a directory into itself', exitCode: 1 };
        }

        await vfs.copy(sourcePath, finalDest);

        return { stdout: '', stderr: '', exitCode: 0 };
      } catch (err) {
        return {
          stdout: '',
          stderr: `cp: ${err instanceof Error ? err.message : String(err)}`,
          exitCode: 1,
        };
      }
    },
  };
}

export default createCpCommand;
