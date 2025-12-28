import type { ShellCommand } from '../../shell.service';

export function createTarCommand(): ShellCommand {
  return {
    name: 'tar',
    description: 'Archive tool (not implemented yet)',
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createTarCommand;
