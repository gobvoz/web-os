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
    api.ipc.send('app:launch', { id: 'Settings' });
  };

  container.appendChild(settingsIcon);
  document.body.appendChild(container);

  api.ipc.send('desktop:ready', {});
}
