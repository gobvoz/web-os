import { Kernel } from '@core/kernel/kernel';
import { Desktop } from '@ui/desktop/desktop';
import { HtmlWrapper } from '@ui/framework/html-wrapper';
import { Button } from '@ui/toolkit/button';

async function bootstrap() {
  const kernel = new Kernel();
  await kernel.boot();

  kernel.events.on('test', e => {
    console.log('Event received:', e);
  });

  kernel.events.emit('test', { message: 'test message' });

  const root = document.getElementById('root')!;
  root.innerText = '';

  const desktop = new Desktop(root);
  desktop.openApp('App 1');
  desktop.openApp('App 2');
  desktop.openApp('App 3');
  desktop.openApp('App 4');

  const calcWindow = desktop.openApp('Calculator');
  const btn = new Button({
    label: 'Click me!',
    onClick: () => alert('test alert from Calculator!'),
  }).render();

  calcWindow.mountContent(new HtmlWrapper(btn));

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
