import type { AppAPI } from '@sdk/types/app-api';
import './styles.css';

export default function (api: AppAPI) {
  let display = '0';
  let previousValue = 0;
  let operator: string | null = null;
  let shouldResetDisplay = false;
  let lastOperand = 0; // Сохраняем последний операнд для повторного нажатия "="
  let lastOperator: string | null = null; // Сохраняем последний оператор

  function updateDisplay() {
    // Уменьшаем шрифт для длинных чисел ДО обновления текста
    displayElement.classList.remove('calculator__display--small', 'calculator__display--tiny');

    if (display.length > 17) {
      displayElement.classList.add('calculator__display--x-tiny');
    } else if (display.length > 13) {
      displayElement.classList.add('calculator__display--tiny');
    } else if (display.length > 10) {
      displayElement.classList.add('calculator__display--small');
    }

    displayElement.textContent = display;
  }

  function handleNumber(num: string) {
    if (shouldResetDisplay || display === '0') {
      display = num;
      shouldResetDisplay = false;
    } else {
      // Ограничиваем ввод до 21 символа
      if (display.length >= 21) {
        return;
      }
      display += num;
    }
    updateDisplay();
  }

  function handleOperator(op: string) {
    if (operator && !shouldResetDisplay) {
      calculate();
    }
    previousValue = parseFloat(display);
    operator = op;
    shouldResetDisplay = true;
  }

  function calculate() {
    const currentValue = parseFloat(display);
    let result = 0;

    // Если нажали "=" повторно - используем сохраненный операнд и оператор
    const operatorToUse = operator || lastOperator;
    const operandToUse = operator ? currentValue : lastOperand;

    switch (operatorToUse) {
      case '+':
        result = (operator ? previousValue : parseFloat(display)) + operandToUse;
        break;
      case '-':
        result = (operator ? previousValue : parseFloat(display)) - operandToUse;
        break;
      case '×':
        result = (operator ? previousValue : parseFloat(display)) * operandToUse;
        break;
      case '÷':
        result =
          operandToUse !== 0 ? (operator ? previousValue : parseFloat(display)) / operandToUse : 0;
        break;
      default:
        return;
    }

    // Сохраняем для следующего нажатия "="
    if (operator) {
      lastOperand = operandToUse;
      lastOperator = operator;
    }

    display = result.toString();
    operator = null;
    shouldResetDisplay = true;
    updateDisplay();
  }

  function clear() {
    display = '0';
    previousValue = 0;
    operator = null;
    shouldResetDisplay = false;
    updateDisplay();
  }

  function backspace() {
    if (display.length > 1) {
      display = display.slice(0, -1);
    } else {
      display = '0';
    }
    updateDisplay();
  }

  function handleDecimal() {
    if (!display.includes('.')) {
      display += '.';
      updateDisplay();
    }
  }

  function toggleSign() {
    if (display === '0') {
      return;
    }
    if (display.startsWith('-')) {
      display = display.slice(1);
    } else {
      display = '-' + display;
    }
    updateDisplay();
  }

  function handlePercent() {
    const currentValue = parseFloat(display);
    display = (currentValue / 100).toString();
    updateDisplay();
  }

  // Create button helper
  function btn(
    label: string,
    onClick: () => void,
    variant: 'primary' | 'secondary' | 'danger' = 'secondary',
  ) {
    const button = api.ui.Button({
      label,
      variant,
      onClick,
      size: 'lg',
      fullWidth: true,
    });
    button.classList.add('calculator__button');
    return button;
  }

  // Display using Card component
  const displayElement = api.ui.Card({
    variant: 'default',
    padding: 'md',
  });
  displayElement.classList.add('calculator__display');
  displayElement.textContent = display;

  // Keyboard handler
  function handleKeyboard(e: KeyboardEvent) {
    const key = e.key;

    // Numbers
    if (key >= '0' && key <= '9') {
      e.preventDefault();
      handleNumber(key);
    }
    // Operators
    else if (key === '+') {
      e.preventDefault();
      handleOperator('+');
    } else if (key === '-') {
      e.preventDefault();
      handleOperator('-');
    } else if (key === '*' || key === 'x' || key === 'X') {
      e.preventDefault();
      handleOperator('×');
    } else if (key === '/') {
      e.preventDefault();
      handleOperator('÷');
    }
    // Actions
    else if (key === 'Enter' || key === '=') {
      e.preventDefault();
      calculate();
    } else if (key === 'Escape' || key === 'c' || key === 'C') {
      e.preventDefault();
      clear();
    } else if (key === 'Backspace' || key === 'Delete') {
      e.preventDefault();
      backspace();
    } else if (key === '.' || key === ',') {
      e.preventDefault();
      handleDecimal();
    } else if (key === '%') {
      e.preventDefault();
      handlePercent();
    }
  }

  // Add keyboard listener
  document.addEventListener('keydown', handleKeyboard);

  // Button rows using Stack
  const row1 = api.ui.Stack({
    direction: 'horizontal',
    gap: 'xs',
    children: [
      btn('%', handlePercent),
      btn('C', clear),
      btn('⌫', backspace),
      btn('÷', () => handleOperator('÷'), 'primary'),
    ],
  });

  const row2 = api.ui.Stack({
    direction: 'horizontal',
    gap: 'xs',
    children: [
      btn('7', () => handleNumber('7')),
      btn('8', () => handleNumber('8')),
      btn('9', () => handleNumber('9')),
      btn('×', () => handleOperator('×'), 'primary'),
    ],
  });

  const row3 = api.ui.Stack({
    direction: 'horizontal',
    gap: 'xs',
    children: [
      btn('4', () => handleNumber('4')),
      btn('5', () => handleNumber('5')),
      btn('6', () => handleNumber('6')),
      btn('-', () => handleOperator('-'), 'primary'),
    ],
  });

  const row4 = api.ui.Stack({
    direction: 'horizontal',
    gap: 'xs',
    children: [
      btn('1', () => handleNumber('1')),
      btn('2', () => handleNumber('2')),
      btn('3', () => handleNumber('3')),
      btn('+', () => handleOperator('+'), 'primary'),
    ],
  });

  const row5 = api.ui.Stack({
    direction: 'horizontal',
    gap: 'xs',
    children: [
      btn('±', toggleSign),
      btn('0', () => handleNumber('0')),
      btn('.', handleDecimal),
      btn('=', calculate, 'primary'),
    ],
  });

  // Main container using Stack
  const calculator = api.ui.Stack({
    direction: 'vertical',
    gap: 'xs',
    children: [displayElement, row1, row2, row3, row4, row5],
  });
  calculator.classList.add('calculator');

  const win = api.ui.openWindow({
    title: 'Calculator',
    content: calculator,
    width: 370,
    height: 460,
    resizable: false,
    maximizable: false,
  });

  // Cleanup keyboard listener when window closes
  // Watch window state for closure
  const unsubscribe = win.state.subscribe(state => {
    if (!state || state.closed) {
      document.removeEventListener('keydown', handleKeyboard);
      unsubscribe();
    }
  });
}
