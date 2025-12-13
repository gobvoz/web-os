interface AppInfo {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  system?: boolean;
}

export default function AppManager(api: {
  ipc: {
    send: (channel: string, data?: unknown) => void;
    on: (channel: string, callback: (data: unknown) => void) => void;
  };
  ui: {
    openWindow: (config: {
      title: string;
      width: number;
      height: number;
      content: HTMLElement;
    }) => void;
  };
}) {
  // ------------------------------
  // UI Setup
  // ------------------------------
  const container = document.createElement('div');
  container.style.height = '100%';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.fontFamily = 'system-ui, -apple-system, sans-serif';
  container.style.background = '#252526';
  container.style.color = '#cccccc';

  // Search bar
  const searchBar = document.createElement('div');
  searchBar.style.padding = '10px';
  searchBar.style.display = 'flex';
  searchBar.style.borderBottom = '1px solid #404040';

  const searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.placeholder = 'Search applications...';
  searchInput.style.flexGrow = '1';
  searchInput.style.padding = '8px';
  searchInput.style.background = '#3c3c3c';
  searchInput.style.border = '1px solid #404040';
  searchInput.style.borderRadius = '4px';
  searchInput.style.color = '#cccccc';
  searchInput.style.fontSize = '14px';
  searchInput.style.outline = 'none';

  searchInput.onfocus = () => {
    searchInput.style.border = '1px solid #007acc';
  };
  searchInput.onblur = () => {
    searchInput.style.border = '1px solid #404040';
  };

  searchBar.appendChild(searchInput);
  container.appendChild(searchBar);

  // Apps grid
  const appsGrid = document.createElement('div');
  appsGrid.style.flex = '1';
  appsGrid.style.overflowY = 'auto';
  appsGrid.style.overflowX = 'hidden';
  appsGrid.style.padding = '20px';
  appsGrid.style.display = 'grid';
  appsGrid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(120px, 1fr))';
  appsGrid.style.gap = '20px';
  appsGrid.style.alignContent = 'start';
  container.appendChild(appsGrid);

  // ------------------------------
  // State
  // ------------------------------
  let allApps: AppInfo[] = [];
  let pinnedApps: string[] = [];
  let desktopApps: string[] = [];

  // ------------------------------
  // Create app card
  // ------------------------------
  function createAppCard(app: AppInfo): HTMLElement {
    const card = document.createElement('div');
    card.style.display = 'flex';
    card.style.flexDirection = 'column';
    card.style.alignItems = 'center';
    card.style.padding = '15px';
    card.style.cursor = 'pointer';
    card.style.borderRadius = '8px';
    card.style.transition = 'background 0.2s';
    card.style.position = 'relative';
    card.style.userSelect = 'none';

    // Icon container
    const iconContainer = document.createElement('div');
    iconContainer.style.width = '64px';
    iconContainer.style.height = '64px';
    iconContainer.style.marginBottom = '8px';
    iconContainer.style.display = 'flex';
    iconContainer.style.alignItems = 'center';
    iconContainer.style.justifyContent = 'center';
    iconContainer.style.background = '#3c3c3c';
    iconContainer.style.borderRadius = '12px';
    iconContainer.style.overflow = 'hidden';

    // Icon image
    const iconImg = document.createElement('img');
    iconImg.src = app.icon || '/icons/default.svg';
    iconImg.alt = app.name;
    iconImg.style.width = '48px';
    iconImg.style.height = '48px';
    iconImg.style.objectFit = 'contain';

    // Fallback to default icon on error
    iconImg.onerror = () => {
      if (iconImg.src !== '/icons/default.svg') {
        iconImg.src = '/icons/default.svg';
      }
    };

    iconContainer.appendChild(iconImg);

    // Name
    const name = document.createElement('div');
    name.textContent = app.name;
    name.style.fontSize = '13px';
    name.style.textAlign = 'center';
    name.style.maxWidth = '100%';
    name.style.overflow = 'hidden';
    name.style.textOverflow = 'ellipsis';
    name.style.whiteSpace = 'nowrap';

    // Indicators container
    const indicators = document.createElement('div');
    indicators.style.display = 'flex';
    indicators.style.gap = '4px';
    indicators.style.marginTop = '4px';

    // Pinned indicator
    if (pinnedApps.includes(app.id)) {
      const pinned = document.createElement('img');
      pinned.src = '/icons/taskbar.svg';
      pinned.style.width = '20px';
      pinned.style.height = '20px';
      pinned.style.opacity = '0.7';
      pinned.title = 'Pinned to Taskbar';
      indicators.appendChild(pinned);
    }

    // Desktop indicator
    if (desktopApps.includes(app.id)) {
      const desktop = document.createElement('img');
      desktop.src = '/icons/desktop.svg';
      desktop.style.width = '20px';
      desktop.style.height = '20px';
      desktop.style.opacity = '0.7';
      desktop.title = 'On Desktop';
      indicators.appendChild(desktop);
    }

    card.appendChild(iconContainer);
    card.appendChild(name);
    card.appendChild(indicators);

    // Hover effects
    card.onmouseenter = () => {
      card.style.background = '#37373d';
    };
    card.onmouseleave = () => {
      card.style.background = 'transparent';
    };

    // Left click - launch app
    card.onclick = () => {
      api.ipc.send('kernel:app:launch', { appId: app.id });
    };

    // Right click - context menu
    card.oncontextmenu = e => {
      e.preventDefault();
      showContextMenu(app, e.clientX, e.clientY);
    };

    // Tooltip with description
    card.title = app.description || app.name;

    return card;
  }

  // ------------------------------
  // Context menu
  // ------------------------------
  function showContextMenu(app: AppInfo, x: number, y: number) {
    // Remove existing menu
    const existing = document.getElementById('app-manager-context-menu');
    if (existing) existing.remove();

    const menu = document.createElement('div');
    menu.id = 'app-manager-context-menu';
    menu.style.position = 'fixed';
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    menu.style.backgroundColor = '#1a1a1a';
    menu.style.border = '1px solid #444';
    menu.style.padding = '2px 0';
    menu.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';
    menu.style.zIndex = '9999';
    menu.style.fontFamily = 'monospace';

    const isPinned = pinnedApps.includes(app.id);
    const isOnDesktop = desktopApps.includes(app.id);

    const items: Array<{ label?: string; action?: () => void; separator?: boolean }> = [
      {
        label: 'Launch',
        action: () => api.ipc.send('kernel:app:launch', { appId: app.id }),
      },
      { separator: true },
      {
        label: isPinned ? 'Unpin from Taskbar' : 'Pin to Taskbar',
        action: () => {
          if (isPinned) {
            api.ipc.send('kernel:taskbar:unpin-app', { appId: app.id });
          } else {
            api.ipc.send('kernel:taskbar:pin-app', { appId: app.id });
          }
        },
      },
      {
        label: isOnDesktop ? 'Remove from Desktop' : 'Add to Desktop',
        action: () => {
          if (isOnDesktop) {
            api.ipc.send('desktop:remove-app', { appId: app.id });
          } else {
            api.ipc.send('desktop:add-app', { appId: app.id });
          }
        },
      },
    ];

    items.forEach(item => {
      if (item.separator) {
        const sep = document.createElement('div');
        sep.style.height = '1px';
        sep.style.background = '#444';
        sep.style.margin = '2px 0';
        menu.appendChild(sep);
      } else if (item.label && item.action) {
        const menuItem = document.createElement('div');
        menuItem.textContent = item.label;
        menuItem.style.padding = '5px 10px';
        menuItem.style.cursor = 'pointer';

        menuItem.onmouseenter = () => {
          menuItem.style.backgroundColor = '#505050';
        };
        menuItem.onmouseleave = () => {
          menuItem.style.backgroundColor = '';
        };

        const action = item.action;
        menuItem.onclick = () => {
          action();
          menu.remove();
          render();
        };

        menu.appendChild(menuItem);
      }
    });

    document.body.appendChild(menu);

    // Close on outside click
    const closeMenu = (e: MouseEvent) => {
      if (!menu.contains(e.target as Node)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    };
    setTimeout(() => document.addEventListener('click', closeMenu), 0);
  }

  // ------------------------------
  // Render apps grid
  // ------------------------------
  function render() {
    appsGrid.innerHTML = '';

    const searchTerm = searchInput.value.toLowerCase().trim();

    const filteredApps = allApps.filter(app => {
      if (!searchTerm) return true;
      return (
        app.name.toLowerCase().includes(searchTerm) ||
        app.id.toLowerCase().includes(searchTerm) ||
        (app.description && app.description.toLowerCase().includes(searchTerm))
      );
    });

    // Sort: pinned first, then alphabetically
    filteredApps.sort((a, b) => {
      const aPinned = pinnedApps.includes(a.id);
      const bPinned = pinnedApps.includes(b.id);
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      return a.name.localeCompare(b.name);
    });

    filteredApps.forEach(app => {
      const card = createAppCard(app);
      appsGrid.appendChild(card);
    });

    if (filteredApps.length === 0) {
      const empty = document.createElement('div');
      empty.textContent = 'No applications found';
      empty.style.gridColumn = '1 / -1';
      empty.style.textAlign = 'center';
      empty.style.color = '#858585';
      empty.style.padding = '40px';
      appsGrid.appendChild(empty);
    }
  }

  // ------------------------------
  // Load data
  // ------------------------------
  let dataLoaded = false;

  // Get installed apps
  api.ipc.on('app:installed-apps-response', (data: unknown) => {
    const apps = data as AppInfo[];
    allApps = apps;
    if (dataLoaded) render();
  });

  // Get pinned apps
  api.ipc.on('kernel:taskbar:pinned-apps-response', (data: unknown) => {
    const pinned = data as string[];
    pinnedApps = pinned;
    dataLoaded = true;
    render();
  });

  // Update on pin/unpin
  api.ipc.on('kernel:taskbar:app-pinned', (data: unknown) => {
    const { appId } = data as { appId: string };
    if (!pinnedApps.includes(appId)) {
      pinnedApps.push(appId);
      render();
    }
  });

  api.ipc.on('kernel:taskbar:app-unpinned', (data: unknown) => {
    const { appId } = data as { appId: string };
    pinnedApps = pinnedApps.filter(id => id !== appId);
    render();
  });

  // Desktop apps list
  api.ipc.on('desktop:apps-list', (data: unknown) => {
    const { apps } = data as { apps: string[] };
    desktopApps = apps;
    render();
  });

  // Update on desktop add/remove
  api.ipc.on('desktop:app-added', (data: unknown) => {
    const { appId } = data as { appId: string };
    if (!desktopApps.includes(appId)) {
      desktopApps.push(appId);
      render();
    }
  });

  api.ipc.on('desktop:app-removed', (data: unknown) => {
    const { appId } = data as { appId: string };
    desktopApps = desktopApps.filter(id => id !== appId);
    render();
  });

  // Search input
  searchInput.oninput = () => render();

  // Request data
  api.ipc.send('app:get-installed-apps', {});
  api.ipc.send('kernel:taskbar:get-pinned-apps', {});
  api.ipc.send('desktop:get-apps-list', {});

  // ------------------------------
  // Open window
  // ------------------------------
  api.ui.openWindow({
    title: 'App Manager',
    width: 600,
    height: 500,
    content: container,
  });
}
