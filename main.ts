import { Kernel } from '@core/kernel/kernel';
import { EventBus } from '@core/ipc/event-bus';
import { IPC } from '@core/ipc/types/ipc-channels.type';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';
import '@ui/styles/components.css';

async function bootstrap() {
  const kernel = new Kernel();
  await kernel.boot();

  const events = await kernel.getService<EventBus>('events');
  const vfs = await kernel.getService<VFSDriver>('vfs');

  // Load autorun apps from VFS
  let list: string[] | null = null;

  try {
    const raw = await vfs.readFile('/system/config/autorun.json');
    list = JSON.parse(raw as string);
  } catch {
    // ignore
  }

  // If no autorun was found in VFS, do nothing
  if (!Array.isArray(list) || list.length === 0) return;

  for (const id of list) {
    try {
      // Use kernel-level channel to ask AppRegistry to start by id
      events.emit(IPC.App.Launch, { id }, 'kernel');
    } catch (err) {
      console.warn('[Kernel] failed to launch autorun app', id, err);
    }
  }
}

bootstrap();
