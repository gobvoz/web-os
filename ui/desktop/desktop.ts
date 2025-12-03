import { WindowManager, WindowComponent } from '@ui/windowing/window-manager';
import { Button } from '@ui/toolkit/button';
import { Panel } from '@ui/toolkit/panel';
import { HtmlWrapper } from '@ui/framework/html-wrapper';

export class Desktop {
  private root: HTMLElement;
  private wm: WindowManager;
  private windows: WindowComponent[] = [];
  private taskbarEl: HTMLElement;
  private taskButtons = new Map<WindowComponent, HTMLElement>();

  constructor(root: HTMLElement) {
    this.root = root;
    this.wm = new WindowManager(root);

    const taskbar = new Panel({
      style: {
        position: 'fixed',
        bottom: '0',
        left: '0',
        right: '0',
        height: '40px',
        background: '#111',
        display: 'flex',
        alignItems: 'center',
        padding: '0 4px',
        boxSizing: 'border-box',
      },
      title: 'Taskbar',
    }).render();

    this.taskbarEl = taskbar;
    this.root.appendChild(this.taskbarEl);
  }

  openApp(title: string, content?: HTMLElement) {
    const win = this.wm.openWindow({
      title,
      width: 300,
      height: 200,
      onClose: () => {
        this.closeWindow(win);
      },
    });

    if (content) win.mountContent(new HtmlWrapper(content));

    // Taskbar button
    const btn = new Button({
      label: title,
      onClick: () => {
        // Bring window to front
        const el = win.render();
        if (el.parentElement) {
          el.parentElement.appendChild(el);
        }
      },
    }).render();

    this.taskbarEl.appendChild(btn);
    this.windows.push(win);
    this.taskButtons.set(win, btn);

    return win;
  }

  closeWindow(win: WindowComponent) {
    // Remove window
    win.render().remove();
    this.windows = this.windows.filter(w => w !== win);

    // Remove taskbar button
    const btn = this.taskButtons.get(win);
    if (btn) btn.remove();
    this.taskButtons.delete(win);
  }
}
