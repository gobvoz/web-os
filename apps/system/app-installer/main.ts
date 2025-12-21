import type { AppAPI } from '@sdk/types/app-api';

export default async function (api: AppAPI) {
  const { Text, Button, Input, Card, Stack, Separator } = api.ui;

  let currentPath = '';

  type PendingInstall = {
    id: string;
    appId: string;
    manifest?: { name?: string };
    source?: string;
    status?: string;
  };

  const listContainer = Stack({
    direction: 'vertical',
    gap: 'sm',
  });
  listContainer.style.flex = '1';
  listContainer.style.overflow = 'auto';

  const logContainer = Stack({
    direction: 'vertical',
    gap: 'sm',
  });
  logContainer.style.flex = '1';
  logContainer.style.overflow = 'auto';

  function generateLogMessage(msg: string) {
    const logMessage = Text({
      children: `[${new Date().toLocaleTimeString()}] ${msg}`,
      size: 'sm',
    });

    logContainer.appendChild(logMessage);
    logContainer.scrollTop = logContainer.scrollHeight;
  }

  async function refreshPending() {
    listContainer.innerHTML = 'Loading...';
    const responseChannel = `installer:pending-response:${crypto.randomUUID()}`;
    api.ipc.on(responseChannel, (data: unknown) => {
      const payload = data as { pending?: PendingInstall[] } | undefined;
      const pending = Array.isArray(payload?.pending) ? payload!.pending : [];
      renderPending(pending);
    });
    api.ipc.send('installer:list-pending', { responseChannel });
  }

  function renderPending(items: PendingInstall[]) {
    listContainer.innerHTML = '';
    if (items.length === 0) {
      listContainer.appendChild(Text({ children: 'No pending installs.', variant: 'muted' }));
      return;
    }

    for (const it of items) {
      const title = Text({
        children: `ID: ${it.appId} - name: ${it.manifest?.name || ''}`,
        weight: 'medium',
      });

      const meta = Text({
        children: `installId: ${it.id} • source: ${it.source} • status: ${it.status}`,
        size: 'sm',
        variant: 'muted',
      });

      const approveBtn = Button({
        label: 'Approve',
        size: 'sm',
        variant: 'primary',
        onClick: () => approveInstall(it.id),
      });

      const rejectBtn = Button({
        label: 'Reject',
        size: 'sm',
        variant: 'danger',
        onClick: () => rejectInstall(it.id),
      });

      const textContainer = Stack({
        direction: 'vertical',
        gap: 'sm',
        children: [title, meta],
      });

      const actionContainer = Stack({
        direction: 'horizontal',
        gap: 'sm',
        children: [approveBtn, rejectBtn],
      });

      const cardContainer = Stack({
        direction: 'horizontal',
        justify: 'space-between',
        align: 'center',
        children: [textContainer, actionContainer],
      });

      const card = Card({ padding: 'sm', variant: 'bordered', children: [cardContainer] });

      listContainer.appendChild(card);
    }
  }

  async function approveInstall(installId: string) {
    const responseChannel = `installer:approve:resp:${crypto.randomUUID()}`;
    api.ipc.on(responseChannel, (data: unknown) => {
      generateLogMessage(`approve response: ${JSON.stringify(data)}`);
      setTimeout(refreshPending, 300);
    });
    api.ipc.send('installer:approve', { installId, responseChannel });
  }

  async function rejectInstall(installId: string) {
    const responseChannel = `installer:reject:resp:${crypto.randomUUID()}`;
    api.ipc.on(responseChannel, (data: unknown) => {
      generateLogMessage(`reject response: ${JSON.stringify(data)}`);
      setTimeout(refreshPending, 300);
    });
    api.ipc.send('installer:reject', { installId, responseChannel });
  }

  const header = Text({ children: 'App Installer', size: 'xl', weight: 'bold' });
  const refreshBtn = Button({
    label: 'Refresh',
    onClick: refreshPending,
  });
  const headerContainer = Stack({
    direction: 'horizontal',
    gap: 'sm',
    justify: 'space-between',
    children: [header, refreshBtn],
  });

  const pathInput = Input({
    placeholder: '/apps/dev/my-test-app/manifest.json',
    fullWidth: true,
    onChange: (value: string) => {
      currentPath = value;
    },
    onEnter: (value: string) => {
      currentPath = value;
      installBtnHandler();
    },
  });
  const installBtn = Button({
    label: 'Install',
    onClick: installBtnHandler,
  });
  const controlsContainer = Stack({
    direction: 'horizontal',
    gap: 'sm',
    children: [pathInput, installBtn],
  });

  async function installBtnHandler() {
    // install and refresh using component callbacks
    const path = currentPath?.trim();
    if (!path) return alert('Enter manifest path in VFS');
    const responseChannel = `installer:install-response:${crypto.randomUUID()}`;
    api.ipc.on(responseChannel, (data: unknown) => {
      generateLogMessage(`install response: ${JSON.stringify(data)}`);
      setTimeout(refreshPending, 300);
    });
    api.ipc.send('installer:install-from-vfs', { path, source: 'vfs', responseChannel });
  }

  // Initial load
  refreshPending();

  // Build final content
  const content = Stack({
    direction: 'vertical',
    gap: 'md',
    children: [headerContainer, controlsContainer, listContainer, Separator({}), logContainer],
  });
  content.style.height = '100%';

  api.ui.openWindow({ title: 'App Installer', content: content, width: 700, height: 520 });
}
