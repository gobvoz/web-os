import type { ShellCommand } from '../../shell.service';

export function createZipCommand(): ShellCommand {
  return {
    name: 'zip',
    description: 'Create zip archives (not implemented yet)',
    help: { usage: 'zip <archive> <files...>', examples: ['zip archive.zip file1 file2'] },
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createZipCommand;
