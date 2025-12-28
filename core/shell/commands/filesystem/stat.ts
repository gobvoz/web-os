import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';

export function createStatCommand(vfs: IndexedDBVFS): ShellCommand {
  return {
    name: 'stat',
    description: 'Show file status',
    async execute(args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createStatCommand;
