/**
 * Draggable Behavior
 * Makes any component draggable by its handle element
 */

export interface DraggableOptions {
  handle?: string; // CSS selector for drag handle (default: '.ui-window__title-bar')
  constrainToParent?: boolean;
  onDragStart?: (e: PointerEvent) => void;
  onDrag?: (e: PointerEvent, position: { x: number; y: number }) => void;
  onDragEnd?: (e: PointerEvent) => void;
  allowSnapResize?: boolean; // Allow left/right snap (requires resizable window)
  snapHelpers?: {
    getSnapZone: (x: number, y: number) => 'top' | 'left' | 'right' | null;
    showSnapPreview: (zone: 'top' | 'left' | 'right') => void;
    hideSnapPreview: () => void;
    getWorkArea: () => { left: number; top: number; width: number; height: number };
  };
}

export interface DraggableComponent {
  el: HTMLElement;
}

/**
 * Applies draggable behavior to a component
 * @example
 * const window = new Window(props);
 * draggable({ handle: '.ui-window__title-bar' })(window);
 */
export function draggable(options: DraggableOptions = {}) {
  const {
    handle = '.ui-window__title-bar',
    constrainToParent = false,
    onDragStart,
    onDrag,
    onDragEnd,
    snapHelpers,
    allowSnapResize = true,
  } = options;

  return function <T extends DraggableComponent>(component: T): T {
    const target = component.el;
    const handleElement = target.querySelector(handle) as HTMLElement;

    if (!handleElement) {
      console.warn(`Draggable: handle "${handle}" not found in component`);
      return component;
    }

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;
    let hasMoved = false; // Track if actual movement happened
    let wasMaximized = false; // Track if window was maximized on pointerdown
    let clickOffsetX = 0; // Where user clicked in the maximized window
    let wasSnapped: 'left' | 'right' | null = null;
    let savedSize: { width: number; height: number } | null = null;

    const onPointerDown = (e: PointerEvent) => {
      // Ignore if clicking on buttons or other interactive elements
      const targetEl = e.target as HTMLElement;
      if (targetEl.tagName === 'BUTTON' || targetEl.tagName === 'INPUT') {
        return;
      }

      // Check if window is maximized - we'll restore it on first move
      wasMaximized = target.getAttribute('data-maximized') === 'true';

      // Check if window is snapped
      const snappedAttr = target.getAttribute('data-snapped');
      wasSnapped = snappedAttr === 'left' || snappedAttr === 'right' ? snappedAttr : null;

      if (wasMaximized) {
        // Calculate where the click happened relative to the window
        const maxRect = target.getBoundingClientRect();
        clickOffsetX = e.clientX - maxRect.left;
      }

      if (wasSnapped && !savedSize) {
        // Save current size before unsnapping
        const rect = target.getBoundingClientRect();
        savedSize = { width: rect.width, height: rect.height };
      }

      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;

      // Get current position
      const rect = target.getBoundingClientRect();
      initialLeft = rect.left;
      initialTop = rect.top;

      // Ensure element is positioned absolutely
      if (getComputedStyle(target).position === 'static') {
        target.style.position = 'absolute';
      }

      target.style.left = initialLeft + 'px';
      target.style.top = initialTop + 'px';

      document.body.style.userSelect = 'none'; // Prevent text selection

      onDragStart?.(e);

      document.addEventListener('pointermove', onPointerMove);
      document.addEventListener('pointerup', onPointerUp);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;

      // Unsnap window on first move
      if (wasSnapped && !hasMoved) {
        target.removeAttribute('data-snapped');

        // Restore saved size or use default
        if (savedSize) {
          target.style.width = savedSize.width + 'px';
          target.style.height = savedSize.height + 'px';
        } else {
          target.style.width = '400px';
          target.style.height = '300px';
        }

        // Position under cursor
        const rect = target.getBoundingClientRect();
        const newLeft = e.clientX - rect.width / 2;
        const newTop = e.clientY - 15;

        target.style.left = newLeft + 'px';
        target.style.top = newTop + 'px';

        initialLeft = newLeft;
        initialTop = newTop;
        startX = e.clientX;
        startY = e.clientY;

        wasSnapped = null;
      }

      // Restore maximized window on first move
      if (wasMaximized && !hasMoved) {
        const componentWithRestore = target as HTMLElement & {
          restore?: (skipPosition?: boolean) => void;
        };
        if (typeof componentWithRestore.restore === 'function') {
          // Restore without animating position (we'll set it manually)
          componentWithRestore.restore(true);

          // Get the restored window size
          const rect = target.getBoundingClientRect();

          // Position window so cursor stays at the same relative position
          const clickRatio = clickOffsetX / window.innerWidth;
          const newLeft = e.clientX - rect.width * clickRatio;
          const newTop = e.clientY - 15; // Small offset from cursor

          target.style.left = newLeft + 'px';
          target.style.top = newTop + 'px';

          // Update initial position for drag calculation
          initialLeft = newLeft;
          initialTop = newTop;
          startX = e.clientX;
          startY = e.clientY;

          wasMaximized = false; // Clear flag
        }
      }

      // Set cursor on first move
      if (!hasMoved) {
        hasMoved = true;
        handleElement.style.cursor = 'move';
      }

      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      let newLeft = initialLeft + deltaX;
      let newTop = initialTop + deltaY;

      // Constrain to keep title bar visible and accessible
      const targetRect = target.getBoundingClientRect();
      const minVisibleWidth = 100; // Minimum width of window that must stay visible

      // Get work area bounds (screen minus taskbar)
      const workArea = snapHelpers?.getWorkArea() || {
        left: 0,
        top: 0,
        width: window.innerWidth,
        height: window.innerHeight,
      };

      // Constrain horizontally: keep at least minVisibleWidth visible
      const maxLeft = workArea.left + workArea.width - minVisibleWidth;
      const minLeft = workArea.left - (targetRect.width - minVisibleWidth);
      newLeft = Math.max(minLeft, Math.min(newLeft, maxLeft));

      // Constrain vertically: title bar must stay visible, can't go below work area
      newTop = Math.max(workArea.top, Math.min(newTop, workArea.top + workArea.height - 28)); // 28 = title bar height

      // Constrain to parent bounds if enabled (legacy feature)
      if (constrainToParent && target.parentElement) {
        const parent = target.parentElement.getBoundingClientRect();

        newLeft = Math.max(0, Math.min(newLeft, parent.width - targetRect.width));
        newTop = Math.max(0, Math.min(newTop, parent.height - targetRect.height));
      }

      target.style.left = newLeft + 'px';
      target.style.top = newTop + 'px';

      // Check for snap zones if helpers provided
      if (snapHelpers) {
        currentSnapZone = snapHelpers.getSnapZone(e.clientX, e.clientY);

        // Filter out left/right snap if window is not resizable
        if (!allowSnapResize && (currentSnapZone === 'left' || currentSnapZone === 'right')) {
          currentSnapZone = null;
        }

        if (currentSnapZone) {
          snapHelpers.showSnapPreview(currentSnapZone);
        } else {
          snapHelpers.hideSnapPreview();
        }
      }

      onDrag?.(e, { x: newLeft, y: newTop });
    };

    let currentSnapZone: 'top' | 'left' | 'right' | null = null;

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;

      // Apply snap if in snap zone
      if (snapHelpers && currentSnapZone) {
        const workArea = snapHelpers.getWorkArea();

        switch (currentSnapZone) {
          case 'top': {
            // Maximize window
            const componentWithMaximize = target as HTMLElement & {
              maximize?: () => void;
            };
            if (typeof componentWithMaximize.maximize === 'function') {
              componentWithMaximize.maximize();
            }
            break;
          }
          case 'left':
            // Snap to left half
            target.style.left = workArea.left + 'px';
            target.style.top = workArea.top + 'px';
            target.style.width = workArea.width / 2 + 'px';
            target.style.height = workArea.height + 'px';
            target.setAttribute('data-snapped', 'left');
            break;
          case 'right':
            // Snap to right half
            target.style.left = workArea.left + workArea.width / 2 + 'px';
            target.style.top = workArea.top + 'px';
            target.style.width = workArea.width / 2 + 'px';
            target.style.height = workArea.height + 'px';
            target.setAttribute('data-snapped', 'right');
            break;
        }

        snapHelpers.hideSnapPreview();
        currentSnapZone = null;
      }

      isDragging = false;
      hasMoved = false; // Reset for next drag
      wasMaximized = false; // Reset maximize flag
      handleElement.style.cursor = '';
      document.body.style.userSelect = '';

      onDragEnd?.(e);

      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);
    };

    handleElement.addEventListener('pointerdown', onPointerDown);

    // Store cleanup function on component for later removal if needed
    (component as unknown as { _draggableCleanup: () => void })._draggableCleanup = () => {
      handleElement.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);
    };

    return component;
  };
}
