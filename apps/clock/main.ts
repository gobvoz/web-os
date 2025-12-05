export default function (api: any) {
  const content = document.createElement('div');
  const time = document.createElement('div');
  const date = document.createElement('div');
  content.appendChild(time);
  content.appendChild(date);

  content.style.display = 'flex';
  content.style.flexDirection = 'column';
  content.style.justifyContent = 'center';
  content.style.alignItems = 'center';

  time.style.textAlign = 'center';
  time.style.fontSize = '24px';
  time.style.padding = '5px 0';
  time.style.fontFamily = 'monospace';

  date.style.textAlign = 'center';
  date.style.fontSize = '14px';
  date.style.fontFamily = 'monospace';

  // subscribe to state changes
  let showColon = true;

  const win = api.ui.openWindow({
    title: 'Clock',
    width: 200,
    height: 100,
    content,
  });

  const updateTime = (value: Date) => {
    const HH = value.getHours().toString().padStart(2, '0');
    const MM = value.getMinutes().toString().padStart(2, '0');
    const SS = value.getSeconds().toString().padStart(2, '0');

    showColon = !showColon;
    const colon = showColon ? ':' : ' ';

    // update content
    time.textContent = `${HH}${colon}${MM}${colon}${SS}`;
    date.textContent = value.toDateString();
  };

  // update state
  setInterval(() => (win.state.value = new Date()), 500);

  // subscribe to state changes
  win.state.subscribe(updateTime);

  api.ipc.send('boot', { time: Date.now() }, 'app:clock');
}
