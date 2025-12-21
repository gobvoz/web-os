import { ButtonProps } from '../../sdk/types/ui-api';

export function Button(props: ButtonProps): HTMLButtonElement {
  const {
    label,
    variant = 'secondary',
    size = 'md',
    disabled = false,
    fullWidth = false,
    onClick,
  } = props;

  const button = document.createElement('button');
  button.textContent = label || '';
  button.disabled = disabled;
  button.className = `ui-button ui-button--${variant} ui-button--${size}`;

  if (fullWidth) {
    button.classList.add('ui-button--full-width');
  }

  if (onClick) {
    button.addEventListener('click', onClick);
  }

  return button;
}
