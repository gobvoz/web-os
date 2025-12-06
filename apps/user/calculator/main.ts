export default function (api: any) {
  api.ui.openWindow({
    title: 'Calculator (App Runtime)',
    content: document.createTextNode('Calculator App.'),
  });

  api.ipc.send('boot', { time: Date.now() });
}
