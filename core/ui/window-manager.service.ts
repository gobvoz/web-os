import { EventBus } from '../ipc/event-bus';
import { IPC } from '../ipc/types/ipc-channels.type';

export interface WindowDefinition {
  id: string;
  pid: number;
  appId?: string;
  appName?: string;
  appIcon?: string;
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
    this.events.on(IPC.Window.Create, payload => {
      this.createWindow(payload);
    });
    this.events.on(IPC.Window.Destroy, ({ id }) => this.closeWindow(id));
    this.events.on(IPC.Window.Focus, ({ id }) => this.focusWindow(id));
    this.events.on(IPC.Window.Update, ({ id, content }) =>
      this.updateWindowContent({ id, content }),
    );
    this.events.on(IPC.Window.Restore, ({ id }) => this.restoreWindow(id));
    this.events.on(IPC.Window.Minimize, ({ id }) => this.minimizeWindow(id));

    // When a process is killed, close all its windows
    this.events.on(IPC.Process.Killed, ({ pid }) => this.closeWindowsByPid(pid));

    // Get all windows request
    this.events.on(IPC.Window.GetAll, ({ responseChannel }) => {
      const allWindows = Array.from(this.windows.values()).map(win => ({
        windowId: win.id,
        pid: win.pid,
        appId: win.appId,
        appName: win.appName,
        appIcon: win.appIcon,
        title: win.title,
      }));
      this.events.emit(responseChannel, allWindows, 'kernel');
    });
  }

  createWindow(
    def: Partial<WindowDefinition> & { pid: number; title?: string; content: HTMLElement },
  ) {
    const id = def.id || `win-${crypto.randomUUID()}`;

    const win: WindowDefinition = {
      id,
      pid: def.pid,
      appId: def.appId,
      appName: def.appName,
      appIcon: def.appIcon,
      title: def.title || def.appName || 'No title',
      content: def.content,
      width: def.width,
      height: def.height,
      resizable: def.resizable,
      maximizable: def.maximizable,
      minimizable: def.minimizable,
    };

    this.windows.set(id, win);

    // Notify UI to render the window
    this.events.emit(IPC.WindowRender.Create, win, 'kernel');

    // Notify taskbar about new window
    if (win.appId) {
      this.events.emit(
        IPC.Taskbar.WindowCreated,
        {
          windowId: id,
          pid: win.pid,
          appId: win.appId,
          appName: win.appName,
          appIcon: win.appIcon,
          title: win.title,
        },
        'kernel',
      );
    }

    return id;
  }

  focusWindow(id: string) {
    this.events.emit(IPC.WindowRender.Focus, { id }, 'kernel');
  }

  closeWindow(id: string) {
    const win = this.windows.get(id);

    this.events.emit(IPC.WindowRender.Destroy, { id }, 'kernel');
    this.events.emit(IPC.Kernel.ProcessKill, { pid: win?.pid }, 'kernel');

    // Notify taskbar about window destruction
    if (win?.appId) {
      this.events.emit(IPC.Taskbar.WindowDestroyed, { windowId: id, appId: win.appId }, 'kernel');
    }

    this.windows.delete(id);
  }

  updateWindowContent({ id, content }: { id: string; content: HTMLElement }) {
    const win = this.windows.get(id);

    if (!win) return;

    this.events.emit(IPC.WindowRender.Update, { id, content }, 'kernel');
  }

  restoreWindow(id: string) {
    const win = this.windows.get(id);

    if (!win) return;

    // Notify UI to restore (show) the window
    this.events.emit(IPC.WindowRender.Restore, { id }, 'kernel');

    // Notify taskbar
    if (win.appId) {
      this.events.emit(IPC.Taskbar.WindowRestored, { windowId: id, appId: win.appId }, 'kernel');
    }
  }

  minimizeWindow(id: string) {
    const win = this.windows.get(id);

    if (!win) return;

    // Notify UI to minimize (hide) the window
    this.events.emit(IPC.WindowRender.Minimize, { id }, 'kernel');

    // Notify taskbar
    if (win.appId) {
      this.events.emit(IPC.Taskbar.WindowMinimized, { windowId: id, appId: win.appId }, 'kernel');
    }
  }

  closeWindowsByPid(pid: number) {
    // Find all windows with this PID and close them
    const windowsToClose = Array.from(this.windows.values()).filter(win => win.pid === pid);

    for (const win of windowsToClose) {
      // Close window without killing process (it's already dead)
      this.events.emit(IPC.WindowRender.Destroy, { id: win.id }, 'kernel');

      // Notify taskbar about window destruction
      if (win.appId) {
        this.events.emit(
          IPC.Taskbar.WindowDestroyed,
          { windowId: win.id, appId: win.appId },
          'kernel',
        );
      }

      this.windows.delete(win.id);
    }
  }
}
