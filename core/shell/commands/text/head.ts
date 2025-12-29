import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createHeadCommand(): ShellCommand {
  return {
    name: 'head',
    description: 'Show first lines of a file',
    help: {
      usage: 'head [-n N]',
      options: [{ flag: '-n N', description: 'Number of lines to show (default 10)' }],
      examples: ['head -n 5 file.txt', 'cat file | head'],
    },
    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const nArgIndex = args.findIndex(a => a === '-n');
      let n = 10;
      if (nArgIndex !== -1 && args[nArgIndex + 1]) n = Number(args[nArgIndex + 1]) || 10;

      const stdin = options?.stdin ?? '';
      if (!stdin) return { stdout: '', stderr: 'head: no input', exitCode: 2 };
      const lines = stdin.replace(/\r?\n$/, '').split(/\r?\n/);
      return { stdout: lines.slice(0, n).join('\n'), stderr: '', exitCode: 0 };
    },
  };
}

export default createHeadCommand;
