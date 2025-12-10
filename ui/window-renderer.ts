import { EventBus } from '@core/ipc/event-bus';

export interface WindowDefinition {
  id: string;
  title: string;
  content: HTMLElement | string | Node;
  width?: number;
  height?: number;
  onClose?: () => void;
}

export class WindowRenderer {
  private events: EventBus;
  private root: HTMLElement;
  private zIndexCounter: number = 10;

  constructor(events: EventBus) {
    this.events = events;
    this.root = document.getElementById('root')!;
  }

  init() {
    this.events.on('ui:render:window:create', payload => this.renderWindow(payload));
    this.events.on('ui:render:window:destroy', payload => this.destroyWindow(payload));
    this.events.on('ui:render:window:focus', payload => this.focusWindow(payload));
    this.events.on('ui:render:window:update', payload => this.updateWindowContent(payload));
  }

  renderWindow(win: WindowDefinition) {
    const wrapper = document.createElement('div');
    wrapper.id = win.id;
    wrapper.className = 'window';

    this.zIndexCounter++;
    wrapper.style.zIndex = this.zIndexCounter.toString();

    if (win.width) wrapper.style.width = win.width + 'px';
    if (win.height) wrapper.style.height = win.height + 'px';

    const titleBar = document.createElement('div');
    titleBar.className = 'title-bar';
    titleBar.innerText = win.title;

    const content = document.createElement('div');
    content.className = 'content';

    // Only append if win.content is a valid Node
    if (win.content && win.content instanceof Node) {
      content.appendChild(win.content);
    } else if (typeof win.content === 'string' && win.content) {
      content.textContent = win.content;
    }

    const closeBtn = document.createElement('button');
    closeBtn.className = 'close-btn';

    titleBar.appendChild(closeBtn);
    wrapper.append(titleBar, content);
    this.root.appendChild(wrapper);

    // TODO: rewrite with dom events (./framework/dem.ts)
    // IPC
    closeBtn.onclick = evt => {
      evt.stopPropagation();
      this.events.emit('ui:window:destroy', { id: win.id }, 'ui');
    };
    closeBtn.onpointerdown = evt => {
      evt.stopPropagation();
    };
    wrapper.addEventListener('pointerdown', () => {
      this.events.emit('ui:window:focus', { id: win.id }, 'ui');
    });
    titleBar.onpointerdown = e => this.initDrag(e, wrapper);
  }

  focusWindow(payload: { id: string }) {
    const win = document.getElementById(payload.id);

    if (win) {
      this.zIndexCounter++;
      win.style.zIndex = this.zIndexCounter.toString();
    }
  }

  destroyWindow(payload: { id: string }) {
    const win = document.getElementById(payload.id);

    if (win) win.remove();
  }

  updateWindowContent({ id, content }: WindowDefinition) {
    const win = document.getElementById(id);

    if (!win) return;

    const contentEl = win.querySelector('.content');

    if (contentEl) {
      contentEl.innerHTML = '';

      // Only append if content is a valid Node
      if (content && content instanceof Node) {
        contentEl.appendChild(content);
      } else if (typeof content === 'string' && content) {
        contentEl.textContent = content;
      }
    }
  }

  initDrag(e: PointerEvent, el: HTMLElement) {
    const startX = e.clientX - el.offsetLeft;
    const startY = e.clientY - el.offsetTop;

    const move = (ev: PointerEvent) => {
      el.style.left = ev.clientX - startX + 'px';
      el.style.top = ev.clientY - startY + 'px';
    };

    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
    };

    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  }
}
