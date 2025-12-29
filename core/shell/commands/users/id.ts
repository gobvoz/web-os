import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { Kernel } from '@core/kernel/kernel';
import type { CurrentUserService } from '@core/user/current-user.service';

/**
 * id command factory
 * Shows detailed user information (uid, groups)
 */
export function createIdCommand(kernel: Kernel): ShellCommand {
  return {
    name: 'id',
    description: 'Print user identity (uid, groups)',
    help: { usage: 'id', examples: ['id'] },

    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      try {
        const currentUser = await kernel.getService<CurrentUserService>('currentUser');
        const user = currentUser.getCurrentUser();

        // Format like Unix: uid=0(root) groups=0(admin),1000(users)
        const groupsStr = user.groups.map((g, i) => `${i}(${g})`).join(',');
        const output = `uid=${user.uid}(${user.username}) groups=${groupsStr}\n`;

        return {
          stdout: output,
          stderr: '',
          exitCode: 0,
        };
      } catch (error) {
        return {
          stdout: '',
          stderr: error instanceof Error ? error.message : String(error),
          exitCode: 1,
        };
      }
    },
  };
}
