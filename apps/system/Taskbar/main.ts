export default function Taskbar(api: any) {
  const taskbar = document.createElement('div');
  taskbar.id = 'taskbar';
  taskbar.style.position = 'absolute';
  taskbar.style.bottom = '0';
  taskbar.style.left = '0';
  taskbar.style.width = '100%';
  taskbar.style.height = '40px';
  taskbar.style.background = '#34495e';
  taskbar.style.display = 'flex';
  taskbar.style.alignItems = 'center';
  taskbar.style.padding = '0 10px';
  taskbar.style.color = 'white';
  taskbar.style.zIndex = '1000';

  document.body.appendChild(taskbar);

  // Register taskbar area in WorkArea service
  // This reserves 40px at the bottom for the taskbar
  api.ipc.send('workarea:register', {
    id: 'taskbar',
    area: { bottom: 40 },
  });

  api.ipc.send('taskbar:ready', {});
}
