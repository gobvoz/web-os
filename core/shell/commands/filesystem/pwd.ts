import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createPwdCommand(): ShellCommand {
  return {
    name: 'pwd',
    description: 'Print working directory',

    async execute(_args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      return {
        stdout: options?.cwd || '/',
        stderr: '',
        exitCode: 0,
      };
    },
  };
}
