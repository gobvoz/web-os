import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createWgetCommand(): ShellCommand {
  return {
    name: 'wget',
    description: 'Retrieve files from the web',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createWgetCommand;
