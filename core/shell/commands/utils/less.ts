import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createLessCommand(): ShellCommand {
  return {
    name: 'less',
    description: 'Pager (returns stdin)',
    async execute(_args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const stdin = options?.stdin ?? '';
      // emulate basic pager by returning input without trailing newline
      const out = stdin.replace(/\r?\n$/, '');
      return { stdout: out, stderr: '', exitCode: 0 };
    },
  };
}

export default createLessCommand;
