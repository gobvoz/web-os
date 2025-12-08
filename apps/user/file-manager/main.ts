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
  container.appendChild(explorer);

  // tree panel (left panel)
  const treePanel = document.createElement('div');
  treePanel.style.width = '220px';
  treePanel.style.borderRight = '1px solid #404040';
  treePanel.style.overflowY = 'auto';
  treePanel.style.padding = '5px';
  explorer.appendChild(treePanel);

  // files panel (right panel)
  const filePanel = document.createElement('div');
  filePanel.style.flex = '1';
  filePanel.style.overflowY = 'auto';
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

    const children = await getChildren(parentPath);
    children.sort((a, b) =>
      a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1,
    );

    for (const child of children) {
      const div = document.createElement('div');
      div.textContent = child.name;
      div.style.cursor = child.type === 'dir' ? 'pointer' : 'default';
      div.style.paddingLeft = `${level * 16}px`;
      div.style.userSelect = 'none';

      // highlight active folder
      div.style.background = child.path === currentPath ? '#404040' : 'transparent';

      div.onmouseenter = () => (div.style.background = '#505050');
      div.onmouseleave = () =>
        (div.style.background = child.path === currentPath ? '#404040' : 'transparent');
      if (child.type === 'dir') {
        div.onclick = () => navigate(child.path);
      }

      containerDiv.appendChild(div);

      // if folder is expanded — render its children
      if (child.type === 'dir' && expandedPaths.has(child.path)) {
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
      div.style.cursor = 'pointer';
      div.style.padding = '2px 0';

      div.onclick = () => {
        if (child.type === 'dir') navigate(child.path);
        else api.ipc.send('open-file', { path: child.path }, 'app:file-manager');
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

  // ------------------------------
  // Action bar buttons
  // ------------------------------
  const btnNewFolder = document.createElement('button');
  btnNewFolder.textContent = 'New Folder';
  btnNewFolder.onclick = async () => {
    const name = prompt('Folder name:');
    if (!name) return;
    await api.vfs.mkdir(currentPath + '/' + name);
    await navigate(currentPath);
  };
  actionBar.appendChild(btnNewFolder);

  const btnSort = document.createElement('button');
  btnSort.textContent = 'Sort A-Z';
  btnSort.onclick = () => {
    sortAsc = !sortAsc;
    btnSort.textContent = sortAsc ? 'Sort A-Z' : 'Sort Z-A';
    renderFileList();
  };
  actionBar.appendChild(btnSort);

  // ------------------------------
  // Initialization
  // ------------------------------
  await navigate('/');
}
