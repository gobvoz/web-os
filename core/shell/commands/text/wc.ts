import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createWcCommand(): ShellCommand {
  return {
    name: 'wc',
    description: 'Word/line/byte count',
    async execute(_args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const input = options?.stdin ?? '';
      if (!input) return { stdout: '0 0 0', stderr: '', exitCode: 0 };
      const text = input.replace(/\r?\n$/, '');
      const lines = text.length ? text.split(/\r?\n/).length : 0;
      const words = text.trim().length ? text.trim().split(/\s+/).length : 0;
      const bytes = new TextEncoder().encode(input).length;
      return { stdout: `${lines} ${words} ${bytes}`, stderr: '', exitCode: 0 };
    },
  };
}

export default createWcCommand;
