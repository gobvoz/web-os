import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';

export function createFindCommand(vfs: IndexedDBVFS): ShellCommand {
  return {
    name: 'find',
    description: 'Search for files in a directory hierarchy',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createFindCommand;
