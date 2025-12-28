import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';

export function createFileCmd(vfs: IndexedDBVFS): ShellCommand {
  return {
    name: 'file',
    description: 'Determine file type',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createFileCmd;
