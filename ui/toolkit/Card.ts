import { CardProps } from '../../sdk/types/ui-api';

export function Card(props: CardProps): HTMLElement {
  const { children, padding = 'md', variant = 'default' } = props;

  const card = document.createElement('div');
  card.className = `ui-card ui-card--${variant} ui-card--padding-${padding}`;

  if (children) {
    if (Array.isArray(children)) {
      children.forEach(child => card.appendChild(child));
    } else {
      card.appendChild(children);
    }
  }

  return card;
}
