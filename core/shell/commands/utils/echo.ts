import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createEchoCommand(): ShellCommand {
  return {
    name: 'echo',
    description: 'Display a line of text',
    help: {
      usage: 'echo [args...]',
      examples: ['echo hello world'],
    },
    async execute(args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: args.join(' '), stderr: '', exitCode: 0 };
    },
  };
}

export default createEchoCommand;
