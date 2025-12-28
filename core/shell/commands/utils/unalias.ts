import type { ShellCommand } from '../../shell.service';

export function createUnaliasCommand(): ShellCommand {
  return {
    name: 'unalias',
    description: 'Remove alias (not implemented yet)',
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createUnaliasCommand;
