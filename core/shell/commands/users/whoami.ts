import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { Kernel } from '@core/kernel/kernel';
import type { CurrentUserService } from '@core/user/current-user.service';

/**
 * whoami command factory
 * Shows current logged-in user
 */
export function createWhoamiCommand(kernel: Kernel): ShellCommand {
  return {
    name: 'whoami',
    description: 'Print the current user name',
    help: { usage: 'whoami', examples: ['whoami'] },

    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      try {
        const currentUser = await kernel.getService<CurrentUserService>('currentUser');
        const user = currentUser.getCurrentUser();

        return {
          stdout: `${user.username}\n`,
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
