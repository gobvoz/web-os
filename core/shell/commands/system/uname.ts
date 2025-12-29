import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createUnameCommand(): ShellCommand {
  return {
    name: 'uname',
    description: 'Print system information',
    help: { usage: 'uname [-a]', examples: ['uname -a'] },
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'web-os', stderr: '', exitCode: 0 };
    },
  };
}

export default createUnameCommand;
