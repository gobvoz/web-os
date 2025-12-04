import { EventBus } from '@core/ipc/event-bus';
import { Button } from './toolkit/button';

export interface WindowDefinition {
  id: string;
  title: string;
  content: HTMLElement;
  width?: number;
  height?: number;
  onClose?: () => void;
}

export class WindowRenderer {
  constructor(private events: EventBus) {}

  init() {
    this.events.on('ui:render:window', win => {
      this.renderWindow(win);
    });

    this.events.on('ui:render:window:focus', ({ id }) => {
      const el = document.getElementById(id);
      if (el) el.style.zIndex = String(Date.now());
    });

    this.events.on('ui:render:window:destroy', ({ id }) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
  }

  renderWindow(win: WindowDefinition) {
    const wrapper = document.createElement('div');
    wrapper.id = win.id;
    wrapper.className = 'window';
    wrapper.style.position = 'absolute';
    wrapper.style.top = '50px';
    wrapper.style.left = '50px';
    wrapper.style.width = `${win.width}px`;
    wrapper.style.height = `${win.height}px`;
    wrapper.style.background = '#1a1a1a';
    wrapper.style.border = '1px solid #444';
    wrapper.style.borderRadius = '6px';
    wrapper.style.color = 'white';
    wrapper.style.padding = '1px';
    wrapper.style.boxSizing = 'border-box';
    wrapper.style.overflow = 'hidden';

    const titleBar = document.createElement('div');
    titleBar.className = 'title-bar';
    titleBar.innerText = win.title;
    titleBar.style.background = '#333';
    titleBar.style.cursor = 'move';
    titleBar.style.padding = '2px 4px';
    titleBar.style.display = 'flex';
    titleBar.style.justifyContent = 'space-between';
    titleBar.style.alignItems = 'center';
    titleBar.style.overflow = 'hidden';
    titleBar.style.userSelect = 'none';

    // IPC focus
    wrapper.addEventListener('pointerdown', () => {
      this.events.emit('ui:window:focus', { id: win.id }, 'ui');
    });

    const content = document.createElement('div');
    content.className = 'content';
    content.style.padding = '4px';
    content.appendChild(win.content);

    const close = document.createElement('button');
    close.innerText = '×';
    close.onclick = () => {
      this.events.emit('ui:window:close', { id: win.id }, 'ui');
    };

    titleBar.appendChild(close);
    wrapper.append(titleBar, content);
    document.body.append(wrapper);
  }
}
