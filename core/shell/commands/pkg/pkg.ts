import type { ShellCommand } from '../../shell.service';

export function createPkgCommand(): ShellCommand {
  return {
    name: 'pkg',
    help: { usage: 'pkg <action>', examples: ['pkg install foo', 'pkg list'] },
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createPkgCommand;
