import { EventBus } from '../ipc/event-bus';

export interface WindowDefinition {
  id: string;
  pid: number;
  title: string;
  content: HTMLElement;
  width?: number;
  height?: number;
  resizable?: boolean;
  maximizable?: boolean;
  minimizable?: boolean;
}

export class WindowManagerService {
  private windows = new Map<string, WindowDefinition>();

  constructor(private events: EventBus) {}

  async init() {
    this.events.on('ui:window:create', payload => {
      this.createWindow(payload);
    });
    this.events.on('ui:window:destroy', ({ id }) => this.closeWindow(id));
    this.events.on('ui:window:focus', ({ id }) => this.focusWindow(id));
    this.events.on('ui:window:update', winDefinition => this.updateWindowContent(winDefinition));
  }

  createWindow(
    def: Partial<WindowDefinition> & { pid: number; title?: string; content: HTMLElement },
  ) {
    const id = def.id || `win-${crypto.randomUUID()}`;

    const win: WindowDefinition = {
      id,
      pid: def.pid,
      title: def.title || 'No title',
      content: def.content,
      width: def.width,
      height: def.height,
      resizable: def.resizable,
      maximizable: def.maximizable,
      minimizable: def.minimizable,
    };

    this.windows.set(id, win);

    // Notify UI to render the window
    this.events.emit('ui:render:window:create', win, 'kernel');

    return id;
  }

  focusWindow(id: string) {
    this.events.emit('ui:render:window:focus', { id }, 'kernel');
  }

  closeWindow(id: string) {
    this.events.emit('ui:render:window:destroy', { id }, 'kernel');
    this.events.emit('kernel:process:kill', { pid: this.windows.get(id)?.pid }, 'kernel');

    this.windows.delete(id);
  }

  updateWindowContent({ id, content }: WindowDefinition) {
    const win = this.windows.get(id);

    if (!win) return;

    this.events.emit('ui:render:window:update', { id, content }, 'kernel');
  }
}
