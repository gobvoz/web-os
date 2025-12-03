import { Signal } from './reactive';

export abstract class Component<Props = {}> {
  props: Props;
  private el?: HTMLElement;

  constructor(props: Props) {
    this.props = props;
  }

  abstract render(): HTMLElement;

  mount(container: HTMLElement) {
    this.el = this.render();
    container.appendChild(this.el);
  }

  unmount() {
    this.el?.remove();
  }
}
