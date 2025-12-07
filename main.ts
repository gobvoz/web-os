import { AppLoader } from '@core/app/app-loader';
import { AppRuntimeService } from '@core/app/app-runtime.service';
import { EventBus } from '@core/ipc/event-bus';
import { Kernel } from '@core/kernel/kernel';
import { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';
import { WindowRenderer } from '@ui/window-renderer';

async function bootstrap() {
  const kernel = new Kernel();
  await kernel.boot();

  const events = await kernel.getService<EventBus>('events');

  const renderer = new WindowRenderer(events);
  renderer.init();

  const vfs = await kernel.getService<any>('vfs');
  console.log(await vfs.readFile('/system/apps/'));

  //const loader = new AppLoader(vfs);
  //const apps = new AppRuntimeService(kernel, loader);

  // const systemApps = [
  //   { id: 'Desktop', name: 'Desktop', entry: '/apps/system/Desktop/main.ts' },
  //   { id: 'Taskbar', name: 'Taskbar', entry: '/apps/system/Taskbar/main.ts' },
  //   { id: 'calculator', name: 'Calculator', entry: '/apps/user/calculator/main.ts' },
  //   { id: 'counter', name: 'Counter', entry: '/apps/user/counter/main.ts' },
  //   { id: 'clock', name: 'clock', entry: '/apps/user/clock/main.ts' },
  //   { id: 'AppManager', name: 'AppManager', entry: '/apps/system/AppManager/main.ts' },
  // ];

  // for (const appDef of systemApps) {
  //   await apps.startApp(appDef);
  // }
}

bootstrap();
