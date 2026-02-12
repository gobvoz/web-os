import type { VFSDriver } from '@core/vfs/vfs-driver.interface';
import type { Kernel } from '@core/kernel/kernel';
import type { ShellService } from '../shell.service';

// Filesystem
import { createLsCommand } from './filesystem/ls';
import { createCatCommand } from './filesystem/cat';
import { createMkdirCommand } from './filesystem/mkdir';
import { createRmCommand } from './filesystem/rm';
import { createPwdCommand } from './filesystem/pwd';
import { createCdCommand } from './filesystem/cd';
import { createMvCommand } from './filesystem/mv';
import { createCpCommand } from './filesystem/cp';
import { createStatCommand } from './filesystem/stat';
import { createTreeCommand } from './filesystem/tree';

// Text utilities
import { createGrepCommand } from './text/grep';
import { createHeadCommand } from './text/head';
import { createTailCommand } from './text/tail';
import { createSortCommand } from './text/sort';
import { createUniqCommand } from './text/uniq';
import { createWcCommand } from './text/wc';
import { createCutCommand } from './text/cut';

// Process
import { createPsCommand } from './process/ps';
import { createKillCommand } from './process/kill';
import { createSleepCommand } from './process/sleep';
// System apps
import { createAppsCommand } from './system/apps';
import { createAppCommand } from './system/app';

// Users
import { createWhoamiCommand } from './users/whoami';
import { createIdCommand } from './users/id';
import { createSuCommand } from './users/su';
import { createSudoCommand } from './users/sudo';

// Network
import { createPingCommand } from './network/ping';
import { createCurlCommand } from './network/curl';
import { createWgetCommand } from './network/wget';

// Utils
import { createHelpCommand } from './utils/help';
import { createEchoCommand } from './utils/echo';
import { createHistoryCommand } from './utils/history';
import { createClearCommand } from './utils/clear';
import { createEnvCommand } from './utils/env';
import { createLessCommand } from './utils/less';
import { createExitCommand } from './utils/exit';
import { createAliasCommand } from './utils/alias';
import { createUnaliasCommand } from './utils/unalias';
import { createSetCommand } from './utils/set';
import { createUnsetCommand } from './utils/unset';
import { createSourceCommand } from './utils/source';
import { createExportCommand } from './utils/export';

// System
import { createUnameCommand } from './system/uname';
import { createUptimeCommand } from './system/uptime';
import { createManCommand } from './help/man';
import { createAproposCommand } from './help/apropos';

// Filesystem extras
import { createTouchCommand } from './filesystem/touch';
import { createFindCommand } from './filesystem/find';
import { createDuCommand } from './filesystem/du';
import { createFileCmd } from './filesystem/file';
import { createChmodCommand } from './filesystem/chmod';
import { createChownCommand } from './filesystem/chown';

// Text extras
import { createSedCommand } from './text/sed';
import { createAwkCommand } from './text/awk';
import { createTeeCommand } from './text/tee';

// Archive / pkg
import { createPkgCommand } from './pkg/pkg';
import { createTarCommand } from './archive/tar';
import { createZipCommand } from './archive/zip';
import { createUnzipCommand } from './archive/unzip';

// Process extras
import { createTopCommand } from './process/top';

/**
 * Register all built-in shell commands
 */
export function registerBuiltInCommands(shell: ShellService, vfs: VFSDriver, kernel: Kernel): void {
  // File system commands
  shell.registerCommand(createCdCommand(shell, vfs));
  shell.registerCommand(createLsCommand(vfs));
  shell.registerCommand(createCatCommand(vfs));
  shell.registerCommand(createMkdirCommand(vfs));
  shell.registerCommand(createRmCommand(vfs));
  shell.registerCommand(createPwdCommand());
  shell.registerCommand(createMvCommand(vfs));
  shell.registerCommand(createCpCommand(vfs));
  shell.registerCommand(createStatCommand(vfs));
  shell.registerCommand(createTreeCommand(vfs));
  shell.registerCommand(createTouchCommand(vfs));
  shell.registerCommand(createFindCommand(vfs));
  shell.registerCommand(createDuCommand(vfs));
  shell.registerCommand(createFileCmd(vfs));
  shell.registerCommand(createChmodCommand());
  shell.registerCommand(createChownCommand());

  // Text utilities
  shell.registerCommand(createHeadCommand());
  shell.registerCommand(createTailCommand());
  shell.registerCommand(createGrepCommand());
  shell.registerCommand(createSedCommand());
  shell.registerCommand(createAwkCommand());
  shell.registerCommand(createTeeCommand());
  shell.registerCommand(createLessCommand());
  shell.registerCommand(createSortCommand());
  shell.registerCommand(createUniqCommand());
  shell.registerCommand(createWcCommand());
  shell.registerCommand(createCutCommand());

  // Process / system
  shell.registerCommand(createPsCommand(kernel));
  shell.registerCommand(createKillCommand(kernel));
  shell.registerCommand(createAppsCommand(kernel));
  shell.registerCommand(createAppCommand(kernel, vfs));
  shell.registerCommand(createTopCommand());
  shell.registerCommand(createSleepCommand());
  shell.registerCommand(createUnameCommand());
  shell.registerCommand(createUptimeCommand());

  // Users
  shell.registerCommand(createWhoamiCommand(kernel));
  shell.registerCommand(createIdCommand(kernel));
  shell.registerCommand(createSuCommand());
  shell.registerCommand(createSudoCommand());

  // Network
  shell.registerCommand(createPingCommand());
  shell.registerCommand(createCurlCommand());
  shell.registerCommand(createWgetCommand());

  // Utils
  shell.registerCommand(createHelpCommand(shell));
  shell.registerCommand(createEchoCommand());
  shell.registerCommand(createHistoryCommand());
  shell.registerCommand(createClearCommand());
  shell.registerCommand(createEnvCommand());
  shell.registerCommand(createExitCommand());
  shell.registerCommand(createAliasCommand());
  shell.registerCommand(createUnaliasCommand());
  shell.registerCommand(createExportCommand());
  shell.registerCommand(createSetCommand());
  shell.registerCommand(createUnsetCommand());
  shell.registerCommand(createSourceCommand());

  // Archive / pkg
  shell.registerCommand(createPkgCommand());
  shell.registerCommand(createTarCommand());
  shell.registerCommand(createZipCommand());
  shell.registerCommand(createUnzipCommand());

  // Help / documentation
  shell.registerCommand(createManCommand());
  shell.registerCommand(createAproposCommand());
}
