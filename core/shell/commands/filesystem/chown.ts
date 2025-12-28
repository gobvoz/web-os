import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createChownCommand(): ShellCommand {
  return {
    name: 'chown',
    description: 'Change file owner and group',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createChownCommand;
