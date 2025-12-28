import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createHelpCommand(): ShellCommand {
  return {
    name: 'help',
    description: 'Show help for commands',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createHelpCommand;
