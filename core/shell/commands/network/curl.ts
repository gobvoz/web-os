import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createCurlCommand(): ShellCommand {
  return {
    name: 'curl',
    description: 'Transfer data from or to a server',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createCurlCommand;
