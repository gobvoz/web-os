import { EventBus } from '@core/ipc/event-bus';
import { Kernel } from '@core/kernel/kernel';
import '@ui/styles/components.css';

async function bootstrap() {
  const kernel = new Kernel();
  await kernel.boot();

  const events = await kernel.getService<EventBus>('events');

  const autoRun = ['desktop', 'taskbar', 'terminal'];

  for (const app of autoRun) {
    events.emit('app:start', { id: app });
  }
}

bootstrap();
