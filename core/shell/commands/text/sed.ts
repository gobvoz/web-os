import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createSedCommand(): ShellCommand {
  return {
    name: 'sed',
    description: 'Stream editor',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createSedCommand;
