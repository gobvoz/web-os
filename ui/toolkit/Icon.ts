import { IconProps } from '../../sdk/types/ui-api';

export function Icon(props: IconProps): HTMLElement {
  const { src, size = 'md', alt } = props;

  const icon = document.createElement('img');
  icon.src = src;
  if (alt) icon.alt = alt;
  icon.className = `ui-icon ui-icon--${size}`;

  return icon;
}
