import type { ShellCommand } from '../../shell.service';

export function createSetCommand(): ShellCommand {
  return {
    name: 'set',
    description: 'Set shell option (not implemented yet)',
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createSetCommand;
