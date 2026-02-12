import './style.css';

interface TaskbarItem {
  appId: string;
  appName: string;
  icon: string;
  windows: Array<{ id: string; pid: number; title: string; minimized?: boolean }>;
  pinned: boolean;
  lastFocusedWindowIndex: number; // Track which window was focused last
}

export default function Taskbar(api: {
  ipc: any;
  vfs: {
    getFileUrl: (path: string) => Promise<string>;
  };
  onDestroy: (callback: () => void) => void;
}) {
  const taskbar = document.createElement('div');
  taskbar.id = 'taskbar';
  taskbar.className = 'taskbar';

  document.body.appendChild(taskbar);

  // Container for app buttons (center)
  const appsContainer = document.createElement('div');
  appsContainer.className = 'taskbar_app-container';

  taskbar.appendChild(appsContainer);

  // State: Map of appId -> TaskbarItem
  const items = new Map<string, TaskbarItem>();

  async function loadIconUrl(iconPath: string | undefined): Promise<string> {
    if (!iconPath) return '/icons/default.svg';
    try {
      return await api.vfs.getFileUrl(iconPath);
    } catch {
      return '/icons/default.svg';
    }
  }

  // Register taskbar area in WorkArea service
  api.ipc.send('workarea:register', {
    id: 'taskbar',
    area: { bottom: 52 },
  });

  // Store all apps for lookup
  let allApps: any[] = [];
  let appsLoaded = false;

  // Get list of all apps
  api.ipc.on('app:installed-apps-response', (apps: any[]) => {
    allApps = apps;
    // Request pinned apps from settings (only once)
    if (!appsLoaded) {
      appsLoaded = true;
      api.ipc.send('kernel:taskbar:get-pinned-apps', {});
    }
  });

  // Initialize taskbar with pinned apps
  api.ipc.on('kernel:taskbar:pinned-apps-response', (pinnedAppIds: string[]) => {
    // Collect all icon loading promises
    const iconPromises = pinnedAppIds.map(appId => {
      const app = allApps.find(a => a.id === appId);
      if (app) {
        return loadIconUrl(app.icon).then(icon => {
          // Check if item already exists to preserve windows
          const existingItem = items.get(app.id);
          items.set(app.id, {
            appId: app.id,
            appName: app.name,
            icon,
            windows: existingItem?.windows || [], // Preserve existing windows
            pinned: true,
            lastFocusedWindowIndex: existingItem?.lastFocusedWindowIndex || 0,
          });
        });
      }
      return Promise.resolve();
    });

    // Render only once after all icons loaded
    Promise.all(iconPromises).then(() => render());

    // After pinned apps loaded, request existing windows
    const existingWindowsChannel = `taskbar:existing-windows-${Date.now()}`;
    api.ipc.on(existingWindowsChannel, (windows: any[]) => {
      windows.forEach(win => {
        if (win.appId) {
          let item = items.get(win.appId);
          if (!item) {
            // Create new item for unpinned app
            item = {
              appId: win.appId,
              appName: win.appName,
              icon: '/icons/default.svg',
              windows: [],
              pinned: false,
              lastFocusedWindowIndex: 0,
            };
            items.set(win.appId, item);
            // Load icon asynchronously
            loadIconUrl(win.appIcon).then(icon => {
              item!.icon = icon;
              render();
            });
          }

          // Check if window already exists (avoid duplicates)
          const windowExists = item.windows.some(w => w.id === win.windowId);
          if (!windowExists) {
            // Add window
            item.windows.push({
              id: win.windowId,
              pid: win.pid,
              title: win.title,
            });
          }
        }
      });
      render();
    });
    api.ipc.send('ui:window:get-all', { responseChannel: existingWindowsChannel });

    render();
  });

  // React to pin/unpin updates from kernel so Taskbar updates live
  if (typeof api.ipc.on === 'function') {
    api.ipc.on('kernel:taskbar:app-pinned', (payload: { appId: string }) => {
      const { appId } = payload;
      const app = allApps.find(a => a.id === appId);
      if (app && !items.has(appId)) {
        loadIconUrl(app.icon).then(icon => {
          items.set(appId, {
            appId: app.id,
            appName: app.name,
            icon,
            windows: [],
            pinned: true,
            lastFocusedWindowIndex: 0,
          });
          render();
        });
      } else if (items.has(appId)) {
        const it = items.get(appId)!;
        it.pinned = true;
        render();
      }
    });

    api.ipc.on('kernel:taskbar:app-unpinned', (payload: { appId: string }) => {
      const { appId } = payload;
      const item = items.get(appId);
      if (!item) return;

      item.pinned = false;
      // Remove from taskbar if no windows
      if (!item.pinned && item.windows.length === 0) {
        items.delete(appId);
      }
      render();
    });
  }

  api.ipc.send('app:get-installed-apps', {});

  // Listen for window creation
  api.ipc.on('taskbar:window-created', (payload: any) => {
    const { windowId, pid, appId, appName, appIcon, title } = payload;

    let item = items.get(appId);
    if (!item) {
      // Create new item for unpinned app
      item = {
        appId,
        appName,
        icon: '/icons/default.svg',
        windows: [],
        pinned: false,
        lastFocusedWindowIndex: 0,
      };
      items.set(appId, item);
      // Load icon asynchronously
      loadIconUrl(appIcon).then(icon => {
        item!.icon = icon;
        render();
      });
    }

    // Check if window already exists (avoid duplicates)
    const windowExists = item.windows.some(w => w.id === windowId);
    if (!windowExists) {
      // Add window to item
      item.windows.push({ id: windowId, pid, title, minimized: false });
    }
    render();
  });

  // Listen for window destruction
  api.ipc.on('taskbar:window-destroyed', (payload: any) => {
    const { windowId, appId } = payload;

    const item = items.get(appId);
    if (!item) return;

    // Remove window from item
    item.windows = item.windows.filter(w => w.id !== windowId);

    // Remove item if not pinned and no windows
    if (!item.pinned && item.windows.length === 0) {
      items.delete(appId);
    }

    render();
  });

  // Listen for minimize/restore
  api.ipc.on('taskbar:window-minimized', (payload: any) => {
    const { windowId, appId } = payload;
    const item = items.get(appId);
    if (!item) return;

    const window = item.windows.find(w => w.id === windowId);
    if (window) {
      window.minimized = true;
      render();
    }
  });

  api.ipc.on('taskbar:window-restored', (payload: any) => {
    const { windowId, appId } = payload;
    const item = items.get(appId);
    if (!item) return;

    const window = item.windows.find(w => w.id === windowId);
    if (window) {
      window.minimized = false;
      render();
    }
  });

  function render() {
    appsContainer.innerHTML = '';

    items.forEach(item => {
      const button = document.createElement('button');
      button.className = 'taskbar_item';
      button.title = item.appName;

      // Icon container with img element
      const iconContainer = document.createElement('span');
      iconContainer.className = 'taskbar_icon-container';

      const iconImg = document.createElement('img');
      iconImg.alt = item.appName;
      iconImg.className = 'taskbar_icon-image';

      // TODO: move it to preload icons when adding to items map
      // If icon is already a data URL or http URL, use it directly
      if (item.icon.startsWith('data:') || item.icon.startsWith('http')) {
        iconImg.src = item.icon;
      } else {
        // Otherwise convert from VFS path
        api.vfs.getFileUrl(item.icon).then(url => {
          iconImg.src = url;
        });
      }

      iconContainer.appendChild(iconImg);
      button.appendChild(iconContainer);

      // Badge for multiple windows
      if (item.windows.length > 1) {
        const badge = document.createElement('div');
        badge.className = 'taskbar_window-badge';
        badge.textContent = item.windows.length.toString();
        button.appendChild(badge);
      }

      // Running indicator (dot at bottom)
      if (item.windows.length > 0) {
        const indicator = document.createElement('div');
        indicator.className = 'taskbar_running-indicator';
        button.appendChild(indicator);
        button.classList.add('taskbar_item--active');
      }

      // Click handler
      button.addEventListener('click', () => {
        if (item.windows.length === 0) {
          // Launch app
          api.ipc.send('app:launch', { id: item.appId });
        } else if (item.windows.length === 1) {
          const window = item.windows[0];
          if (window.minimized) {
            // Restore window
            api.ipc.send('ui:window:restore', { id: window.id });
          } else {
            // Focus or minimize window
            api.ipc.send('ui:window:focus-or-minimize', { id: window.id });
          }
        } else {
          // Multiple windows - cycle through them
          item.lastFocusedWindowIndex = (item.lastFocusedWindowIndex + 1) % item.windows.length;
          const window = item.windows[item.lastFocusedWindowIndex];

          if (window.minimized) {
            api.ipc.send('ui:window:restore', { id: window.id });
          } else {
            api.ipc.send('ui:window:focus', { id: window.id });
          }
        }
      });

      // Right-click menu
      button.addEventListener('contextmenu', e => {
        e.preventDefault();

        // Remove old menu if exists
        const oldMenu = document.querySelector('.taskbar-context-menu');
        if (oldMenu) oldMenu.remove();

        // Create context menu (same style as file manager)
        const menu = document.createElement('div');
        menu.className = 'taskbar_context-menu';
        menu.style.left = e.clientX + 'px';

        // Close menu handler - declared early to be used in click handlers
        const closeMenu = (event?: MouseEvent) => {
          if (event && menu.contains(event.target as Node)) return;
          if (menu.parentElement) {
            menu.remove();
          }
          document.removeEventListener('click', closeMenu);
        };

        // Pin/Unpin option
        const pinOption = document.createElement('div');
        pinOption.className = 'taskbar_menu-item';
        pinOption.textContent = item.pinned ? 'Unpin from taskbar' : 'Pin to taskbar';

        pinOption.addEventListener('click', e => {
          e.stopPropagation(); // Prevent event bubbling

          // Close menu first
          closeMenu();

          item.pinned = !item.pinned;

          // Request kernel to save pin state (security: only kernel can modify user settings)
          api.ipc.send('kernel:app:set-pinned', { appId: item.appId, pinned: item.pinned });

          // Remove from taskbar if unpinned and no windows
          if (!item.pinned && item.windows.length === 0) {
            items.delete(item.appId);
          }

          render();
        });

        menu.appendChild(pinOption);

        // List of windows (if multiple windows)
        if (item.windows.length > 1) {
          const separator = document.createElement('div');
          separator.className = 'taskbar_menu-separator';
          menu.appendChild(separator);

          item.windows.forEach((win, index) => {
            const winOption = document.createElement('div');
            winOption.className = 'taskbar_menu-item';
            winOption.textContent = `${index + 1}. ${win.title}`;
            winOption.addEventListener('click', e => {
              e.stopPropagation(); // Prevent event bubbling
              item.lastFocusedWindowIndex = index;
              if (win.minimized) {
                api.ipc.send('ui:window:restore', { id: win.id });
              } else {
                api.ipc.send('ui:window:focus', { id: win.id });
              }
              closeMenu(); // Close menu manually
            });

            menu.appendChild(winOption);
          });
        }

        // Close all windows option (if has windows)
        if (item.windows.length > 0) {
          const separator = document.createElement('div');
          separator.className = 'taskbar_menu-separator';
          menu.appendChild(separator);

          const closeAllOption = document.createElement('div');
          closeAllOption.className = 'taskbar_menu-item';
          closeAllOption.textContent = 'Close all windows';

          closeAllOption.addEventListener('click', e => {
            e.stopPropagation(); // Prevent event bubbling
            item.windows.forEach(win => {
              api.ipc.send('ui:window:destroy', { id: win.id });
            });
            closeMenu(); // Close menu manually
          });

          menu.appendChild(closeAllOption);
        }

        document.body.appendChild(menu);

        // Register click handler for closing menu on outside click
        setTimeout(() => {
          document.addEventListener('click', closeMenu);
        }, 0);
      });

      appsContainer.appendChild(button);
    });
  }

  // User indicator (right side)
  const userIndicator = document.createElement('div');
  userIndicator.className = 'taskbar_user-indicator';
  userIndicator.textContent = '⏳ Loading...'; // Placeholder

  // Add to DOM first
  taskbar.appendChild(userIndicator);

  // Listen for current user info
  api.ipc.on('kernel:current-user-info', (userInfo: { username: string; isAdmin: boolean }) => {
    userIndicator.textContent = userInfo.username;
  });

  // Request current user info
  api.ipc.send('kernel:get-current-user', {});

  // Register cleanup callback
  api.onDestroy(() => {
    taskbar.remove();
  });

  api.ipc.send('taskbar:ready', {});
}
