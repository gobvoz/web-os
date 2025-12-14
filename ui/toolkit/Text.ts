import { TextProps } from '../../sdk/types/ui-api';

export function Text(props: TextProps): HTMLElement {
  const { children, size = 'md', weight = 'normal', variant = 'primary' } = props;

  const text = document.createElement('span');
  text.textContent = children || '';
  text.className = `ui-text ui-text--${size} ui-text--${weight} ui-text--${variant}`;

  return text;
}
