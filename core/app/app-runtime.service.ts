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

    const pid = processes.startProcess({
      name: def.name,
      start() {},
      stop() {},
    });

    // creating sandbox API
    const sandbox = await createSandbox(this.kernel, pid, def);

    // creating app process
    const appProcess = new AppProcess(pid, def, entry);

    // starting the app process
    appProcess.start(sandbox, payload);

    return pid;
  }
}
