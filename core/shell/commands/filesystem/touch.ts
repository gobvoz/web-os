import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';

export function createTouchCommand(vfs: IndexedDBVFS): ShellCommand {
  return {
    name: 'touch',
    description: 'Create empty file or update timestamp',
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      return { stdout: 'not implemented yet', stderr: '', exitCode: 0 };
    },
  };
}

export default createTouchCommand;
