import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createUptimeCommand(): ShellCommand {
  return {
    name: 'uptime',
    description: 'Show how long the system has been running',
    help: { usage: 'uptime', examples: ['uptime'] },
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createUptimeCommand;
