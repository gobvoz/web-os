import { ContainerProps } from '../../sdk/types/ui-api';

export function Container(props: ContainerProps): HTMLElement {
  const { size = 'lg', centered = true, children } = props;

  const container = document.createElement('div');
  container.className = `ui-container ui-container--${size}`;

  if (centered) {
    container.classList.add('ui-container--centered');
  }

  if (children) {
    if (Array.isArray(children)) {
      children.forEach(child => container.appendChild(child));
    } else {
      container.appendChild(children);
    }
  }

  return container;
}
