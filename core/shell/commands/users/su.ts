import type { ShellCommand } from '../../shell.service';

export function createSuCommand(): ShellCommand {
  return {
    name: 'su',
    description: 'Switch user (not implemented yet)',
    help: { usage: 'su [user]', examples: ['su root', 'su -'] },
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createSuCommand;
