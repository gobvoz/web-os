import type { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import type { ShellService } from '../shell.service';
import { createLsCommand } from './ls';
import { createCatCommand } from './cat';
import { createMkdirCommand } from './mkdir';
import { createRmCommand } from './rm';
import { createPwdCommand } from './pwd';

/**
 * Register all built-in shell commands
 */
export function registerBuiltInCommands(shell: ShellService, vfs: IndexedDBVFS): void {
  shell.registerCommand(createLsCommand(vfs));
  shell.registerCommand(createCatCommand(vfs));
  shell.registerCommand(createMkdirCommand(vfs));
  shell.registerCommand(createRmCommand(vfs));
  shell.registerCommand(createPwdCommand());
}
