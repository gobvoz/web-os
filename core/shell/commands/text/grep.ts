import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createGrepCommand(): ShellCommand {
  return {
    name: 'grep',
    description: 'Search for patterns in files',
    help: {
      usage: 'grep <pattern>',
      examples: ['grep hello', 'echo hi | grep h'],
    },
    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const pattern = args[0];
      if (!pattern) return { stdout: '', stderr: 'grep: missing pattern', exitCode: 2 };
      const stdin = options?.stdin ?? '';
      if (!stdin) return { stdout: '', stderr: '', exitCode: 0 };
      const lines = stdin.replace(/\r?\n$/, '').split(/\r?\n/);
      let regex: RegExp;
      try {
        regex = new RegExp(pattern);
      } catch (e) {
        return { stdout: '', stderr: `grep: invalid pattern ${pattern}`, exitCode: 2 };
      }
      const out = lines.filter(l => regex.test(l));
      return { stdout: out.join('\n'), stderr: '', exitCode: 0 };
    },
  };
}

export default createGrepCommand;
