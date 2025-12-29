import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createClearCommand(): ShellCommand {
  return {
    name: 'clear',
    description: 'Clear the terminal screen',
    help: { usage: 'clear', examples: ['clear'] },
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: '', stderr: '', exitCode: 0 };
    },
  };
}

export default createClearCommand;
