import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';

export function createStatCommand(vfs: VFSDriver): ShellCommand {
  return {
    name: 'stat',
    description: 'Show file status',
    async execute(args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createStatCommand;
