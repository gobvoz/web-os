export default function Desktop(api: any) {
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

  // Settings Icon
  const settingsIcon = document.createElement('div');
  settingsIcon.innerText = 'Settings';
  settingsIcon.style.width = '80px';
  settingsIcon.style.height = '80px';
  settingsIcon.style.margin = '10px';
  settingsIcon.style.background = '#34495e';
  settingsIcon.style.color = 'white';
  settingsIcon.style.display = 'flex';
  settingsIcon.style.alignItems = 'center';
  settingsIcon.style.justifyContent = 'center';
  settingsIcon.style.cursor = 'pointer';

  settingsIcon.onclick = () => {
    api.ipc.send('app:start', { id: 'Settings' });
  };

  // file manager icon
  const fileManagerIcon = document.createElement('div');
  fileManagerIcon.innerText = 'File Manager';
  fileManagerIcon.style.width = '80px';
  fileManagerIcon.style.height = '80px';
  fileManagerIcon.style.margin = '10px';
  fileManagerIcon.style.background = '#34495e';
  fileManagerIcon.style.color = 'white';
  fileManagerIcon.style.display = 'flex';
  fileManagerIcon.style.alignItems = 'center';
  fileManagerIcon.style.justifyContent = 'center';
  fileManagerIcon.style.cursor = 'pointer';

  fileManagerIcon.onclick = () => {
    api.ipc.send('app:start', { id: 'file-manager' });
  };

  container.appendChild(settingsIcon);
  container.appendChild(fileManagerIcon);
  document.body.appendChild(container);

  // Register cleanup callback
  api.onDestroy(() => {
    container.remove();
  });

  api.ipc.send('desktop:ready', {});
}
