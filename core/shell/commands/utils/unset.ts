import type { ShellCommand } from '../../shell.service';

export function createUnsetCommand(): ShellCommand {
  return {
    name: 'unset',
    description: 'Unset shell variable (not implemented yet)',
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createUnsetCommand;
