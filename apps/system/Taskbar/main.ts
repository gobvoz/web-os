interface TaskbarItem {
  appId: string;
  appName: string;
  icon: string;
  windows: Array<{ id: string; pid: number; title: string; minimized?: boolean }>;
  pinned: boolean;
  lastFocusedWindowIndex: number; // Track which window was focused last
}

export default function Taskbar(api: any) {
  const taskbar = document.createElement('div');
  taskbar.id = 'taskbar';
  taskbar.style.position = 'absolute';
  taskbar.style.bottom = '0';
  taskbar.style.left = '0';
  taskbar.style.width = '100%';
  taskbar.style.height = '52px';
  taskbar.style.display = 'flex';
  taskbar.style.alignItems = 'center';
  taskbar.style.justifyContent = 'center';
  taskbar.style.padding = '0 8px';
  taskbar.style.gap = '4px';
  taskbar.style.color = 'white';
  taskbar.style.zIndex = '1000';
  taskbar.style.transition = 'background 0.2s, border-top 0.2s';

  // Transparent by default
  taskbar.style.background = 'transparent';
  taskbar.style.borderTop = '1px solid transparent';

  // Add hover effect
  taskbar.addEventListener('mouseenter', () => {
    taskbar.style.background = 'rgba(26, 26, 26, 0.5)'; // Same as window background
    taskbar.style.borderTop = '1px solid #404040'; // Same as window border
  });

  taskbar.addEventListener('mouseleave', () => {
    taskbar.style.background = 'transparent';
    taskbar.style.borderTop = '1px solid transparent';
  });

  document.body.appendChild(taskbar);

  // Container for app buttons (center)
  const appsContainer = document.createElement('div');
  appsContainer.style.display = 'flex';
  appsContainer.style.flex = '1';
  appsContainer.style.gap = '4px';
  appsContainer.style.alignItems = 'center';
  appsContainer.style.justifyContent = 'center';
  taskbar.appendChild(appsContainer);

  // State: Map of appId -> TaskbarItem
  const items = new Map<string, TaskbarItem>();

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
    pinnedAppIds.forEach(appId => {
      const app = allApps.find(a => a.id === appId);
      if (app && !app.system) {
        items.set(app.id, {
          appId: app.id,
          appName: app.name,
          icon: app.icon || '/icons/default.svg',
          windows: [],
          pinned: true,
          lastFocusedWindowIndex: 0,
        });
      }
    });

    // After pinned apps loaded, request existing windows
    const existingWindowsChannel = `taskbar:existing-windows-${Date.now()}`;
    api.ipc.systemOn(existingWindowsChannel, (windows: any[]) => {
      console.log('[Taskbar] Existing windows:', windows);
      windows.forEach(win => {
        if (win.appId) {
          let item = items.get(win.appId);
          if (!item) {
            // Create new item for unpinned app
            item = {
              appId: win.appId,
              appName: win.appName,
              icon: win.appIcon || '/icons/default.svg',
              windows: [],
              pinned: false,
              lastFocusedWindowIndex: 0,
            };
            items.set(win.appId, item);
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
        icon: appIcon || '/icons/default.svg',
        windows: [],
        pinned: false,
        lastFocusedWindowIndex: 0,
      };
      items.set(appId, item);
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
      button.className = 'taskbar-item';
      button.style.minWidth = '48px';
      button.style.width = '52px';
      button.style.height = '48px';
      button.style.padding = '0';
      button.style.background = item.windows.length > 0 ? '#34495e' : 'transparent';
      button.style.border = 'none';
      button.style.borderRadius = '4px';
      button.style.color = 'white';
      button.style.cursor = 'pointer';
      button.style.display = 'flex';
      button.style.alignItems = 'center';
      button.style.justifyContent = 'center';
      button.style.position = 'relative';
      button.style.transition = 'background 0.15s';
      button.title = item.appName;

      // Icon container with img element
      const iconContainer = document.createElement('span');
      iconContainer.style.display = 'flex';
      iconContainer.style.alignItems = 'center';
      iconContainer.style.justifyContent = 'center';
      iconContainer.style.width = '48px';
      iconContainer.style.height = '48px';

      const iconImg = document.createElement('img');
      iconImg.src = item.icon || '/icons/default.svg';
      iconImg.alt = item.appName;
      iconImg.style.width = '46px';
      iconImg.style.height = '46px';
      iconImg.style.objectFit = 'contain';

      // Fallback to default icon on error
      iconImg.onerror = () => {
        if (iconImg.src !== '/icons/default.svg') {
          iconImg.src = '/icons/default.svg';
        }
      };

      iconContainer.appendChild(iconImg);
      button.appendChild(iconContainer);

      // Badge for multiple windows
      if (item.windows.length > 1) {
        const badge = document.createElement('div');
        badge.style.position = 'absolute';
        badge.style.top = '2px';
        badge.style.right = '2px';
        badge.style.minWidth = '16px';
        badge.style.height = '16px';
        badge.style.background = '#e74c3c';
        badge.style.borderRadius = '8px';
        badge.style.fontSize = '10px';
        badge.style.fontWeight = 'bold';
        badge.style.display = 'flex';
        badge.style.alignItems = 'center';
        badge.style.justifyContent = 'center';
        badge.style.padding = '0 4px';
        badge.textContent = item.windows.length.toString();
        button.appendChild(badge);
      }

      // Running indicator (dot at bottom)
      if (item.windows.length > 0) {
        const indicator = document.createElement('div');
        indicator.style.position = 'absolute';
        indicator.style.bottom = '2px';
        indicator.style.left = '50%';
        indicator.style.transform = 'translateX(-50%)';
        indicator.style.width = '4px';
        indicator.style.height = '4px';
        indicator.style.borderRadius = '50%';
        indicator.style.background = '#3498db';
        button.appendChild(indicator);
      }

      // Hover effect
      button.addEventListener('mouseenter', () => {
        button.style.background = '#34495e';
      });
      button.addEventListener('mouseleave', () => {
        button.style.background = item.windows.length > 0 ? '#34495e' : 'transparent';
      });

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
        menu.className = 'taskbar-context-menu';
        menu.style.position = 'fixed';
        menu.style.left = e.clientX + 'px';
        menu.style.bottom = '60px'; // Above taskbar
        menu.style.backgroundColor = '#1a1a1a';
        menu.style.border = '1px solid #444';
        menu.style.padding = '2px 0';
        menu.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';
        menu.style.zIndex = '10000';
        menu.style.fontFamily = 'monospace';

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
        pinOption.textContent = item.pinned ? 'Unpin from taskbar' : 'Pin to taskbar';
        pinOption.style.padding = '5px 10px';
        pinOption.style.cursor = 'pointer';

        pinOption.addEventListener('mouseenter', () => {
          pinOption.style.backgroundColor = '#505050';
        });
        pinOption.addEventListener('mouseleave', () => {
          pinOption.style.backgroundColor = '';
        });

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
          separator.style.height = '1px';
          separator.style.background = '#444';
          separator.style.margin = '4px 0';
          menu.appendChild(separator);

          item.windows.forEach((win, index) => {
            const winOption = document.createElement('div');
            winOption.textContent = `${index + 1}. ${win.title}`;
            winOption.style.padding = '5px 10px';
            winOption.style.cursor = 'pointer';
            winOption.style.whiteSpace = 'nowrap';
            winOption.style.overflow = 'hidden';
            winOption.style.textOverflow = 'ellipsis';
            winOption.style.maxWidth = '250px';

            winOption.addEventListener('mouseenter', () => {
              winOption.style.backgroundColor = '#505050';
            });
            winOption.addEventListener('mouseleave', () => {
              winOption.style.backgroundColor = '';
            });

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
          separator.style.height = '1px';
          separator.style.background = '#444';
          separator.style.margin = '4px 0';
          menu.appendChild(separator);

          const closeAllOption = document.createElement('div');
          closeAllOption.textContent = 'Close all windows';
          closeAllOption.style.padding = '5px 10px';
          closeAllOption.style.cursor = 'pointer';

          closeAllOption.addEventListener('mouseenter', () => {
            closeAllOption.style.backgroundColor = '#505050';
          });
          closeAllOption.addEventListener('mouseleave', () => {
            closeAllOption.style.backgroundColor = '';
          });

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
  userIndicator.style.marginLeft = 'auto';
  userIndicator.style.padding = '8px 12px';
  userIndicator.style.fontSize = '13px';
  userIndicator.style.color = 'rgba(255, 255, 255, 0.8)';
  userIndicator.style.display = 'flex';
  userIndicator.style.alignItems = 'center';
  userIndicator.style.gap = '6px';
  userIndicator.style.cursor = 'default';
  userIndicator.title = 'Current user';
  userIndicator.textContent = '⏳ Loading...'; // Placeholder

  // Add to DOM first
  taskbar.appendChild(userIndicator);

  // Listen for current user info
  api.ipc.systemOn(
    'kernel:current-user-info',
    (userInfo: { username: string; isAdmin: boolean }) => {
      userIndicator.textContent = userInfo.username;
    },
  );

  // Request current user info
  api.ipc.send('kernel:get-current-user', {});

  // Register cleanup callback
  api.onDestroy(() => {
    taskbar.remove();
  });

  api.ipc.send('taskbar:ready', {});
}
