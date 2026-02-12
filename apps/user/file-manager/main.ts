import './style.css';

export default async function (api: any) {
  // ------------------------------
  // UI component setup
  // ------------------------------
  const container = document.createElement('div');
  container.style.height = '100%';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.fontFamily = 'monospace';

  // Action bar
  const actionBar = document.createElement('div');
  actionBar.style.height = '30px';
  actionBar.style.borderBottom = '1px solid #404040';
  actionBar.style.display = 'flex';
  actionBar.style.alignItems = 'center';
  actionBar.style.padding = '0 5px';
  container.appendChild(actionBar);

  // Breadcrumbs
  const breadcrumbBar = document.createElement('div');
  breadcrumbBar.style.height = '30px';
  breadcrumbBar.style.borderBottom = '1px solid #404040';
  breadcrumbBar.style.display = 'flex';
  breadcrumbBar.style.alignItems = 'center';
  breadcrumbBar.style.padding = '0 5px';
  container.appendChild(breadcrumbBar);

  // explorer panel (tree + file panel)
  const explorer = document.createElement('div');
  explorer.style.display = 'flex';
  explorer.style.flex = '1';
  explorer.style.overflow = 'hidden';
  container.appendChild(explorer);

  // tree panel (left panel)
  const treePanel = document.createElement('div');
  treePanel.style.width = '220px';
  treePanel.style.flexShrink = '0';
  treePanel.style.borderRight = '1px solid #404040';
  treePanel.style.overflowY = 'auto';
  treePanel.style.padding = '5px';
  treePanel.style.height = '100%';
  explorer.appendChild(treePanel);

  // files panel (right panel)
  const filePanel = document.createElement('div');
  filePanel.style.display = 'flex';
  filePanel.style.flexDirection = 'column';
  filePanel.style.flexGrow = '1';
  filePanel.style.flexWrap = 'wrap';
  filePanel.style.alignContent = 'flex-start';
  filePanel.style.overflowX = 'auto';
  filePanel.style.overflowY = 'hidden';
  filePanel.style.height = '100%';
  filePanel.style.padding = '5px';
  explorer.appendChild(filePanel);

  // ------------------------------
  // create window
  // ------------------------------
  api.ui.openWindow({
    title: 'File Manager',
    width: 900,
    height: 550,
    content: container,
  });

  // ------------------------------
  // State variables (without reactive framework)
  // ------------------------------
  let currentPath = '/';
  let sortAsc = true;
  const expandedPaths = new Set<string>();

  // ------------------------------
  // Helper functions
  // ------------------------------

  // TODO: move it to VFS utils
  // ------------------------------
  // Sanitize file name
  // ------------------------------
  function sanitizeFileName(name: string): string | null {
    if (!name) return null;

    name = name.trim();

    const valid = name.match(/^[a-zA-Z0-9_.\-() [\]{}]+$/);
    if (!valid) {
      return null;
    }

    if (name.length > 32) {
      return null;
    }

    return name;
  }
  // ------------------------------
  // Get children of a directory
  // ------------------------------
  async function getChildren(path: string) {
    const names = await api.vfs.readdir(path);
    const stats = await Promise.all(
      names.map(name => api.vfs.stat(path === '/' ? '/' + name : path + '/' + name)),
    );

    return stats.filter(Boolean);
  }

  // ------------------------------
  // Expand tree to the specified path
  // ------------------------------
  function expandTreeTo(path: string) {
    expandedPaths.clear();
    const segments = path.split('/').filter(Boolean);
    let p = '';

    for (const s of segments) {
      p = p ? p + '/' + s : '/' + s;
      expandedPaths.add(p);
    }
  }

  // ------------------------------
  // Navigation function
  // ------------------------------
  async function navigate(path: string) {
    currentPath = path;
    expandTreeTo(path);

    await renderTree();
    renderBreadcrumbs();
    await renderFileList();
  }

  // ------------------------------
  // Render tree view
  // ------------------------------
  async function renderTree(parentPath = '/', containerDiv = treePanel, level = 0) {
    if (level === 0) containerDiv.innerHTML = '';

    const children = (await getChildren(parentPath))
      .filter(c => c.type === 'dir')
      .sort((a, b) =>
        a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1,
      );

    for (const child of children) {
      const div = document.createElement('div');
      div.textContent = child.name;
      div.style.paddingLeft = `${level * 16}px`;
      div.style.userSelect = 'none';
      div.style.paddingTop = '2px';
      div.style.paddingBottom = '2px';

      // highlight active folder
      div.style.background = child.path === currentPath ? '#404040' : 'transparent';

      div.onmouseenter = () => (div.style.background = '#505050');
      div.onmouseleave = () =>
        (div.style.background = child.path === currentPath ? '#404040' : 'transparent');

      div.onclick = () => navigate(child.path);

      containerDiv.appendChild(div);

      // if folder is expanded — render its children
      if (expandedPaths.has(child.path)) {
        await renderTree(child.path, containerDiv, level + 1);
      }
    }
  }

  // ------------------------------
  // Render file list
  // ------------------------------
  async function renderFileList() {
    filePanel.innerHTML = '';

    const children = await getChildren(currentPath);
    children.sort((a, b) => {
      if (a.type === b.type) {
        return sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
      }
      return a.type === 'dir' ? -1 : 1;
    });

    for (const child of children) {
      const div = document.createElement('div');
      div.textContent = child.name + (child.type === 'dir' ? '/' : '');
      div.className = 'file-item';

      div.ondblclick = () => {
        if (child.type === 'dir') navigate(child.path);
        else api.ipc.send('open-file', { path: child.path }, 'app:file-manager');
      };

      div.oncontextmenu = async e => {
        e.preventDefault();

        const menuItems: Array<{ label?: string; action?: () => void; separator?: boolean }> = [
          { label: 'Rename', action: () => renameFile(child) },
          { label: 'Delete', action: () => deleteFile(child) },
          { label: 'Properties', action: () => showProperties(child) },
          { separator: true },
        ];

        // App integration: detect manifest.json or app folder
        const appFolder = await detectAppFolder(child);
        if (appFolder) {
          menuItems.unshift(
            { label: '▶ Run App', action: () => runApp(appFolder) },
            { label: '⬇ Install App', action: () => installApp(appFolder) },
            { separator: true },
          );
        }

        createContextMenu(menuItems, e.clientX, e.clientY);
      };

      filePanel.appendChild(div);
    }
  }

  // ------------------------------
  // Render breadcrumbs
  // ------------------------------
  function renderBreadcrumbs() {
    breadcrumbBar.innerHTML = '';

    const rootLink = document.createElement('span');
    rootLink.textContent = 'Root';
    rootLink.style.cursor = 'pointer';
    rootLink.onclick = () => navigate('/');
    breadcrumbBar.appendChild(rootLink);

    const parts = currentPath.split('/').filter(Boolean);
    let pathSoFar = '';

    parts.forEach(part => {
      const sep = document.createElement('span');
      sep.textContent = ' / ';
      breadcrumbBar.appendChild(sep);

      pathSoFar = pathSoFar ? pathSoFar + '/' + part : '/' + part;
      const localPath = pathSoFar; // ← фикс!

      const span = document.createElement('span');
      span.textContent = part;
      span.style.cursor = 'pointer';

      span.onclick = () => navigate(localPath); // ← используем копию
      breadcrumbBar.appendChild(span);
    });
  }

  function createContextMenu(
    items: Array<{ label?: string; action?: () => void; separator?: boolean }>,
    x: number,
    y: number,
  ) {
    // remove old menu if exists
    const oldMenu = document.getElementById('context-menu');
    if (oldMenu) oldMenu.remove();

    const menu = document.createElement('div');
    menu.id = 'context-menu';
    menu.style.position = 'fixed';
    menu.style.top = `${y}px`;
    menu.style.left = `${x}px`;
    menu.style.backgroundColor = '#1a1a1a';
    menu.style.border = '1px solid #444';
    menu.style.padding = '2px 0';
    menu.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';
    menu.style.zIndex = '9999';
    menu.style.fontFamily = 'monospace';

    items.forEach(item => {
      if (item.separator) {
        const sep = document.createElement('div');
        sep.style.height = '1px';
        sep.style.background = '#444';
        sep.style.margin = '2px 0';
        menu.appendChild(sep);
      } else {
        const div = document.createElement('div');
        div.textContent = item.label;
        div.style.padding = '5px 10px';
        div.style.cursor = 'pointer';

        div.onmouseenter = () => (div.style.backgroundColor = '#505050');
        div.onmouseleave = () => (div.style.backgroundColor = '');
        div.onclick = () => {
          item.action();
          menu.remove();
        };

        menu.appendChild(div);
      }
    });

    document.body.appendChild(menu);

    // remove menu on outside click
    const removeMenu = (e: MouseEvent) => {
      if (!menu.contains(e.target as Node)) {
        menu.remove();
        document.removeEventListener('click', removeMenu);
      }
    };
    document.addEventListener('click', removeMenu);
  }

  // ------------------------------
  // Action bar buttons
  // ------------------------------
  const btnNewFolder = api.ui.Button({
    label: 'New Folder',
    size: 'sm',
    onClick: async () => {
      const nameRaw = await api.ui.dialog.prompt('Folder name:', '');
      const name = sanitizeFileName(nameRaw ?? '');
      if (!name) {
        await api.ui.dialog.alert('Invalid folder name!');
        return;
      }

      const newPath = currentPath === '/' ? `/${name}` : `${currentPath}/${name}`;
      await api.vfs.mkdir(newPath);
      await navigate(currentPath);
    },
  });
  actionBar.appendChild(btnNewFolder);

  const btnNewFile = api.ui.Button({
    label: 'New File',
    size: 'sm',
    onClick: async () => {
      const nameRaw = await api.ui.dialog.prompt('File name:', '');
      const name = sanitizeFileName(nameRaw ?? '');
      if (!name) {
        await api.ui.dialog.alert('Invalid file name!');
        return;
      }

      const fullPath = currentPath === '/' ? '/' + name : currentPath + '/' + name;

      await api.vfs.writeFile(fullPath, '');
      renderFileList();
      renderTree();
    },
  });
  actionBar.appendChild(btnNewFile);

  // Upload File button
  const btnUpload = api.ui.Button({
    label: 'Upload File',
    size: 'sm',
    onClick: () => fileInput.click(),
  });

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.multiple = true;
  fileInput.style.display = 'none';

  fileInput.onchange = async (e: Event) => {
    const files = (e.target as HTMLInputElement).files;
    if (!files || files.length === 0) return;

    for (const file of files) {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        const fullPath = currentPath === '/' ? '/' + file.name : currentPath + '/' + file.name;

        await api.vfs.writeFile(fullPath, uint8Array);
      } catch (err) {
        console.error('Failed to upload file:', file.name, err);
        alert(`Failed to upload ${file.name}: ${err}`);
      }
    }

    // Clear input to allow re-uploading the same file
    fileInput.value = '';

    // Refresh view
    await navigate(currentPath);
  };

  actionBar.appendChild(btnUpload);

  const btnSort = api.ui.Button({
    label: 'Sort A-Z',
    size: 'sm',
    onClick: () => {
      sortAsc = !sortAsc;
      btnSort.textContent = sortAsc ? 'Sort A-Z' : 'Sort Z-A';
      renderFileList();
    },
  });
  actionBar.appendChild(btnSort);

  // ------------------------------
  // File operations
  // ------------------------------
  async function renameFile(file: any) {
    const newNameRaw = await api.ui.dialog.prompt('New name:', file.name);
    const newName = sanitizeFileName(newNameRaw ?? '');
    if (!newName) {
      await api.ui.dialog.alert('Invalid file name!');
      return;
    }

    try {
      await api.vfs.rename(file.path, newName);
      await navigate(currentPath);
    } catch (err) {
      console.error('Rename failed:', err);
      await api.ui.dialog.alert('Failed to rename. See console for details.');
    }
  }

  async function deleteFile(file: any) {
    const confirmed = await api.ui.dialog.confirm(
      `Are you sure you want to delete "${file.name}"?`,
    );
    if (!confirmed) return;

    if (file.type === 'dir') {
      await api.vfs.rm(file.path, { recursive: true });
    } else {
      await api.vfs.rm(file.path);
    }
    await navigate(currentPath);
  }

  async function showProperties(file: any) {
    const stats = await api.vfs.stat(file.path);
    await api.ui.dialog.alert(
      `Name: ${stats.name}\nType: ${stats.type}\nPath: ${stats.path}\nSize: ${
        stats.size
      } bytes\nCreated: ${new Date(stats.createdAt).toLocaleString()}\nModified: ${new Date(
        stats.modifiedAt,
      ).toLocaleString()}`,
    );
  }

  // ------------------------------
  // App detection & launch
  // ------------------------------

  /**
   * Detect if a file/folder is an app (has manifest.json).
   * Returns the app folder path, or null if not an app.
   */
  async function detectAppFolder(child: any): Promise<string | null> {
    if (child.type === 'file' && child.name === 'manifest.json') {
      // manifest.json itself — app folder is the parent
      const parent = child.path.substring(0, child.path.lastIndexOf('/')) || '/';
      return parent;
    }

    if (child.type === 'dir') {
      // Check if folder contains manifest.json
      const manifestPath = child.path + '/manifest.json';
      const content = await api.vfs.readFile(manifestPath);
      if (content) return child.path;
    }

    return null;
  }

  async function runApp(appFolder: string) {
    try {
      const result = await api.shell.execute(`app run ${appFolder}`);
      if (result.exitCode !== 0) {
        await api.ui.dialog.alert(`Run failed: ${result.stderr}`);
      }
    } catch (err) {
      await api.ui.dialog.alert(`Error: ${err}`);
    }
  }

  async function installApp(appFolder: string) {
    try {
      const result = await api.shell.execute(`app install ${appFolder}`);
      if (result.exitCode !== 0) {
        await api.ui.dialog.alert(`Install failed: ${result.stderr}`);
      } else {
        await api.ui.dialog.alert(result.stdout);
      }
    } catch (err) {
      await api.ui.dialog.alert(`Error: ${err}`);
    }
  }

  // ------------------------------
  // Initialization
  // ------------------------------
  await navigate('/');
}
