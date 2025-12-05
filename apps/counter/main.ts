export default function (api: any) {
  let counter = 0;

  const content = document.createElement('div');
  content.textContent = `0`;
  content.style.textAlign = 'center';
  content.style.fontSize = '24px';
  content.style.padding = '20px 0';
  content.style.fontFamily = 'monospace';

  const win = api.ui.openWindow({
    title: 'Counter',
    width: 120,
    height: 100,
    content,
  });

  // subscribe to state changes
  win.state.subscribe((value: any) => {
    content.textContent = `${value}`;
  });

  // update state
  setInterval(() => (win.state.value = ++counter), 1000);

  api.ipc.send('boot', { time: Date.now() }, 'app:counter');
}
