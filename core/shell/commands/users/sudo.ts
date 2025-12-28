import type { ShellCommand } from '../../shell.service';

export function createSudoCommand(): ShellCommand {
  return {
    name: 'sudo',
    description: 'Run command as superuser (not implemented yet)',
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createSudoCommand;
