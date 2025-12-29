import type { ShellCommand } from '../../shell.service';

export function createUnzipCommand(): ShellCommand {
  return {
    name: 'unzip',
    description: 'Extract zip archives (stub)',
    help: { usage: 'unzip <archive> [dest]', examples: ['unzip archive.zip'] },
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createUnzipCommand;
