import type { ShellCommand } from '../../shell.service';

export function createExitCommand(): ShellCommand {
  return {
    name: 'exit',
    description: 'Exit shell (not implemented yet)',
    help: {
      usage: 'exit',
      examples: ['exit'],
    },
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createExitCommand;
