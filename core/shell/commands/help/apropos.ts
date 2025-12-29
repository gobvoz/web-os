import type { ShellCommand } from '../../shell.service';

export function createAproposCommand(): ShellCommand {
  return {
    name: 'apropos',
    description: 'Search manual page names and descriptions (not implemented yet)',
    help: { usage: 'apropos <query>', examples: ['apropos network'] },
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createAproposCommand;
