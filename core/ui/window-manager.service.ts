import { EventBus } from '../ipc/event-bus';

export interface WindowDefinition {
  id: string;
  title: string;
  content: HTMLElement;
  width?: number;
  height?: number;
}

export class WindowManagerService {
  private windows = new Map<string, WindowDefinition>();
  private zIndex = 10;

  constructor(private events: EventBus) {}

  async init() {
    this.events.on('ui:window:create', payload => {
      this.createWindow(payload);
    });

    this.events.on('ui:window:close', ({ id }) => {
      this.closeWindow(id);
    });

    this.events.on('ui:window:focus', ({ id }) => {
      this.focusWindow(id);
    });
  }

  createWindow(def: any) {
    const id = def.id || `win-${crypto.randomUUID()}`;

    const win: WindowDefinition = {
      id,
      title: def.title || 'No title',
      content: def.content,
      width: def.width || 200,
      height: def.height || 150,
    };

    this.windows.set(id, win);

    // Notify UI to render the window
    this.events.emit('ui:render:window', win, 'kernel');

    return id;
  }

  focusWindow(id: string) {
    this.events.emit('ui:render:window:focus', { id }, 'kernel');
  }

  closeWindow(id: string) {
    this.windows.delete(id);
    this.events.emit('ui:render:window:destroy', { id }, 'kernel');
  }
}
