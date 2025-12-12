import { Kernel } from '../kernel/kernel';
import { AppDefinition } from './app-definition';
import { AppLoader } from './app-loader';
import { createSandbox } from './app-sandbox';
import { AppProcess } from './app-process';

export class AppRuntimeService {
  constructor(
    private kernel: Kernel,
    private loader: AppLoader,
  ) {}

  async startApp(def: AppDefinition, payload?: any): Promise<number> {
    // loading the app entry point
    const entry = await this.loader.load(def);

    // creating PID
    const processes = await this.kernel.getService<any>('processes');

    // creating app process holder
    let appProcess: AppProcess | null = null;

    const pid = processes.startProcess({
      name: def.name,
      appId: def.id,
      status: 'running',
      start() {},
      stop() {
        appProcess?.destroy();
      },
    });

    // creating app process with real pid
    appProcess = new AppProcess(pid, def, entry);

    // creating sandbox API
    const sandbox = await createSandbox(this.kernel, pid, appProcess, def);

    // starting the app process
    appProcess.start(sandbox, payload);

    return pid;
  }
}
