import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createTeeCommand(): ShellCommand {
  return {
    name: 'tee',
    description: 'Read from stdin and write to stdout (file writing not supported)',
    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const stdin = options?.stdin ?? '';
      const out = stdin.replace(/\r?\n$/, '');
      if (!args || args.length === 0) return { stdout: out, stderr: '', exitCode: 0 };
      // writing to files not yet supported by this tee implementation
      return { stdout: out, stderr: 'tee: file writing not supported', exitCode: 0 };
    },
  };
}

export default createTeeCommand;
