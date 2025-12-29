import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { Kernel } from '@core/kernel/kernel';

export function createAppsCommand(kernel: Kernel): ShellCommand {
  return {
    name: 'apps',
    description: 'List installed applications',
    help: { usage: 'apps', examples: ['apps'] },
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      try {
        const events = await kernel.getService<any>('events');
        return await new Promise<ShellResult>(resolve => {
          const handler = (apps: any[]) => {
            events.off('app:installed-apps-response', handler);
            if (!apps || apps.length === 0) {
              resolve({ stdout: 'No installed applications', stderr: '', exitCode: 0 });
              return;
            }
            const lines = ['APP ID           NAME', '------           ----'];
            apps.forEach(app => {
              const id = String(app.id).padEnd(16);
              lines.push(`${id} ${app.name}`);
            });
            resolve({ stdout: lines.join('\n'), stderr: '', exitCode: 0 });
          };

          events.on('app:installed-apps-response', handler);
          events.send
            ? events.send('app:get-installed-apps', {})
            : events.emit('app:get-installed-apps', {});
          setTimeout(() => resolve({ stdout: 'No response', stderr: '', exitCode: 1 }), 1000);
        });
      } catch (err) {
        return { stdout: '', stderr: String(err), exitCode: 1 };
      }
    },
  };
}

export default createAppsCommand;
