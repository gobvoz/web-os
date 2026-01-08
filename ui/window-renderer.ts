import { EventBus } from '@core/ipc/event-bus';
import { IPC } from '@core/ipc/types/ipc-channels.type';
import { DialogRequest } from '@core/ui/dialog.service';
import { NotificationItem } from '@core/notifications/notification.service';
import { WorkAreaService } from '@core/ui/work-area.service';
import { compose, draggable, resizable, maximizable } from './windowing/behaviors';
import { Stack } from './toolkit/Stack';
import { Card } from './toolkit/Card';
import { Button } from './toolkit/Button';
import { Text } from './toolkit/Text';
import { Input } from './toolkit/Input';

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
    this.events.on(IPC.WindowRender.Create, payload => this.renderWindow(payload));
    this.events.on(IPC.WindowRender.Destroy, payload => this.destroyWindow(payload));
    this.events.on(IPC.WindowRender.Focus, payload => this.focusWindow(payload));
    this.events.on(IPC.WindowRender.Update, payload => this.updateWindowContent(payload));
    this.events.on(IPC.WindowRender.Restore, payload => this.restoreWindow(payload));
    this.events.on(IPC.WindowRender.Minimize, payload => this.minimizeWindow(payload));
    this.events.on(IPC.Window.FocusOrMinimize, payload => this.focusOrMinimizeWindow(payload));
    // Permission warning dialog (simple Variant A implementation)
    this.events.on(IPC.Dialog.PermissionWarning, payload =>
      this.showPermissionWarning(payload as any),
    );
    // Global dialog and notification handlers
    this.events.on(IPC.Dialog.Show, (payload: DialogRequest) => this.showDialog(payload));
    this.events.on(IPC.Notification.New, (item: NotificationItem) => this.showToast(item));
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
        this.events.emit(IPC.Window.Minimize, { id: win.id }, 'ui');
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
      this.events.emit(IPC.Window.Destroy, { id: win.id }, 'ui');
    };
    closeBtn.onpointerdown = evt => {
      evt.stopPropagation();
    };
    wrapper.addEventListener('pointerdown', () => {
      this.events.emit(IPC.Window.Focus, { id: win.id }, 'ui');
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

  updateWindowContent({ id, content }: { id: string; content: HTMLElement | string | Node }) {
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

  private showPermissionWarning(payload: {
    app: { name?: string; permissions?: any };
    responseChannel: string;
  }) {
    // Prevent multiple modals
    if (document.getElementById('system-permission-modal')) return;

    const overlay = document.createElement('div');
    overlay.id = 'system-permission-modal';
    overlay.className = 'system-modal__overlay';
    overlay.style.position = 'fixed';
    overlay.style.left = '0';
    overlay.style.top = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.background = 'rgba(0,0,0,0.4)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.zIndex = '9999';

    const title = Text({
      children: `Security Warning`,
      align: 'center',
      size: 'lg',
      weight: 'bold',
    });
    const appName = payload?.app?.name || 'Unknown App';
    const msg = Text({
      children: `"${appName}" requests broad permissions. Allow it to run with elevated access?`,
      size: 'md',
    });

    // Render permission summary lines
    const perms = (payload?.app as any)?.permissions || {};
    const permLines: HTMLElement[] = [];
    if (perms.vfs) {
      if (perms.vfs.read && perms.vfs.read.length) {
        permLines.push(Text({ children: `VFS Read: ${perms.vfs.read.join(', ')}`, size: 'sm' }));
      }
      if (perms.vfs.write && perms.vfs.write.length) {
        permLines.push(Text({ children: `VFS Write: ${perms.vfs.write.join(', ')}`, size: 'sm' }));
      }
      if (perms.vfs.delete && perms.vfs.delete.length) {
        permLines.push(
          Text({ children: `VFS Delete: ${perms.vfs.delete.join(', ')}`, size: 'sm' }),
        );
      }
    }
    if (perms.system) {
      if (perms.system.executeCommands) {
        permLines.push(Text({ children: `System: Execute shell commands`, size: 'sm' }));
      }
      if (perms.system.allowProtectedPaths) {
        permLines.push(Text({ children: `System: Access protected paths`, size: 'sm' }));
      }
    }
    if (permLines.length === 0) {
      permLines.push(Text({ children: 'No explicit permissions listed', size: 'sm' }));
    }

    const cancelBtn = Button({
      label: 'Cancel',
      variant: 'secondary',
      onClick: () => sendResponse(false),
    });
    const trustBtn = Button({
      label: 'Trust & Run',
      variant: 'primary',
      onClick: () => sendResponse(true),
    });

    const actions = Stack({
      direction: 'horizontal',
      gap: 'md',
      justify: 'center',
      children: [cancelBtn, trustBtn],
    });

    const bodyChildren = [title, msg, ...permLines, actions];
    const card = Card({
      padding: 'md',
      width: 400,
      children: Stack({ gap: 'md', children: bodyChildren }),
    });

    overlay.appendChild(card);
    this.root.appendChild(overlay);

    // Auto-close after timeout to avoid modal sticking around (and ensure response)
    const timeoutMs = 30000;
    const timeoutId = window.setTimeout(() => sendResponse(false), timeoutMs);

    const cleanup = () => {
      try {
        overlay.remove();
      } catch {
        /* ignore remove errors */
      }
      clearTimeout(timeoutId);
      window.removeEventListener('keydown', onKey);
    };

    const sendResponse = (value: boolean) => {
      try {
        this.events.emit(payload.responseChannel, value, 'ui:permission-dialog');
      } catch {
        /* best-effort emit */
      }
      cleanup();
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') sendResponse(false);
      if (e.key === 'Enter') sendResponse(true);
    };

    window.addEventListener('keydown', onKey);
  }

  private showDialog(payload: DialogRequest) {
    // Prevent multiple identical modals
    const id = `system-dialog-${payload.id}`;
    if (document.getElementById(id)) return;

    const overlay = document.createElement('div');
    overlay.id = id;
    overlay.className = 'system-modal__overlay';
    overlay.style.position = 'fixed';
    overlay.style.left = '0';
    overlay.style.top = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.background = 'rgba(0,0,0,0.4)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.zIndex = '10000';

    const title = Text({ children: payload.title || 'Message', align: 'center', size: 'lg' });
    const msg = Text({ children: payload.message || '', size: 'md' });

    const actions: HTMLElement[] = [];

    let onKey: ((e: KeyboardEvent) => void) | undefined;

    const close = (value: any) => {
      try {
        this.events.emit(payload.responseChannel, value, 'ui');
      } catch {}
      overlay.remove();
      if (onKey) {
        try {
          window.removeEventListener('keydown', onKey);
        } catch {}
      }
    };

    if (payload.type === 'alert') {
      const ok = Button({ label: 'OK', variant: 'primary', onClick: () => close(true) });
      actions.push(ok);
    } else if (payload.type === 'confirm') {
      const cancelText = payload.cancelText || 'Cancel';
      const confirmText = payload.confirmText || 'OK';
      const cancel = Button({
        label: cancelText,
        variant: 'secondary',
        onClick: () => close(false),
      });
      const ok = Button({ label: confirmText, variant: 'primary', onClick: () => close(true) });
      actions.push(cancel, ok);

      // Add timeout if specified
      if (payload.timeout && payload.timeout > 0) {
        setTimeout(() => {
          // Auto-close with false if not already closed
          if (document.getElementById(id)) {
            close(false);
          }
        }, payload.timeout);
      }
    } else if (payload.type === 'prompt') {
      const input = Input({
        type: 'text',
        value: payload.defaultValue ?? '',
      });

      const cancel = Button({ label: 'Cancel', variant: 'secondary', onClick: () => close(null) });
      const ok = Button({ label: 'OK', variant: 'primary', onClick: () => close(input.value) });
      actions.push(cancel, ok);

      const body = Stack({
        gap: 'sm',
        children: [
          title,
          msg,
          input,
          Stack({ direction: 'horizontal', gap: 'md', children: actions }),
        ],
      });
      const card = Card({ padding: 'md', width: 420, children: body });
      overlay.appendChild(card);

      onKey = (e: KeyboardEvent) => {
        if (e.key === 'Enter') ok.click();
        if (e.key === 'Escape') cancel.click();
      };
      window.addEventListener('keydown', onKey);
      this.root.appendChild(overlay);
      (input as HTMLInputElement).focus();
      return;
    }

    const body = Stack({
      gap: 'md',
      children: [
        title,
        msg,
        Stack({ direction: 'horizontal', gap: 'md', justify: 'center', children: actions }),
      ],
    });
    const card = Card({ padding: 'md', width: 380, children: body });
    overlay.appendChild(card);

    onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(payload.type === 'confirm' ? false : null);
      if (e.key === 'Enter') close(payload.type === 'confirm' ? true : null);
    };

    window.addEventListener('keydown', onKey);
    this.root.appendChild(overlay);
  }

  private showToast(item: NotificationItem) {
    let container = document.getElementById('system-toast-container');

    if (!container) {
      container = document.createElement('div');
      container.id = 'system-toast-container';
      container.className = 'ui-toast-container';
      this.root.appendChild(container);
    }

    const toastContainer = document.createElement('div');
    toastContainer.className = 'ui-toast';

    const el = document.createElement('div');
    const levelClass = item.level === 'warn' ? 'warning' : item.level;
    el.className = `ui-notify ui-notify--${levelClass}`;
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');

    const bar = document.createElement('div');
    bar.className = 'ui-notify__bar';
    el.appendChild(bar);

    const content = document.createElement('div');
    content.className = 'ui-notify__content';

    const title = document.createElement('div');
    title.className = 'ui-notify__title';
    title.textContent = item.title;

    const msg = document.createElement('div');
    msg.className = 'ui-notify__desc';
    msg.textContent = item.message;

    content.appendChild(title);
    content.appendChild(msg);
    el.appendChild(content);

    container.appendChild(toastContainer);
    toastContainer.appendChild(el);

    // Auto-dismiss
    const timeout = 8_000;

    const showAnimationId = window.setTimeout(() => {
      el.classList.add('ui-notify--show');
      clearTimeout(showAnimationId);
    }, 0);

    const hideAnimationId = window.setTimeout(() => {
      el.classList.remove('ui-notify--show');
      clearTimeout(hideAnimationId);
    }, timeout - 600);

    const id = window.setTimeout(() => {
      try {
        toastContainer.remove();
      } catch {}
      clearTimeout(id);
    }, timeout);
  }
}
