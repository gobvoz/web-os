import type { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import type { Kernel } from '@core/kernel/kernel';
import type { ShellService } from '../shell.service';
import { createLsCommand } from './ls';
import { createCatCommand } from './cat';
import { createMkdirCommand } from './mkdir';
import { createRmCommand } from './rm';
import { createPwdCommand } from './pwd';
import { createWhoamiCommand } from './whoami';
import { createIdCommand } from './id';

/**
 * Register all built-in shell commands
 */
export function registerBuiltInCommands(
  shell: ShellService,
  vfs: IndexedDBVFS,
  kernel: Kernel,
): void {
  // File system commands
  shell.registerCommand(createLsCommand(vfs));
  shell.registerCommand(createCatCommand(vfs));
  shell.registerCommand(createMkdirCommand(vfs));
  shell.registerCommand(createRmCommand(vfs));
  shell.registerCommand(createPwdCommand());

  // User commands
  shell.registerCommand(createWhoamiCommand(kernel));
  shell.registerCommand(createIdCommand(kernel));
}
