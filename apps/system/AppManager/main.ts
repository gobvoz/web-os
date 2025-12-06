export default function AppManager(api: any) {
  api.ipc.systemOn('app:launch', (payload: { id: string }) => {
    console.log('AppManager: launch', payload.id);
  });

  api.ipc.systemOn('kernel:process:kill', (payload: { pid: string }) => {
    console.log('AppManager: process kill', payload.pid);
  });

  api.ipc.send('appmanager:ready', {});
}
