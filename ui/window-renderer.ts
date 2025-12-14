import { EventBus } from '@core/ipc/event-bus';
import { WorkAreaService } from '@core/ui/work-area.service';
import { compose, draggable, resizable, maximizable } from './windowing/behaviors';

export interface WindowDefinition {
  id: string;
  appId?: string;
  title: string;
  content: HTMLElement | string | Node;
  width?: number;
  height?: number;
  resizable?: boolean; // Default: true
  maximizable?: boolean; // Default: true
  minimizable?: boolean; // Default: true
  onClose?: () => void;
}

export class WindowRenderer {
  private events: EventBus;
  private workArea: WorkAreaService;
  private root: HTMLElement;
  private zIndexCounter: number = 10;
  private snapPreview: HTMLElement;
  private activeWindowId: string | null = null;

  constructor(events: EventBus, workArea: WorkAreaService) {
    this.events = events;
    this.workArea = workArea;
    this.root = document.getElementById('root')!;

    // Create snap preview overlay
    this.snapPreview = document.createElement('div');
    this.snapPreview.className = 'ui-window__snap-preview';
    this.root.appendChild(this.snapPreview);
  }

  init() {
    this.events.on('ui:render:window:create', payload => this.renderWindow(payload));
    this.events.on('ui:render:window:destroy', payload => this.destroyWindow(payload));
    this.events.on('ui:render:window:focus', payload => this.focusWindow(payload));
    this.events.on('ui:render:window:update', payload => this.updateWindowContent(payload));
    this.events.on('ui:render:window:restore', payload => this.restoreWindow(payload));
    this.events.on('ui:render:window:minimize', payload => this.minimizeWindow(payload));
    this.events.on('ui:window:focus-or-minimize', payload => this.focusOrMinimizeWindow(payload));
  }

  renderWindow(win: WindowDefinition) {
    const wrapper = document.createElement('div');
    wrapper.id = win.id;
    wrapper.className = 'ui-window';

    // Store appId for taskbar integration
    if (win.appId) {
      wrapper.dataset.appId = win.appId;
    }

    this.zIndexCounter++;
    wrapper.style.zIndex = this.zIndexCounter.toString();

    if (win.width) wrapper.style.width = win.width + 'px';
    if (win.height) wrapper.style.height = win.height + 'px';

    const titleBar = document.createElement('div');
    titleBar.className = 'ui-window__title-bar';

    const titleText = document.createElement('span');
    titleText.className = 'ui-window__title-text';
    titleText.innerText = win.title;

    const windowControls = document.createElement('div');
    windowControls.className = 'ui-window__controls';

    // Default values for backward compatibility
    const canMinimize = win.minimizable !== false;
    const canMaximize = win.maximizable !== false;
    const canResize = win.resizable !== false;

    // Minimize button (yellow)
    if (canMinimize) {
      const minimizeBtn = document.createElement('button');
      minimizeBtn.className = 'ui-window__btn ui-window__btn--minimize';
      minimizeBtn.title = 'Minimize';
      windowControls.appendChild(minimizeBtn);

      minimizeBtn.onclick = evt => {
        evt.stopPropagation();
        this.events.emit('ui:window:minimize', { id: win.id }, 'ui');
      };
      minimizeBtn.onpointerdown = evt => {
        evt.stopPropagation();
      };
    }

    // Maximize/Restore button (green)
    if (canMaximize) {
      const maximizeBtn = document.createElement('button');
      maximizeBtn.className = 'ui-window__btn ui-window__btn--maximize';
      maximizeBtn.title = 'Maximize';
      maximizeBtn.setAttribute('data-action', 'maximize');
      windowControls.appendChild(maximizeBtn);

      maximizeBtn.onclick = evt => {
        evt.stopPropagation();
        const action = maximizeBtn.getAttribute('data-action');
        if (action === 'maximize') {
          // Will be handled by maximizable behavior
          const componentWithMaximize = wrapper as HTMLElement & {
            maximize?: () => void;
          };
          if (typeof componentWithMaximize.maximize === 'function') {
            componentWithMaximize.maximize();
          }
        } else {
          const componentWithRestore = wrapper as HTMLElement & {
            restore?: () => void;
          };
          if (typeof componentWithRestore.restore === 'function') {
            componentWithRestore.restore();
          }
        }
      };
      maximizeBtn.onpointerdown = evt => {
        evt.stopPropagation();
      };
    }

    // Close button (red) - last
    const closeBtn = document.createElement('button');
    closeBtn.className = 'ui-window__btn ui-window__btn--close';
    closeBtn.title = 'Close';
    windowControls.appendChild(closeBtn);

    titleBar.appendChild(titleText);
    titleBar.appendChild(windowControls);

    const content = document.createElement('div');
    content.className = 'ui-window__content';

    // Only append if win.content is a valid Node
    if (win.content && win.content instanceof Node) {
      content.appendChild(win.content);
    } else if (typeof win.content === 'string' && win.content) {
      content.textContent = win.content;
    }

    wrapper.append(titleBar, content);
    this.root.appendChild(wrapper);

    // Apply composable behaviors to window
    const windowComponent = { el: wrapper };

    // Build behaviors array conditionally
    const behaviors: Array<(comp: { el: HTMLElement }) => { el: HTMLElement }> = [];

    // Always add draggable
    behaviors.push(
      draggable({
        handle: '.ui-window__title-bar',
        onDragStart: () => {
          this.focusWindow({ id: win.id });
        },
        allowSnapResize: canResize, // Only allow left/right snap for resizable windows
        // Only provide snap helpers if window can be resized or maximized
        snapHelpers:
          canResize || canMaximize
            ? {
                getSnapZone: (x, y) => this.getSnapZone(x, y),
                showSnapPreview: zone => this.showSnapPreview(zone),
                hideSnapPreview: () => this.hideSnapPreview(),
                getWorkArea: () => this.workArea.getBounds(),
              }
            : undefined,
      }),
    );

    // Add resizable if enabled
    if (canResize) {
      behaviors.push(
        resizable({
          minWidth: win.width ? Math.min(200, win.width) : 200,
          minHeight: win.height ? Math.min(150, win.height) : 150,
          boundaryConstraints: () => this.workArea.getBounds(),
          onResizeStart: () => {
            // Update maximize button icon when starting resize
            if (wrapper.hasAttribute('data-maximized')) {
              const maxBtn = wrapper.querySelector('.ui-window__btn--maximize');
              if (maxBtn) {
                maxBtn.innerHTML = '▢'; // Maximize icon
                maxBtn.setAttribute('data-action', 'maximize');
                maxBtn.setAttribute('title', 'Maximize');
              }
            }
          },
          // handles will default to all 8 positions: n, s, e, w, ne, nw, se, sw
        }),
      );
    }

    // Add maximizable if enabled
    if (canMaximize) {
      behaviors.push(
        maximizable({
          doubleClickToMaximize: true,
          getWorkArea: () => this.workArea.getBounds(),
          onMaximize: () => {
            console.log(`Window ${win.id} maximized to work area`);
            // Update maximize button icon
            const maxBtn = wrapper.querySelector('.ui-window__btn--maximize');
            if (maxBtn) {
              maxBtn.innerHTML = '◪'; // Restore icon (overlapping squares)
              maxBtn.setAttribute('data-action', 'restore');
              maxBtn.setAttribute('title', 'Restore');
            }
          },
          onRestore: () => {
            console.log(`Window ${win.id} restored`);
            // Update maximize button icon
            const maxBtn = wrapper.querySelector('.ui-window__btn--maximize');
            if (maxBtn) {
              maxBtn.innerHTML = '▢'; // Maximize icon
              maxBtn.setAttribute('data-action', 'maximize');
              maxBtn.setAttribute('title', 'Maximize');
            }
          },
        }),
      );
    }

    // Apply all behaviors
    compose(...behaviors)(windowComponent);

    // IPC event handlers
    closeBtn.onclick = evt => {
      evt.stopPropagation();
      this.events.emit('ui:window:destroy', { id: win.id }, 'ui');
    };
    closeBtn.onpointerdown = evt => {
      evt.stopPropagation();
    };
    wrapper.addEventListener('pointerdown', () => {
      this.events.emit('ui:window:focus', { id: win.id }, 'ui');
    });
  }

  focusWindow(payload: { id: string }) {
    const win = document.getElementById(payload.id);

    if (win) {
      this.zIndexCounter++;
      win.style.zIndex = this.zIndexCounter.toString();
      this.activeWindowId = payload.id;
    }
  }

  focusOrMinimizeWindow(payload: { id: string }) {
    const win = document.getElementById(payload.id);

    if (!win) return;

    const appId = win.dataset.appId;

    // If this window is already active, minimize it (hide it)
    if (this.activeWindowId === payload.id) {
      win.style.visibility = 'hidden';
      win.style.pointerEvents = 'none';
      win.style.zIndex = '-1';
      this.activeWindowId = null;

      if (appId) {
        this.events.emit(
          'taskbar:window-minimized',
          { windowId: payload.id, appId },
          'window-renderer',
        );
      }
    } else {
      // Otherwise, show and focus the window
      win.style.visibility = 'visible';
      win.style.pointerEvents = 'auto';
      win.style.zIndex = '';
      this.focusWindow(payload);

      if (appId) {
        this.events.emit(
          'taskbar:window-restored',
          { windowId: payload.id, appId },
          'window-renderer',
        );
      }
    }
  }

  restoreWindow(payload: { id: string }) {
    const win = document.getElementById(payload.id);

    if (!win) return;

    // Show and focus the window
    win.style.visibility = 'visible';
    win.style.pointerEvents = 'auto';
    win.style.zIndex = '';
    this.focusWindow(payload);
  }

  minimizeWindow(payload: { id: string }) {
    const win = document.getElementById(payload.id);

    if (!win) return;

    // Hide the window but keep it in layout to preserve flex container state
    win.style.visibility = 'hidden';
    win.style.pointerEvents = 'none';
    win.style.zIndex = '-1';

    // Clear active window if this was active
    if (this.activeWindowId === payload.id) {
      this.activeWindowId = null;
    }
  }

  destroyWindow(payload: { id: string }) {
    const win = document.getElementById(payload.id);

    if (win) win.remove();
  }

  updateWindowContent({ id, content }: WindowDefinition) {
    const win = document.getElementById(id);

    if (!win) return;

    const contentEl = win.querySelector('.ui-window__content');

    if (contentEl) {
      contentEl.innerHTML = '';

      // Only append if content is a valid Node
      if (content && content instanceof Node) {
        contentEl.appendChild(content);
      } else if (typeof content === 'string' && content) {
        contentEl.textContent = content;
      }
    }
  }

  showSnapPreview(zone: 'top' | 'left' | 'right') {
    const workArea = this.workArea.getBounds();

    let left = 0;
    let top = 0;
    let width = 0;
    let height = 0;

    switch (zone) {
      case 'top':
        // Maximize to work area
        left = workArea.left;
        top = workArea.top;
        width = workArea.width;
        height = workArea.height;
        break;
      case 'left':
        // Left half
        left = workArea.left;
        top = workArea.top;
        width = workArea.width / 2;
        height = workArea.height;
        break;
      case 'right':
        // Right half
        left = workArea.left + workArea.width / 2;
        top = workArea.top;
        width = workArea.width / 2;
        height = workArea.height;
        break;
    }

    this.snapPreview.style.left = left + 'px';
    this.snapPreview.style.top = top + 'px';
    this.snapPreview.style.width = width + 'px';
    this.snapPreview.style.height = height + 'px';

    // Trigger animation by adding class after a tiny delay (for initial render)
    requestAnimationFrame(() => {
      this.snapPreview.classList.add('ui-window__snap-preview--visible');
    });
  }

  hideSnapPreview() {
    this.snapPreview.classList.remove('ui-window__snap-preview--visible');
  }

  getSnapZone(clientX: number, clientY: number): 'top' | 'left' | 'right' | null {
    const threshold = 10;
    const screenWidth = window.innerWidth;

    if (clientY <= threshold) return 'top';
    if (clientX <= threshold) return 'left';
    if (clientX >= screenWidth - threshold) return 'right';

    return null;
  }
}
