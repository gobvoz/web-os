import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';

export function createRmCommand(vfs: VFSDriver): ShellCommand {
  return {
    name: 'rm',
    description: 'Remove files or directories',

    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      if (args.length === 0) {
        return {
          stdout: '',
          stderr: 'rm: missing operand',
          exitCode: 1,
        };
      }

      try {
        const path = args[0];

        // Resolve path
        const targetPath = path.startsWith('/') ? path : `${options?.cwd}/${path}`;

        // Remove file/directory
        await vfs.rm(targetPath);

        return {
          stdout: '',
          stderr: '',
          exitCode: 0,
        };
      } catch (error) {
        return {
          stdout: '',
          stderr: `rm: ${error instanceof Error ? error.message : String(error)}`,
          exitCode: 1,
        };
      }
    },
  };
}
