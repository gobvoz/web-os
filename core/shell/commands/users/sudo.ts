import type { ShellCommand } from '../../shell.service';

export function createSudoCommand(): ShellCommand {
  return {
    name: 'sudo',
    description: 'Run a command as another user (sudo stub)',
    help: { usage: 'sudo <command>', examples: ['sudo ls /root'] },
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createSudoCommand;
