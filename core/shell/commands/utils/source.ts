import type { ShellCommand } from '../../shell.service';

export function createSourceCommand(): ShellCommand {
  return {
    name: 'source',
    description: 'Source a script into the current shell (not implemented yet)',
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createSourceCommand;
