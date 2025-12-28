import type { ShellCommand } from '../../shell.service';

export function createPkgCommand(): ShellCommand {
  return {
    name: 'pkg',
    description: 'Package manager (install|remove|list|search) - not implemented yet',
    async execute() {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createPkgCommand;
