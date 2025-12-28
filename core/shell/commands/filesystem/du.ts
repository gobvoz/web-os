import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';

export function createDuCommand(vfs: IndexedDBVFS): ShellCommand {
  return {
    name: 'du',
    description: 'Estimate file space usage',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createDuCommand;
