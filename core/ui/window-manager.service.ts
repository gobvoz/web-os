import { EventBus } from '../ipc/event-bus';

export interface WindowDefinition {
  id: string;
  pid: number;
  title: string;
  content: HTMLElement;
  width?: number;
  height?: number;
}

export class WindowManagerService {
  private windows = new Map<string, WindowDefinition>();

  constructor(private events: EventBus) {}

  async init() {
    this.events.on('ui:window:create', payload => this.createWindow(payload));
    this.events.on('ui:window:destroy', ({ id }) => this.closeWindow(id));
    this.events.on('ui:window:focus', ({ id }) => this.focusWindow(id));
  }

  createWindow(def: any) {
    const id = def.id || `win-${crypto.randomUUID()}`;

    const win: WindowDefinition = {
      id,
      pid: def.pid,
      title: def.title || 'No title',
      content: def.content,
      width: def.width || 200,
      height: def.height || 150,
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
}
