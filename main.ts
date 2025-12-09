import { AppLoader } from '@core/app/app-loader';
import { AppRuntimeService } from '@core/app/app-runtime.service';
import { EventBus } from '@core/ipc/event-bus';
import { Kernel } from '@core/kernel/kernel';
import { WindowRenderer } from '@ui/window-renderer';

async function bootstrap() {
  const kernel = new Kernel();
  await kernel.boot();

  // const events = await kernel.getService<EventBus>('events');
  // const vfs = await kernel.getService<any>('vfs');

  // const renderer = new WindowRenderer(events);
  // renderer.init();

  // const loader = new AppLoader(vfs);
  // const apps = new AppRuntimeService(kernel, loader);

  const apps = await kernel.getService<AppRuntimeService>('appRuntime');

  const systemApps = [
    { id: 'Desktop', name: 'Desktop', entry: 'main.ts', type: 'system' },
    { id: 'Taskbar', name: 'Taskbar', entry: 'main.ts', type: 'system' },
    { id: 'AppManager', name: 'AppManager', entry: 'main.ts', type: 'system' },
    { id: 'calculator', name: 'Calculator', entry: 'main.ts' },
    { id: 'counter', name: 'Counter', entry: 'main.ts' },
    { id: 'clock', name: 'Clock', entry: 'main.ts' },
    { id: 'file-manager', name: 'File Manager', entry: 'main.ts' },
    { id: 'text-editor', name: 'Text Editor', entry: 'main.ts' },
  ];

  for (const appDef of systemApps) {
    await apps.startApp(appDef);
  }
}

bootstrap();
