import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createSleepCommand(): ShellCommand {
  return {
    name: 'sleep',
    description: 'Sleep for a while (seconds)',
    help: {
      usage: 'sleep <seconds>',
      examples: ['sleep 1'],
    },
    async execute(args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      const n = args[0];
      if (!n) return { stdout: '', stderr: 'sleep: missing operand', exitCode: 2 };
      const secs = Number(n);
      if (Number.isNaN(secs) || secs < 0)
        return { stdout: '', stderr: 'sleep: invalid time', exitCode: 2 };
      const ms = Math.round(secs * 1000);
      await new Promise<void>(res => setTimeout(res, ms));
      return { stdout: '', stderr: '', exitCode: 0 };
    },
  };
}

export default createSleepCommand;
