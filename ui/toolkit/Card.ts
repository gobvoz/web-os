import { CardProps } from '../../sdk/types/ui-api';

export function Card(props: CardProps): HTMLElement {
  const { children, padding = 'md', variant = 'default', width, height } = props;

  const card = document.createElement('div');
  card.className = `ui-card ui-card--${variant} ui-card--padding-${padding}`;
  if (width) card.style.width = typeof width === 'number' ? `${width}px` : width;
  if (height) card.style.height = typeof height === 'number' ? `${height}px` : height;

  if (children) {
    if (Array.isArray(children)) {
      children.forEach(child => card.appendChild(child));
    } else {
      card.appendChild(children);
    }
  }

  return card;
}
