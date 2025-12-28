import type { ShellCommand } from '../../shell.service';

export function createExportCommand(): ShellCommand {
  return {
    name: 'export',
    description: 'Set environment variable (not implemented yet)',
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createExportCommand;
