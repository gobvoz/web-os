import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createHistoryCommand(): ShellCommand {
  return {
    name: 'history',
    description: 'Show command history',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createHistoryCommand;
