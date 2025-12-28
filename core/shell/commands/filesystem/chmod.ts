import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createChmodCommand(): ShellCommand {
  return {
    name: 'chmod',
    description: 'Change file mode bits',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createChmodCommand;
