import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';

export function createMvCommand(vfs: VFSDriver): ShellCommand {
  return {
    name: 'mv',
    description: 'Move/rename file or directory',
    help: {
      usage: 'mv <source> <destination>',
      examples: ['mv oldname.txt newname.txt', 'mv file.txt /tmp/'],
    },
    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const src = args[0];
      const dst = args[1];
      const cwd = options?.cwd || '/';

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

      if (!src || !dst) {
        return { stdout: '', stderr: 'mv: missing file operand', exitCode: 2 };
      }

      try {
        const sourcePath = normalizePath(cwd, src);
        const destCandidate = normalizePath(cwd, dst);

        const srcName = sourcePath.split('/').pop() || '';
        const destStat = await vfs.stat(destCandidate);

        let finalDest = destCandidate;
        if (destStat && destStat.type === 'dir') {
          finalDest = destCandidate === '/' ? `/${srcName}` : `${destCandidate}/${srcName}`;
        }

        // Prevent moving a directory into its own subtree
        if (finalDest.startsWith(sourcePath + '/')) {
          return {
            stdout: '',
            stderr: 'mv: cannot move a directory into its subdirectory',
            exitCode: 1,
          };
        }

        const sourceParent = sourcePath.substring(0, sourcePath.lastIndexOf('/')) || '/';
        const destParent = finalDest.substring(0, finalDest.lastIndexOf('/')) || '/';
        const destName = finalDest.split('/').pop() || '';

        if (sourceParent === destParent) {
          // simple rename within same directory
          await vfs.rename(sourcePath, destName);
        } else {
          // cross-directory move: copy then remove source
          // if destination exists, remove it to emulate overwrite
          const existing = await vfs.stat(finalDest);
          if (existing) {
            await vfs.rm(finalDest);
          }
          await vfs.copy(sourcePath, finalDest);
          await vfs.rm(sourcePath);
        }

        return { stdout: '', stderr: '', exitCode: 0 };
      } catch (err) {
        return {
          stdout: '',
          stderr: `mv: ${err instanceof Error ? err.message : String(err)}`,
          exitCode: 1,
        };
      }
    },
  };
}

export default createMvCommand;
