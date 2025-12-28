import type { ShellCommand } from '../../shell.service';

export function createZipCommand(): ShellCommand {
  return {
    name: 'zip',
    description: 'Create zip archives (not implemented yet)',
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createZipCommand;
