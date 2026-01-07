import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { Kernel } from '@core/kernel/kernel';
import { IPC } from '@core/ipc/types/ipc-channels.type';

export function createKillCommand(kernel: Kernel): ShellCommand {
  return {
    name: 'kill',
    description: 'Terminate a process by PID',
    help: {
      usage: 'kill <pid>',
      examples: ['kill 1234'],
    },
    async execute(args: string[], _options?: ShellCommandOptions): Promise<ShellResult> {
      if (!args || args.length === 0) {
        return { stdout: '', stderr: 'kill: missing pid', exitCode: 1 };
      }
      const pid = Number(args[0]);
      if (Number.isNaN(pid)) return { stdout: '', stderr: 'kill: invalid pid', exitCode: 1 };

      try {
        const events = await kernel.getService('events');
        return await new Promise<ShellResult>(resolve => {
          const handler = (result: { error: string | null }) => {
            events.off(IPC.Kernel.ProcessKillResponse, handler);
            if (result && result.error)
              resolve({ stdout: '', stderr: String(result.error), exitCode: 1 });
            else resolve({ stdout: `Killed process ${pid}`, stderr: '', exitCode: 0 });
          };

          events.on(IPC.Kernel.ProcessKillResponse, handler);
          events.send
            ? events.send(IPC.Kernel.ProcessKill, { pid })
            : events.emit(IPC.Kernel.ProcessKill, { pid }, 'kernel');

          setTimeout(() => resolve({ stdout: '', stderr: 'kill: timeout', exitCode: 1 }), 1000);
        });
      } catch (err) {
        return { stdout: '', stderr: String(err), exitCode: 1 };
      }
    },
  };
}

export default createKillCommand;
