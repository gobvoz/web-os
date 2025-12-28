import type { ShellCommand } from '../../shell.service';

export function createUnzipCommand(): ShellCommand {
  return {
    name: 'unzip',
    description: 'Extract zip archives (not implemented yet)',
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createUnzipCommand;
