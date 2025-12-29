import type { ShellCommand } from '../../shell.service';

export function createAliasCommand(): ShellCommand {
  return {
    name: 'alias',
    description: 'Manage aliases (not implemented yet)',
    help: { usage: 'alias [name]=[value] | alias [name]', examples: ['alias ll="ls -l"', 'alias'] },
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createAliasCommand;
