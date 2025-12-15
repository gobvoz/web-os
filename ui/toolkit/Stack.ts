import { StackProps } from '../../sdk/types/ui-api';

export function Stack(props: StackProps): HTMLElement {
  const { direction = 'vertical', gap, align, justify, wrap = false, children = [] } = props;

  const stack = document.createElement('div');
  stack.className = `ui-stack ui-stack--${direction}`;

  if (gap) stack.classList.add(`ui-stack--gap-${gap}`);
  if (align) stack.classList.add(`ui-stack--align-${align}`);
  if (justify) stack.classList.add(`ui-stack--justify-${justify}`);
  if (wrap) stack.classList.add('ui-stack--wrap');

  children.forEach(child => stack.appendChild(child));

  return stack;
}
