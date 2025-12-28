import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createUniqCommand(): ShellCommand {
  return {
    name: 'uniq',
    description: 'Filter unique adjacent lines',
    async execute(_args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const raw = options?.stdin ?? '';
      const input = raw.replace(/\r?\n$/, '');
      if (!input) return { stdout: '', stderr: '', exitCode: 0 };
      const lines = input.split(/\r?\n/);
      const out: string[] = [];
      for (const line of lines) {
        if (out.length === 0 || out[out.length - 1] !== line) out.push(line);
      }
      return { stdout: out.join('\n'), stderr: '', exitCode: 0 };
    },
  };
}

export default createUniqCommand;
