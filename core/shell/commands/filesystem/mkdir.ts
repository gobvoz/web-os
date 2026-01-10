import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';

export function createMkdirCommand(vfs: VFSDriver): ShellCommand {
  return {
    name: 'mkdir',
    description: 'Create a directory',

    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      if (args.length === 0) {
        return {
          stdout: '',
          stderr: 'mkdir: missing operand',
          exitCode: 1,
        };
      }

      try {
        const path = args[0];

        // Resolve path
        const targetPath = path.startsWith('/') ? path : `${options?.cwd}/${path}`;

        // Create directory
        await vfs.mkdir(targetPath);

        return {
          stdout: '',
          stderr: '',
          exitCode: 0,
        };
      } catch (error) {
        return {
          stdout: '',
          stderr: `mkdir: ${error instanceof Error ? error.message : String(error)}`,
          exitCode: 1,
        };
      }
    },
  };
}
