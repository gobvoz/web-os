/**
 * Draggable Behavior
 * Makes any component draggable by its handle element
 */

export interface DraggableOptions {
  handle?: string; // CSS selector for drag handle (default: '.title-bar')
  constrainToParent?: boolean;
  onDragStart?: (e: PointerEvent) => void;
  onDrag?: (e: PointerEvent, position: { x: number; y: number }) => void;
  onDragEnd?: (e: PointerEvent) => void;
}

export interface DraggableComponent {
  el: HTMLElement;
}

/**
 * Applies draggable behavior to a component
 * @example
 * const window = new Window(props);
 * draggable({ handle: '.title-bar' })(window);
 */
export function draggable(options: DraggableOptions = {}) {
  const {
    handle = '.title-bar',
    constrainToParent = false,
    onDragStart,
    onDrag,
    onDragEnd,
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

    const onPointerDown = (e: PointerEvent) => {
      // Ignore if clicking on buttons or other interactive elements
      const targetEl = e.target as HTMLElement;
      if (targetEl.tagName === 'BUTTON' || targetEl.tagName === 'INPUT') {
        return;
      }

      // Check if window is maximized - we'll restore it on first move
      wasMaximized = target.getAttribute('data-maximized') === 'true';

      if (wasMaximized) {
        // Calculate where the click happened relative to the window
        const maxRect = target.getBoundingClientRect();
        clickOffsetX = e.clientX - maxRect.left;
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

      // Constrain to parent bounds if enabled
      if (constrainToParent && target.parentElement) {
        const parent = target.parentElement.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();

        newLeft = Math.max(0, Math.min(newLeft, parent.width - targetRect.width));
        newTop = Math.max(0, Math.min(newTop, parent.height - targetRect.height));
      }

      target.style.left = newLeft + 'px';
      target.style.top = newTop + 'px';

      onDrag?.(e, { x: newLeft, y: newTop });
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;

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
