import { Process } from './process';

import { EventBus } from '../ipc/event-bus';
import { IPC } from '../ipc/types/ipc-channels.type';

export class ProcessManager {
  private processes = new Map<number, Process>();
  private lastPid = 0;
  private events?: EventBus;

  setEventBus(events: EventBus) {
    this.events = events;
  }

  startProcess(proc: Omit<Process, 'pid'>): number {
    const pid = ++this.lastPid;
    const instance: Process = { pid, ...proc };

    this.processes.set(pid, instance);
    instance.start?.();
    return pid;
  }

  stopProcess(pid: number) {
    const p = this.processes.get(pid);
    if (!p) return;
    p.stop?.();
    this.processes.delete(pid);

    // Notify system that process was killed
    if (this.events) {
      this.events.emit(IPC.Process.Killed, { pid }, 'kernel');
    }
  }

  list() {
    return [...this.processes.values()];
  }
}
