import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createTailCommand(): ShellCommand {
  return {
    name: 'tail',
    description: 'Show last lines of a file',
    help: {
      usage: 'tail [-n N]',
      options: [{ flag: '-n N', description: 'Number of lines to show (default 10)' }],
      examples: ['tail -n 20 file.log', 'cat file | tail'],
    },
    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const nArgIndex = args.findIndex(a => a === '-n');
      let n = 10;
      if (nArgIndex !== -1 && args[nArgIndex + 1]) n = Number(args[nArgIndex + 1]) || 10;

      const stdin = options?.stdin ?? '';
      if (!stdin) return { stdout: '', stderr: 'tail: no input', exitCode: 2 };
      const lines = stdin.replace(/\r?\n$/, '').split(/\r?\n/);
      return { stdout: lines.slice(-n).join('\n'), stderr: '', exitCode: 0 };
    },
  };
}

export default createTailCommand;
