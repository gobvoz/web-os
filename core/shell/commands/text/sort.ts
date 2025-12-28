import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createSortCommand(): ShellCommand {
  return {
    name: 'sort',
    description: 'Sort lines',
    async execute(_args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const raw = options?.stdin ?? '';
      const input = raw.replace(/\r?\n$/, '');
      if (!input) return { stdout: '', stderr: '', exitCode: 0 };
      const lines = input.split(/\r?\n/);
      lines.sort((a, b) => a.localeCompare(b));
      return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
    },
  };
}

export default createSortCommand;
