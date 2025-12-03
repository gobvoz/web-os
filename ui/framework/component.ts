export class Component {
  render(): HTMLElement {
    const el = document.createElement('div');
    el.innerText = 'Component placeholder';
    return el;
  }
}
