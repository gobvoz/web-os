import { EventBus } from '@core/ipc/event-bus';
import { Kernel } from '@core/kernel/kernel';
import { ProcessManager } from '@core/process/process-manager';
import { Desktop } from '@ui/desktop/desktop';
import { HtmlWrapper } from '@ui/framework/html-wrapper';
import { Button } from '@ui/toolkit/button';
import { WindowRenderer } from '@ui/window-renderer';

async function bootstrap() {
  const kernel = new Kernel();
  await kernel.boot();

  const events = await kernel.getService<EventBus>('events');
  const processes = await kernel.getService<ProcessManager>('processes');
  const renderer = new WindowRenderer(events);
  renderer.init();

  const wm = await kernel.getService('windowManager');

  wm.createWindow({
    title: 'IPC Window 1',
    content: document.createTextNode('This is the first IPC window'),
  });

  events.on('test', e => {
    console.log('Event received:', e);
  });

  events.emit('test', { message: 'test message' });

  // DOM
  const root = document.getElementById('root')!;
  //root.innerText = '';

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

  const pid = processes.startProcess({
    name: 'DemoProc',
    start() {
      console.log('DemoProc started');
    },
    stop() {
      console.log('DemoProc stopped');
    },
  });

  console.log('Processes:', processes.list());
  processes.stopProcess(pid);
}

bootstrap();
