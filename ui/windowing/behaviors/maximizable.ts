/**
 * Maximizable Behavior
 * Adds maximize/restore functionality to components
 */

export interface MaximizableOptions {
  onMaximize?: () => void;
  onRestore?: () => void;
  doubleClickToMaximize?: boolean;
}

export interface MaximizableComponent {
  el: HTMLElement;
}

interface SavedState {
  left: string;
  top: string;
  width: string;
  height: string;
}

/**
 * Applies maximizable behavior to a component
 * @example
 * const window = new Window(props);
 * maximizable({ doubleClickToMaximize: true })(window);
 */
export function maximizable(options: MaximizableOptions = {}) {
  const { onMaximize, onRestore, doubleClickToMaximize = true } = options;

  return function <T extends MaximizableComponent>(component: T): T {
    const target = component.el;
    let isMaximized = false;
    let savedState: SavedState | null = null;

    const maximize = () => {
      if (isMaximized) return;

      // Save current state
      savedState = {
        left: target.style.left || '0px',
        top: target.style.top || '0px',
        width: target.style.width || 'auto',
        height: target.style.height || 'auto',
      };

      // Maximize
      target.style.left = '0';
      target.style.top = '0';
      target.style.width = '100%';
      target.style.height = '100%';
      target.style.transition = 'all 0.2s ease';

      isMaximized = true;
      target.setAttribute('data-maximized', 'true');

      onMaximize?.();

      // Remove transition after animation
      setTimeout(() => {
        target.style.transition = '';
      }, 200);
    };

    const restore = () => {
      if (!isMaximized || !savedState) return;

      // Restore previous state
      target.style.left = savedState.left;
      target.style.top = savedState.top;
      target.style.width = savedState.width;
      target.style.height = savedState.height;
      target.style.transition = 'all 0.2s ease';

      isMaximized = false;
      target.removeAttribute('data-maximized');

      onRestore?.();

      // Remove transition after animation
      setTimeout(() => {
        target.style.transition = '';
      }, 200);
    };

    const toggle = () => {
      if (isMaximized) {
        restore();
      } else {
        maximize();
      }
    };

    // Add double-click to maximize on title bar
    if (doubleClickToMaximize) {
      const titleBar = target.querySelector('.title-bar') as HTMLElement;
      if (titleBar) {
        titleBar.addEventListener('dblclick', toggle);
      }
    }

    // Expose methods on component
    (
      component as unknown as {
        maximize: () => void;
        restore: () => void;
        toggleMaximize: () => void;
        isMaximized: () => boolean;
      }
    ).maximize = maximize;
    (component as unknown as { restore: () => void }).restore = restore;
    (component as unknown as { toggleMaximize: () => void }).toggleMaximize = toggle;
    (component as unknown as { isMaximized: () => boolean }).isMaximized = () => isMaximized;

    return component;
  };
}
