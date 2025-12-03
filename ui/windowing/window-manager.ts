import { Component } from '../framework/component';
import { setEvent } from '../framework/dom';

interface WindowProps {
  title: string;
  width?: number;
  height?: number;
  onClose?: () => void;
}

export class WindowComponent extends Component<WindowProps> {
  private content?: HTMLElement;

  render(): HTMLElement {
    const win = document.createElement('div');
    win.style.position = 'absolute';
    win.style.top = '50px';
    win.style.left = '50px';
    win.style.width = `${this.props.width || 200}px`;
    win.style.height = `${this.props.height || 150}px`;
    win.style.background = '#333';
    win.style.border = '2px solid #555';
    win.style.color = 'white';
    win.style.padding = '4px';
    win.style.boxSizing = 'border-box';

    const header = document.createElement('div');
    header.innerText = this.props.title;
    header.style.background = '#555';
    header.style.cursor = 'move';
    header.style.padding = '2px 4px';

    const closeBtn = document.createElement('button');
    closeBtn.innerText = 'X';
    closeBtn.style.float = 'right';

    setEvent(closeBtn, 'click', () => this.props.onClose?.());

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
      dragging = true;
      const e = ev as PointerEvent;
      offsetX = e.clientX - win.offsetLeft;
      offsetY = e.clientY - win.offsetTop;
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
