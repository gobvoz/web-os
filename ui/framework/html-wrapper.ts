import { Component } from './component';

export class HtmlWrapper extends Component<{}> {
  private element: HTMLElement;

  constructor(el: HTMLElement) {
    super({});
    this.element = el;
  }

  render(): HTMLElement {
    return this.element;
  }
}
