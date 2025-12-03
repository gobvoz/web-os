import { Kernel } from './core/kernel/kernel';

async function bootstrap() {
  const kernel = new Kernel();
  await kernel.boot();

  kernel.events.on('test', e => {
    console.log('Event received:', e);
  });

  kernel.events.emit('test', { message: 'test message' });

  const root = document.getElementById('root')!;
  root.innerText = 'WebOS Kernel Loaded';

  const pid = kernel.processes.startProcess({
    name: 'DemoProc',
    start() {
      console.log('DemoProc started');
    },
    stop() {
      console.log('DemoProc stopped');
    },
  });

  console.log('Processes:', kernel.processes.list());
  kernel.processes.stopProcess(pid);
}

bootstrap();
