/**
 * Resizable Behavior
 * Makes any component resizable from corners and edges
 */

export interface ResizableOptions {
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  handles?: ('n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw')[];
  boundaryConstraints?: () => { top: number; left: number; width: number; height: number };
  onResizeStart?: (e: PointerEvent) => void;
  onResize?: (e: PointerEvent, size: { width: number; height: number }) => void;
  onResizeEnd?: (e: PointerEvent) => void;
}

export interface ResizableComponent {
  el: HTMLElement;
}

/**
 * Applies resizable behavior to a component
 * @example
 * const window = new Window(props);
 * resizable({ minWidth: 200, minHeight: 150 })(window);
 */
export function resizable(options: ResizableOptions = {}) {
  const {
    minWidth = 200,
    minHeight = 150,
    maxWidth,
    maxHeight,
    handles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'], // All 8 resize handles
    boundaryConstraints,
    onResizeStart,
    onResize,
    onResizeEnd,
  } = options;

  return function <T extends ResizableComponent>(component: T): T {
    const target = component.el;

    // Ensure element has position and dimensions
    if (getComputedStyle(target).position === 'static') {
      target.style.position = 'absolute';
    }

    let isResizing = false;
    let startX = 0;
    let startY = 0;
    let startWidth = 0;
    let startHeight = 0;
    let startLeft = 0;
    let startTop = 0;
    let currentHandle = '';

    // Create resize handles
    handles.forEach(position => {
      const handle = createResizeHandle(position);
      target.appendChild(handle);

      handle.addEventListener('pointerdown', (e: PointerEvent) => {
        e.stopPropagation(); // Don't trigger drag
        isResizing = true;
        currentHandle = position;
        startX = e.clientX;
        startY = e.clientY;

        // If window is maximized, unmaximize it but keep current size
        if (target.hasAttribute('data-maximized')) {
          target.removeAttribute('data-maximized');
          // Save current size/position as "restored" state for future maximize
          // This way next maximize will know where to restore to
          target.dataset.restoredLeft = target.style.left;
          target.dataset.restoredTop = target.style.top;
          target.dataset.restoredWidth = target.style.width;
          target.dataset.restoredHeight = target.style.height;
        }

        const rect = target.getBoundingClientRect();
        startWidth = rect.width;
        startHeight = rect.height;
        startLeft = rect.left;
        startTop = rect.top;

        document.body.style.userSelect = 'none';
        onResizeStart?.(e);

        document.addEventListener('pointermove', onPointerMove);
        document.addEventListener('pointerup', onPointerUp);
      });
    });

    const onPointerMove = (e: PointerEvent) => {
      if (!isResizing) return;

      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      let newWidth = startWidth;
      let newHeight = startHeight;
      let newLeft = startLeft;
      let newTop = startTop;

      // Calculate new dimensions based on handle position
      if (currentHandle.includes('e')) {
        newWidth = startWidth + deltaX;
      }
      if (currentHandle.includes('w')) {
        newWidth = startWidth - deltaX;
        newLeft = startLeft + (startWidth - newWidth);
      }
      if (currentHandle.includes('s')) {
        newHeight = startHeight + deltaY;
      }
      if (currentHandle.includes('n')) {
        newHeight = startHeight - deltaY;
        newTop = startTop + (startHeight - newHeight);
      }

      // Apply size constraints FIRST
      newWidth = Math.max(minWidth, maxWidth ? Math.min(newWidth, maxWidth) : newWidth);
      newHeight = Math.max(minHeight, maxHeight ? Math.min(newHeight, maxHeight) : newHeight);

      // Recalculate position after size constraints
      if (currentHandle.includes('w')) {
        newLeft = startLeft + (startWidth - newWidth);
      }
      if (currentHandle.includes('n')) {
        newTop = startTop + (startHeight - newHeight);
      }

      // Apply boundary constraints to prevent window from escaping screen
      if (boundaryConstraints) {
        const boundary = boundaryConstraints();
        const minVisibleWidth = 100; // Minimum visible width

        // Ensure at least 100px of window width is visible
        const maxLeft = boundary.left + boundary.width - minVisibleWidth;
        const minLeft = boundary.left - newWidth + minVisibleWidth;

        newLeft = Math.max(minLeft, Math.min(newLeft, maxLeft));

        // Ensure title bar stays within top boundary
        newTop = Math.max(boundary.top, newTop);

        // Ensure window doesn't go below bottom boundary
        newTop = Math.min(newTop, boundary.top + boundary.height - 28); // 28px for title bar
      }

      // Apply new position and dimensions
      target.style.left = newLeft + 'px';
      target.style.top = newTop + 'px';
      target.style.width = newWidth + 'px';
      target.style.height = newHeight + 'px';

      onResize?.(e, { width: newWidth, height: newHeight });
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isResizing) return;

      isResizing = false;
      currentHandle = '';
      document.body.style.userSelect = '';

      onResizeEnd?.(e);

      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);
    };

    return component;
  };
}

/**
 * Creates a resize handle element for a specific position
 */
function createResizeHandle(position: string): HTMLElement {
  const handle = document.createElement('div');
  handle.className = `ui-window__resize-handle ui-window__resize-handle--${position}`;
  handle.style.position = 'absolute';
  handle.style.zIndex = '1000';

  // Define handle size and hitbox
  const size = 8;
  const hitbox = 12; // Larger hitbox for easier grabbing

  // Position and cursor based on handle location
  const styles: Record<string, Partial<CSSStyleDeclaration>> = {
    n: {
      top: `-${hitbox / 2}px`,
      left: '0',
      right: '0',
      height: `${hitbox}px`,
      cursor: 'ns-resize',
    },
    s: {
      bottom: `-${hitbox / 2}px`,
      left: '0',
      right: '0',
      height: `${hitbox}px`,
      cursor: 'ns-resize',
    },
    e: {
      top: '0',
      right: `-${hitbox / 2}px`,
      bottom: '0',
      width: `${hitbox}px`,
      cursor: 'ew-resize',
    },
    w: {
      top: '0',
      left: `-${hitbox / 2}px`,
      bottom: '0',
      width: `${hitbox}px`,
      cursor: 'ew-resize',
    },
    ne: {
      top: `-${hitbox / 2}px`,
      right: `-${hitbox / 2}px`,
      width: `${hitbox}px`,
      height: `${hitbox}px`,
      cursor: 'nesw-resize',
    },
    nw: {
      top: `-${hitbox / 2}px`,
      left: `-${hitbox / 2}px`,
      width: `${hitbox}px`,
      height: `${hitbox}px`,
      cursor: 'nwse-resize',
    },
    se: {
      bottom: `-${hitbox / 2}px`,
      right: `-${hitbox / 2}px`,
      width: `${hitbox}px`,
      height: `${hitbox}px`,
      cursor: 'nwse-resize',
    },
    sw: {
      bottom: `-${hitbox / 2}px`,
      left: `-${hitbox / 2}px`,
      width: `${hitbox}px`,
      height: `${hitbox}px`,
      cursor: 'nesw-resize',
    },
  };

  Object.assign(handle.style, styles[position]);

  // Add visual indicator (small square in corner)
  if (['ne', 'nw', 'se', 'sw'].includes(position)) {
    const indicator = document.createElement('div');
    indicator.style.position = 'absolute';
    indicator.style.width = `${size}px`;
    indicator.style.height = `${size}px`;
    indicator.style.background = 'rgba(255, 255, 255, 0.3)';
    indicator.style.border = '1px solid rgba(255, 255, 255, 0.5)';
    indicator.style.borderRadius = '2px';
    indicator.style.top = '50%';
    indicator.style.left = '50%';
    indicator.style.transform = 'translate(-50%, -50%)';
    indicator.style.pointerEvents = 'none';
    handle.appendChild(indicator);
  }

  return handle;
}
