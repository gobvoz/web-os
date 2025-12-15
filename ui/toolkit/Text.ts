import { TextProps } from '../../sdk/types/ui-api';

export function Text(props: TextProps): HTMLElement {
  const { children, size = 'md', align = 'left', weight = 'normal', variant = 'primary' } = props;

  const text = document.createElement('span');
  text.textContent = children || '';
  text.className = `ui-text ui-text--${size} ui-text--${weight} ui-text--${variant}`;
  text.style.textAlign = align;
  return text;
}
