import type { ShellCommand } from '../../shell.service';

export function createManCommand(): ShellCommand {
  return {
    name: 'man',
    description: 'Show manual pages (not implemented yet)',
    help: { usage: 'man <command>', examples: ['man ls'] },
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createManCommand;
