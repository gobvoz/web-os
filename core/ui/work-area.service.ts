/**
 * WorkArea Service
 * Manages the available screen area for windows (excluding taskbar, panels, etc.)
 */

export interface WorkAreaBounds {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export class WorkAreaService {
  private bounds: WorkAreaBounds = {
    top: 0,
    left: 0,
    right: window.innerWidth,
    bottom: window.innerHeight,
    width: window.innerWidth,
    height: window.innerHeight,
  };

  private reservedAreas: Map<
    string,
    { top?: number; left?: number; right?: number; bottom?: number }
  > = new Map();

  constructor() {
    // Update on window resize
    window.addEventListener('resize', () => this.recalculate());
  }

  /**
   * Register a reserved area (taskbar, panel, etc.)
   * @param id - Unique identifier for the area
   * @param area - Reserved pixels from each edge
   */
  registerReservedArea(
    id: string,
    area: { top?: number; left?: number; right?: number; bottom?: number },
  ) {
    this.reservedAreas.set(id, area);
    this.recalculate();
  }

  /**
   * Unregister a reserved area
   */
  unregisterReservedArea(id: string) {
    this.reservedAreas.delete(id);
    this.recalculate();
  }

  /**
   * Get current work area bounds
   */
  getBounds(): WorkAreaBounds {
    return { ...this.bounds };
  }

  /**
   * Recalculate work area based on reserved areas
   */
  private recalculate() {
    let top = 0;
    let left = 0;
    let right = window.innerWidth;
    let bottom = window.innerHeight;

    // Apply all reserved areas
    for (const area of this.reservedAreas.values()) {
      if (area.top !== undefined) top = Math.max(top, area.top);
      if (area.left !== undefined) left = Math.max(left, area.left);
      if (area.right !== undefined) right = Math.min(right, window.innerWidth - area.right);
      if (area.bottom !== undefined) bottom = Math.min(bottom, window.innerHeight - area.bottom);
    }

    this.bounds = {
      top,
      left,
      right,
      bottom,
      width: right - left,
      height: bottom - top,
    };

    // Emit event for windows to reposition if needed
    window.dispatchEvent(new CustomEvent('workarea:change', { detail: this.bounds }));
  }

  /**
   * Check if a point is within work area
   */
  contains(x: number, y: number): boolean {
    return (
      x >= this.bounds.left &&
      x <= this.bounds.right &&
      y >= this.bounds.top &&
      y <= this.bounds.bottom
    );
  }

  /**
   * Constrain coordinates to work area
   */
  constrain(x: number, y: number, width: number, height: number): { x: number; y: number } {
    const constrainedX = Math.max(this.bounds.left, Math.min(x, this.bounds.right - width));
    const constrainedY = Math.max(this.bounds.top, Math.min(y, this.bounds.bottom - height));

    return { x: constrainedX, y: constrainedY };
  }
}
