/**
 * Window Behaviors
 * Composable behaviors for window components
 */

export { draggable, type DraggableOptions, type DraggableComponent } from './draggable';
export { resizable, type ResizableOptions, type ResizableComponent } from './resizable';
export { maximizable, type MaximizableOptions, type MaximizableComponent } from './maximizable';

/**
 * Compose multiple behaviors into one
 * @example
 * const enhancedWindow = compose(
 *   draggable(),
 *   resizable({ minWidth: 200 }),
 *   maximizable()
 * )(window);
 */
export function compose<T>(...behaviors: Array<(component: T) => T>) {
  return (component: T): T => {
    return behaviors.reduce((comp, behavior) => behavior(comp), component);
  };
}
