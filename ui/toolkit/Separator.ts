import { SeparatorProps } from '../../sdk/types/ui-api';

export function Separator(props: SeparatorProps): HTMLElement {
  const { orientation = 'horizontal' } = props;

  const separator = document.createElement('div');
  separator.className = `ui-separator ui-separator--${orientation}`;

  return separator;
}
