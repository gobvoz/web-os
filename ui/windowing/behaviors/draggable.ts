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

    const onPointerDown = (e: PointerEvent) => {
      // Ignore if clicking on buttons or other interactive elements
      const targetEl = e.target as HTMLElement;
      if (targetEl.tagName === 'BUTTON' || targetEl.tagName === 'INPUT') {
        return;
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

      handleElement.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none'; // Prevent text selection

      onDragStart?.(e);

      document.addEventListener('pointermove', onPointerMove);
      document.addEventListener('pointerup', onPointerUp);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;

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
      handleElement.style.cursor = 'grab';
      document.body.style.userSelect = '';

      onDragEnd?.(e);

      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);
    };

    handleElement.style.cursor = 'grab';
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
