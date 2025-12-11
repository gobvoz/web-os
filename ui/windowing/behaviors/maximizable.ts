/**
 * Maximizable Behavior
 * Adds maximize/restore functionality to components
 */

import type { WorkAreaBounds } from '@core/ui/work-area.service';

export interface MaximizableOptions {
  onMaximize?: () => void;
  onRestore?: () => void;
  doubleClickToMaximize?: boolean;
  getWorkArea?: () => WorkAreaBounds;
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
  const { onMaximize, onRestore, doubleClickToMaximize = true, getWorkArea } = options;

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

      // Get work area bounds (if provided)
      const workArea = getWorkArea?.();

      if (workArea) {
        // Maximize to work area (excluding taskbar, etc.)
        target.style.left = workArea.left + 'px';
        target.style.top = workArea.top + 'px';
        target.style.width = workArea.width + 'px';
        target.style.height = workArea.height + 'px';
      } else {
        // Fallback: maximize to full screen
        target.style.left = '0';
        target.style.top = '0';
        target.style.width = '100%';
        target.style.height = '100%';
      }

      target.style.transition = 'all 0.2s ease';

      isMaximized = true;
      target.setAttribute('data-maximized', 'true');

      onMaximize?.();

      // Remove transition after animation
      setTimeout(() => {
        target.style.transition = '';
      }, 200);
    };

    const restore = (skipPosition = false) => {
      if (!isMaximized || !savedState) return;

      // Restore previous state
      if (!skipPosition) {
        target.style.left = savedState.left;
        target.style.top = savedState.top;
      }
      target.style.width = savedState.width;
      target.style.height = savedState.height;
      target.style.transition = skipPosition ? '' : 'all 0.2s ease';

      isMaximized = false;
      target.removeAttribute('data-maximized');

      onRestore?.();

      // Remove transition after animation
      if (!skipPosition) {
        setTimeout(() => {
          target.style.transition = '';
        }, 200);
      }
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

    // Expose methods on component AND element
    const extendedComponent = component as unknown as {
      maximize: () => void;
      restore: (skipPosition?: boolean) => void;
      toggleMaximize: () => void;
      isMaximized: () => boolean;
    };

    extendedComponent.maximize = maximize;
    extendedComponent.restore = restore;
    extendedComponent.toggleMaximize = toggle;
    extendedComponent.isMaximized = () => isMaximized;

    // Also attach to target element for easy access from other behaviors
    const extendedElement = target as HTMLElement & {
      maximize: () => void;
      restore: (skipPosition?: boolean) => void;
      toggleMaximize: () => void;
      isMaximized: () => boolean;
    };

    extendedElement.maximize = maximize;
    extendedElement.restore = restore;
    extendedElement.toggleMaximize = toggle;
    extendedElement.isMaximized = () => isMaximized;

    return component;
  };
}
