import { InputProps } from '../../sdk/types/ui-api';

export function Input(props: InputProps): HTMLInputElement {
  const {
    type = 'text',
    value = '',
    placeholder,
    disabled = false,
    fullWidth = false,
    onChange,
    onEnter,
  } = props;

  const input = document.createElement('input');
  input.type = type;
  input.value = value;
  if (placeholder) input.placeholder = placeholder;
  input.disabled = disabled;
  input.className = 'ui-input';

  if (fullWidth) {
    input.classList.add('ui-input--full-width');
  }

  if (onChange) {
    input.addEventListener('input', () => onChange(input.value));
  }

  if (onEnter) {
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        onEnter(input.value);
      }
    });
  }

  return input;
}
