import { Process } from './process';

export class ProcessManager {
  private processes = new Map<number, Process>();
  private lastPid = 0;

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
  }

  list() {
    return [...this.processes.values()];
  }
}
