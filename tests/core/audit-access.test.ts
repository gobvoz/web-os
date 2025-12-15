import { test, expect } from 'vitest';
import { Kernel } from '@core/kernel/kernel';
import { EventBus } from '@core/ipc/event-bus';

test('audit:get-logs - only system sender receives response', async () => {
  const kernel = new Kernel();

  // Register EventBus manually so initAuditLogger can attach handlers
  kernel.services.registerInstance('events', new EventBus());

  // Call private initAuditLogger (cast to any) to register handlers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (kernel as any).initAuditLogger();

  const events = await kernel.getService<EventBus>('events');

  // Helper to wait for response or timeout
  function waitForResponse(channel: string, timeout = 200) {
    return new Promise<any>((resolve, reject) => {
      let called = false;
      const handler = (data: any) => {
        if (called) return;
        called = true;
        resolve(data);
      };

      events.on(channel, handler);

      setTimeout(() => {
        if (!called) {
          // cleanup
          events.off(channel, handler as any);
          resolve(null);
        }
      }, timeout);
    });
  }

  const respChannel = `test:resp:${crypto.randomUUID()}`;

  // 1) Send as app:5 -> should NOT receive response
  const p1 = waitForResponse(respChannel, 150);
  await events.emit('audit:get-logs', { filter: {}, responseChannel: respChannel }, 'app:5');
  const r1 = await p1;
  expect(r1).toBeNull();

  // 2) Send as system:audit-viewer -> should receive an array response
  const respChannel2 = `test:resp:${crypto.randomUUID()}`;
  const p2 = waitForResponse(respChannel2, 500);
  await events.emit(
    'audit:get-logs',
    { filter: {}, responseChannel: respChannel2 },
    'system:audit-viewer',
  );
  const r2 = await p2;
  expect(Array.isArray(r2)).toBe(true);
});
