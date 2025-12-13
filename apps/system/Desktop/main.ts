interface AppInfo {
  id: string;
  name: string;
  icon?: string;
  description?: string;
}

interface DesktopIcon {
  appId: string;
  position: { x: number; y: number };
}

export default function Desktop(api: {
  ipc: {
    send: (channel: string, data?: unknown) => void;
    on: (channel: string, callback: (data: unknown) => void) => void;
  };
  onDestroy: (callback: () => void) => void;
}) {
  const container = document.createElement('div');
  container.id = 'desktop';
  container.className = 'desktop';
  container.style.width = '100%';
  container.style.height = '100%';
  container.style.position = 'absolute';
  container.style.zIndex = '0';
  container.style.top = '0';
  container.style.left = '0';
  container.style.background = '#2c3e50';
  container.style.backgroundImage = "url('bg.png')";
  container.style.backgroundRepeat = 'no-repeat';
  container.style.backgroundSize = 'auto';
  container.style.backgroundPosition = 'center';

  document.body.appendChild(container);

  let desktopApps: DesktopIcon[] = [];
  const installedApps: Map<string, AppInfo> = new Map();
  let draggedIcon: HTMLElement | null = null;
  const dragOffset = { x: 0, y: 0 };

  // Grid settings
  const GRID_SIZE = 100; // Size of grid cell
  const GRID_ENABLED = true; // Enable snap to grid
  let gridOverlay: HTMLElement | null = null;

  // Snap position to grid
  function snapToGrid(x: number, y: number): { x: number; y: number } {
    if (!GRID_ENABLED) return { x, y };

    const snappedX = Math.round(x / GRID_SIZE) * GRID_SIZE;
    const snappedY = Math.round(y / GRID_SIZE) * GRID_SIZE;

    // Keep within bounds (don't snap into taskbar area)
    const maxX = container.clientWidth - 80;
    const maxY = container.clientHeight - 100;

    const finalX = Math.max(0, Math.min(snappedX, maxX));
    const finalY = Math.max(0, Math.min(snappedY, maxY));

    return { x: finalX, y: finalY };
  }

  // Show grid overlay
  function showGrid() {
    if (gridOverlay) return;

    gridOverlay = document.createElement('div');
    gridOverlay.style.position = 'absolute';
    gridOverlay.style.top = '0';
    gridOverlay.style.left = '0';
    gridOverlay.style.width = '100%';
    gridOverlay.style.height = '100%';
    gridOverlay.style.pointerEvents = 'none';
    gridOverlay.style.backgroundImage = `
      linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)
    `;
    gridOverlay.style.backgroundSize = `${GRID_SIZE}px ${GRID_SIZE}px`;
    gridOverlay.style.zIndex = '1';

    container.appendChild(gridOverlay);
  }

  // Hide grid overlay
  function hideGrid() {
    if (gridOverlay) {
      gridOverlay.remove();
      gridOverlay = null;
    }
  } // Create icon element
  function createIconElement(app: AppInfo, position: { x: number; y: number }): HTMLElement {
    const icon = document.createElement('div');
    icon.className = 'desktop-icon';
    icon.dataset.appId = app.id;
    icon.style.position = 'absolute';
    icon.style.left = `${position.x}px`;
    icon.style.top = `${position.y}px`;
    icon.style.width = '80px';
    icon.style.display = 'flex';
    icon.style.flexDirection = 'column';
    icon.style.alignItems = 'center';
    icon.style.cursor = 'pointer';
    icon.style.userSelect = 'none';
    icon.style.padding = '8px';
    icon.style.borderRadius = '4px';
    icon.title = app.description || app.name;

    // Icon image
    const img = document.createElement('img');
    img.src = app.icon || '/icons/default.svg';
    img.style.width = '48px';
    img.style.height = '48px';
    img.style.marginBottom = '4px';
    img.style.pointerEvents = 'none';

    // Fallback to default icon if image fails to load
    img.onerror = () => {
      if (img.src !== '/icons/default.svg') {
        img.src = '/icons/default.svg';
      }
    };

    // Label
    const label = document.createElement('div');
    label.textContent = app.name;
    label.style.color = 'white';
    label.style.fontSize = '12px';
    label.style.textAlign = 'center';
    label.style.textShadow = '1px 1px 2px rgba(0,0,0,0.8)';
    label.style.wordWrap = 'break-word';
    label.style.maxWidth = '80px';
    label.style.pointerEvents = 'none';

    icon.appendChild(img);
    icon.appendChild(label);

    // Double click to launch
    icon.addEventListener('dblclick', () => {
      api.ipc.send('kernel:app:launch', { appId: app.id });
    });

    // Drag and drop
    icon.addEventListener('mousedown', (e: MouseEvent) => {
      if (e.button !== 0) return; // Only left click
      draggedIcon = icon;
      const rect = icon.getBoundingClientRect();
      dragOffset.x = e.clientX - rect.left;
      dragOffset.y = e.clientY - rect.top;
      icon.style.opacity = '0.7';
      icon.style.zIndex = '10'; // Bring to front
      if (GRID_ENABLED) showGrid();
      e.preventDefault();
    });

    // Context menu
    icon.addEventListener('contextmenu', (e: MouseEvent) => {
      e.preventDefault();
      showContextMenu(e.clientX, e.clientY, app);
    });

    // Hover effect
    icon.addEventListener('mouseenter', () => {
      icon.style.background = 'rgba(255, 255, 255, 0.1)';
    });

    icon.addEventListener('mouseleave', () => {
      if (draggedIcon !== icon) {
        icon.style.background = 'transparent';
      }
    });

    return icon;
  }

  // Context menu
  function showContextMenu(x: number, y: number, app: AppInfo) {
    // Remove existing menu
    const existingMenu = document.querySelector('.desktop-context-menu');
    if (existingMenu) existingMenu.remove();

    const menu = document.createElement('div');
    menu.className = 'desktop-context-menu';
    menu.style.position = 'fixed';
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    menu.style.background = '#2a2a2a';
    menu.style.border = '1px solid #444';
    menu.style.borderRadius = '4px';
    menu.style.padding = '4px';
    menu.style.zIndex = '10000';
    menu.style.fontFamily = 'monospace';
    menu.style.fontSize = '13px';
    menu.style.minWidth = '180px';

    const items = [
      { label: 'Open', action: () => api.ipc.send('kernel:app:launch', { appId: app.id }) },
      { label: 'Remove from Desktop', action: () => removeFromDesktop(app.id) },
    ];

    items.forEach(item => {
      const menuItem = document.createElement('div');
      menuItem.textContent = item.label;
      menuItem.style.padding = '6px 12px';
      menuItem.style.cursor = 'pointer';
      menuItem.style.color = '#e0e0e0';

      menuItem.addEventListener('mouseenter', () => {
        menuItem.style.background = '#505050';
      });

      menuItem.addEventListener('mouseleave', () => {
        menuItem.style.background = 'transparent';
      });

      menuItem.addEventListener('click', () => {
        item.action();
        menu.remove();
      });

      menu.appendChild(menuItem);
    });

    document.body.appendChild(menu);

    // Close menu on click outside
    const closeMenu = (e: MouseEvent) => {
      if (!menu.contains(e.target as Node)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    };
    setTimeout(() => document.addEventListener('click', closeMenu), 0);
  }

  // Mouse move handler
  document.addEventListener('mousemove', (e: MouseEvent) => {
    if (!draggedIcon) return;

    const x = e.clientX - dragOffset.x;
    const y = e.clientY - dragOffset.y;

    // Keep within bounds
    const maxX = container.clientWidth - 80;
    const maxY = container.clientHeight - 100;

    draggedIcon.style.left = `${Math.max(0, Math.min(x, maxX))}px`;
    draggedIcon.style.top = `${Math.max(0, Math.min(y, maxY))}px`;
  });

  // Mouse up handler
  document.addEventListener('mouseup', () => {
    if (!draggedIcon) return;

    draggedIcon.style.opacity = '1';
    draggedIcon.style.background = 'transparent';
    draggedIcon.style.zIndex = '';

    // Hide grid overlay
    hideGrid();

    // Save new position
    const appId = draggedIcon.dataset.appId;
    if (appId) {
      const rect = draggedIcon.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      let x = rect.left - containerRect.left;
      let y = rect.top - containerRect.top;

      // Snap to grid
      const snapped = snapToGrid(x, y);
      x = snapped.x;
      y = snapped.y;

      // Update visual position
      draggedIcon.style.left = `${x}px`;
      draggedIcon.style.top = `${y}px`;

      const iconIndex = desktopApps.findIndex(icon => icon.appId === appId);
      if (iconIndex !== -1) {
        desktopApps[iconIndex].position = { x, y };
        saveDesktopApps();
      }
    }

    draggedIcon = null;
  });

  // Load desktop apps
  function loadDesktopApps() {
    api.ipc.send('desktop:get-apps');
  }

  // Save desktop apps
  function saveDesktopApps() {
    api.ipc.send('desktop:save-apps', { apps: desktopApps });
  }

  // Add app to desktop
  function addToDesktop(appId: string) {
    // Check if already on desktop
    if (desktopApps.some(icon => icon.appId === appId)) {
      return;
    }

    const app = installedApps.get(appId);
    if (!app) return;

    // Find free position
    const position = findFreePosition();

    desktopApps.push({ appId, position });
    saveDesktopApps();

    const iconElement = createIconElement(app, position);
    container.appendChild(iconElement);

    // Notify AppManager
    api.ipc.send('desktop:app-added', { appId });
  }

  // Remove app from desktop
  function removeFromDesktop(appId: string) {
    desktopApps = desktopApps.filter(icon => icon.appId !== appId);
    saveDesktopApps();

    const iconElement = container.querySelector(`[data-app-id="${appId}"]`);
    if (iconElement) iconElement.remove();

    // Notify AppManager
    api.ipc.send('desktop:app-removed', { appId });
  }

  // Find free position for new icon
  function findFreePosition(): { x: number; y: number } {
    const startX = 10;
    const startY = 10;

    for (let col = 0; col < 10; col++) {
      for (let row = 0; row < 10; row++) {
        const x = startX + col * GRID_SIZE;
        const y = startY + row * GRID_SIZE;

        // Check if position is free
        const occupied = desktopApps.some(icon => {
          const dx = Math.abs(icon.position.x - x);
          const dy = Math.abs(icon.position.y - y);
          return dx < GRID_SIZE && dy < GRID_SIZE;
        });

        if (!occupied) {
          return { x, y };
        }
      }
    }

    // Fallback
    return { x: startX, y: startY };
  }

  // Render desktop icons
  function renderDesktop() {
    // Clear existing icons
    container.querySelectorAll('.desktop-icon').forEach(icon => icon.remove());

    // Create icons
    desktopApps.forEach(desktopIcon => {
      const app = installedApps.get(desktopIcon.appId);
      if (app) {
        const iconElement = createIconElement(app, desktopIcon.position);
        container.appendChild(iconElement);
      }
    });
  }

  // IPC Handlers
  api.ipc.on('desktop:apps-response', (data: unknown) => {
    const payload = data as { apps: DesktopIcon[] };
    desktopApps = payload.apps || [];
    renderDesktop();
  });

  api.ipc.on('app:installed-apps-response', (data: unknown) => {
    const apps = data as AppInfo[];
    installedApps.clear();
    apps.forEach(app => installedApps.set(app.id, app));
    renderDesktop();
  });

  api.ipc.on('desktop:add-app', (data: unknown) => {
    const payload = data as { appId: string };
    addToDesktop(payload.appId);
  });

  api.ipc.on('desktop:remove-app', (data: unknown) => {
    const payload = data as { appId: string };
    removeFromDesktop(payload.appId);
  });

  // Initialize
  loadDesktopApps();
  api.ipc.send('app:get-installed-apps');

  // Notify ready
  api.ipc.send('desktop:ready', {});

  // Send current apps list
  api.ipc.on('desktop:get-apps-list', () => {
    api.ipc.send('desktop:apps-list', { apps: desktopApps.map(icon => icon.appId) });
  });

  // Register cleanup callback
  api.onDestroy(() => {
    container.remove();
  });
}
