import { Component } from '../framework/component';
import { setEvent } from '../framework/dom';

interface PanelProps {
  title?: string;
  onClick?: () => void;
  style?: Partial<CSSStyleDeclaration>;
}

export class Panel extends Component<PanelProps> {
  private children: Component[] = [];

  addChild(child: Component) {
    this.children.push(child);
  }

  render(): HTMLElement {
    const panel = document.createElement('div');
    panel.style.border = '1px solid #444';
    panel.style.padding = '8px';
    panel.style.margin = '1px';
    panel.style.background = '#222';
    panel.style.color = 'white';

    Object.assign(panel.style, this.props.style);

    if (this.props.title) {
      const titleEl = document.createElement('div');
      titleEl.innerText = this.props.title;
      titleEl.style.fontWeight = 'bold';
      panel.appendChild(titleEl);
    }

    this.children.forEach(child => child.mount(panel));

    setEvent(panel, 'click', () => this.props.onClick?.());

    return panel;
  }
}
