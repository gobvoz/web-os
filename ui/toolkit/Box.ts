import { BoxProps } from '../../sdk/types/ui-api';

export function Box(props: BoxProps): HTMLElement {
  const { children } = props;

  const box = document.createElement('div');
  box.className = 'ui-box';

  if (children) {
    if (Array.isArray(children)) {
      children.forEach(child => box.appendChild(child));
    } else {
      box.appendChild(children);
    }
  }

  return box;
}
