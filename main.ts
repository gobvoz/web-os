import { EventBus } from '@core/ipc/event-bus';
import { Kernel } from '@core/kernel/kernel';

async function bootstrap() {
  const kernel = new Kernel();
  await kernel.boot();

  const events = await kernel.getService<EventBus>('events');

  const autoRun = [
    'Desktop',
    'Taskbar',
    'AppManager',
    'calculator',
    'counter',
    'clock',
    'file-manager',
    'text-editor',
  ];

  for (const app of autoRun) {
    events.emit('app:start', { id: app });
  }
}

bootstrap();
