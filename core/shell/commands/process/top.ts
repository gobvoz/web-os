import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createTopCommand(): ShellCommand {
  return {
    name: 'top',
    description: 'Display dynamic real-time view of running processes',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createTopCommand;
