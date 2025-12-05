import { AppLoader } from '@core/app/app-loader';
import { AppRuntimeService } from '@core/app/app-runtime.service';
import { EventBus } from '@core/ipc/event-bus';
import { Kernel } from '@core/kernel/kernel';
import { WindowRenderer } from '@ui/window-renderer';

async function bootstrap() {
  const kernel = new Kernel();
  await kernel.boot();
  const events = await kernel.getService<EventBus>('events');
  const renderer = new WindowRenderer(events);
  renderer.init();

  // run test app
  const loader = new AppLoader();
  const apps = new AppRuntimeService(kernel, loader);

  const calculatorDef = {
    id: 'calculator',
    name: 'Calculator',
    entry: '/apps/calculator/main.ts',
  };

  apps.startApp(calculatorDef);
  // end test app
}

bootstrap();
