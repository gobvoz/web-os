import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createEnvCommand(): ShellCommand {
  return {
    name: 'env',
    description: 'Print environment variables',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createEnvCommand;
