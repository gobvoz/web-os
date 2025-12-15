import type { AppAPI } from '@sdk/types/app-api';

type AuditEntry = {
  timestamp: number;
  appId: string;
  appName: string;
  operation: string;
  path: string;
  allowed: boolean;
  reason?: string;
};

function formatTime(ts: number) {
  const d = new Date(ts);
  return d.toLocaleString();
}

export default async function (api: AppAPI) {
  const container = document.createElement('div');
  container.style.padding = '16px';
  container.style.fontFamily = 'Arial, sans-serif';
  container.style.height = '100%';
  container.style.overflow = 'hidden';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';

  const header = document.createElement('h2');
  header.textContent = 'Audit Viewer (MVP)';
  container.appendChild(header);

  // Last request sender indicator (for debugging)
  const senderLabel = document.createElement('div');
  senderLabel.style.fontSize = '12px';
  senderLabel.style.color = '#666';
  senderLabel.style.marginBottom = '8px';
  senderLabel.textContent = 'Last request sender: (none)';
  container.appendChild(senderLabel);

  // Controls
  const controls = document.createElement('div');
  controls.style.display = 'flex';
  controls.style.gap = '8px';
  controls.style.alignItems = 'center';
  controls.style.marginBottom = '12px';

  const onlyDeniedLabel = document.createElement('label');
  const onlyDenied = document.createElement('input');
  onlyDenied.type = 'checkbox';
  onlyDenied.checked = true; // MVP: show denied by default
  onlyDenied.style.marginRight = '6px';
  onlyDeniedLabel.appendChild(onlyDenied);
  onlyDeniedLabel.appendChild(document.createTextNode('Only denied'));
  controls.appendChild(onlyDeniedLabel);

  const appIdInput = document.createElement('input');
  appIdInput.placeholder = 'Filter by appId (optional)';
  appIdInput.style.padding = '6px';
  appIdInput.style.flex = '1';
  controls.appendChild(appIdInput);

  const refreshBtn = document.createElement('button');
  refreshBtn.textContent = 'Refresh';
  refreshBtn.style.padding = '6px 10px';
  controls.appendChild(refreshBtn);

  const exportBtn = document.createElement('button');
  exportBtn.textContent = 'Export JSON';
  exportBtn.style.padding = '6px 10px';
  controls.appendChild(exportBtn);

  const clearBtn = document.createElement('button');
  clearBtn.textContent = 'Clear logs';
  clearBtn.style.padding = '6px 10px';
  clearBtn.style.marginLeft = '8px';
  controls.appendChild(clearBtn);

  container.appendChild(controls);

  const listContainer = document.createElement('div');
  listContainer.style.height = '100%';
  listContainer.style.overflow = 'auto';
  container.appendChild(listContainer);

  function renderTable(items: AuditEntry[]) {
    listContainer.innerHTML = '';

    const table = document.createElement('table');
    table.style.width = '100%';
    table.style.borderCollapse = 'collapse';
    table.style.tableLayout = 'fixed';
    table.style.wordBreak = 'break-word';
    table.style.overflowWrap = 'break-word';
    table.style.fontSize = '14px';

    const thead = document.createElement('thead');
    thead.innerHTML = `
      <tr style="text-align:left; border-bottom: 1px solid #888888;">
        <th style="padding:8px; min-width:160px; width:10%">Timestamp</th>
        <th style="padding:8px; min-width:140px; width:15%">App</th>
        <th style="padding:8px; min-width:120px; width:15%">Operation</th>
        <th style="padding:8px; width:40%">Path</th>
        <th style="padding:8px; min-width:200px; width:20%">Reason</th>
      </tr>
    `;
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    for (const it of items) {
      const tr = document.createElement('tr');
      tr.style.borderBottom = '1px solid #888888';

      const tdTime = document.createElement('td');
      tdTime.style.padding = '8px';
      tdTime.textContent = formatTime(it.timestamp);
      tr.appendChild(tdTime);

      const tdApp = document.createElement('td');
      tdApp.style.padding = '8px';
      tdApp.textContent = `${it.appName} (${it.appId})`;
      tr.appendChild(tdApp);

      const tdOp = document.createElement('td');
      tdOp.style.padding = '8px';
      tdOp.textContent = it.operation;
      tr.appendChild(tdOp);

      const tdPath = document.createElement('td');
      tdPath.style.padding = '8px';
      tdPath.textContent = it.path;
      tr.appendChild(tdPath);

      const tdReason = document.createElement('td');
      tdReason.style.padding = '8px';
      tdReason.textContent = it.reason || '';
      tr.appendChild(tdReason);

      tbody.appendChild(tr);
    }

    table.appendChild(tbody);
    listContainer.appendChild(table);
  }

  async function fetchLogs() {
    const filter: Record<string, unknown> = {};
    if (onlyDenied.checked) filter.allowed = false;
    if (appIdInput.value.trim()) filter.appId = appIdInput.value.trim();

    // Show the expected sender for system apps (helps debugging)
    senderLabel.textContent = 'Last request sender: system:audit-viewer';

    const responseChannel = `audit:logs:resp:${crypto.randomUUID()}`;
    // Listen for response once
    const onResp = (data: unknown) => {
      const items = Array.isArray(data) ? (data as AuditEntry[]) : [];
      renderTable(items);
    };

    api.ipc.on(responseChannel, (data: unknown) => onResp(data));
    api.ipc.send('audit:get-logs', { filter, responseChannel });
  }

  refreshBtn.onclick = () => fetchLogs();

  exportBtn.onclick = async () => {
    const filter: Record<string, unknown> = {};
    if (onlyDenied.checked) filter.allowed = false;
    if (appIdInput.value.trim()) filter.appId = appIdInput.value.trim();

    const responseChannel = `audit:logs:export:${crypto.randomUUID()}`;
    api.ipc.on(responseChannel, (data: unknown) => {
      const items = Array.isArray(data) ? (data as AuditEntry[]) : [];
      const json = JSON.stringify(items, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
    api.ipc.send('audit:get-logs', { filter, responseChannel });
  };

  clearBtn.onclick = () => {
    if (!confirm('Clear all audit logs? This cannot be undone.')) return;
    api.ipc.send('audit:clear-logs', {});
    // Refresh view
    setTimeout(fetchLogs, 200);
  };

  // Initial load
  await fetchLogs();

  const _win = api.ui.openWindow({
    title: 'Audit Viewer',
    content: container,
    width: 900,
    height: 600,
  });
}
