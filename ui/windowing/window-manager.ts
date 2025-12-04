// TODO: deprecated, remove in future
import { Component } from '@ui/framework/component';
import { setEvent } from '@ui/framework/dom';
import { Button } from '@ui/toolkit/button';

interface WindowProps {
  title: string;
  width?: number;
  height?: number;
  onClose?: () => void;
}

export class WindowComponent extends Component<WindowProps> {
  private content?: HTMLElement;
  private element?: HTMLElement;

  render(): HTMLElement {
    if (this.element) return this.element;

    const win = document.createElement('div');
    this.element = win;

    win.style.position = 'absolute';
    win.style.top = '50px';
    win.style.left = '50px';
    win.style.width = `${this.props.width || 200}px`;
    win.style.height = `${this.props.height || 150}px`;
    win.style.background = '#1a1a1a';
    win.style.border = '1px solid #444';
    win.style.borderRadius = '6px';
    win.style.color = 'white';
    win.style.padding = '1px';
    win.style.boxSizing = 'border-box';

    const header = document.createElement('div');
    header.innerText = this.props.title;
    header.style.background = '#333';
    header.style.cursor = 'move';
    header.style.padding = '2px 4px';
    header.style.display = 'flex';
    header.style.justifyContent = 'space-between';
    header.style.alignItems = 'center';

    const closeBtn = new Button({
      label: 'X',
      onClick: this.props.onClose,
    }).render();

    header.appendChild(closeBtn);
    win.appendChild(header);

    this.content = document.createElement('div');
    this.content.style.padding = '4px';
    win.appendChild(this.content);

    // Drag’n’drop logic
    let offsetX = 0,
      offsetY = 0,
      dragging = false;

    setEvent(header, 'pointerdown', ev => {
      // if ((ev.target as HTMLElement).tagName === 'BUTTON') return;

      dragging = true;
      const e = ev as PointerEvent;
      offsetX = e.clientX - win.offsetLeft;
      offsetY = e.clientY - win.offsetTop;
      // Bring to front on drag
      if (win.parentElement) win.parentElement.appendChild(win);
    });

    setEvent(document, 'pointermove', ev => {
      if (!dragging) return;
      const e = ev as PointerEvent;
      win.style.left = e.clientX - offsetX + 'px';
      win.style.top = e.clientY - offsetY + 'px';
    });

    setEvent(document, 'pointerup', () => {
      dragging = false;
    });

    // Bring window to front on click anywhere inside
    setEvent(win, 'pointerdown', ev => {
      // if ((ev.target as HTMLElement).tagName === 'BUTTON') return;
      if (win.parentElement) win.parentElement.appendChild(win);
    });

    return win;
  }

  mountContent(child: Component) {
    if (this.content) child.mount(this.content);
  }
}

export class WindowManager {
  private container: HTMLElement;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  openWindow(props: WindowProps): WindowComponent {
    const win = new WindowComponent(props);
    win.mount(this.container);
    return win;
  }
}
