import { Component } from '../framework/component';
import { setEvent } from '../framework/dom';

interface ButtonProps {
  label: string;
  onClick?: () => void;
}

export class Button extends Component<ButtonProps> {
  render(): HTMLElement {
    const btn = document.createElement('button');
    btn.innerText = this.props.label;

    setEvent(btn, 'click', ev => this.props.onClick?.());

    return btn;
  }
}
