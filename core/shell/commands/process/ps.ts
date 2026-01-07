import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { Kernel } from '@core/kernel/kernel';
import { IPC } from '@core/ipc/types/ipc-channels.type';

export function createPsCommand(kernel: Kernel): ShellCommand {
  return {
    name: 'ps',
    description: 'List running processes',
    help: {
      usage: 'ps',
      examples: ['ps'],
    },
    async execute(_args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      try {
        const events = await kernel.getService<any>('events');
        return await new Promise<ShellResult>(resolve => {
          const handler = (processes: any[]) => {
            events.off(IPC.Kernel.ProcessListResponse, handler);
            if (!processes || processes.length === 0) {
              resolve({ stdout: 'No running processes', stderr: '', exitCode: 0 });
              return;
            }
            const lines = ['PID    APP ID           STATUS', '---    ------           ------'];
            for (const proc of processes) {
              const pid = String(proc.pid).padEnd(7);
              const appId = String(proc.appId).padEnd(16);
              const status = proc.status;
              lines.push(`${pid}${appId}${status}`);
            }
            resolve({ stdout: lines.join('\n'), stderr: '', exitCode: 0 });
          };

          events.on(IPC.Kernel.ProcessListResponse, handler);
          events.send
            ? events.send(IPC.Kernel.ProcessList, {})
            : events.emit(IPC.Kernel.ProcessList, {}, 'kernel');
          // fallback timeout
          setTimeout(() => resolve({ stdout: 'No response', stderr: '', exitCode: 1 }), 1000);
        });
      } catch (err) {
        return { stdout: '', stderr: String(err), exitCode: 1 };
      }
    },
  };
}

export default createPsCommand;
