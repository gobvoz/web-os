import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

export function createPingCommand(): ShellCommand {
  return {
    name: 'ping',
    description: 'Ping a host',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createPingCommand;
