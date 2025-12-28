import type { ShellCommand } from '../../shell.service';

export function createExitCommand(): ShellCommand {
  return {
    name: 'exit',
    description: 'Exit shell (not implemented yet)',
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createExitCommand;
