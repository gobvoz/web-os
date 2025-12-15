import { test, expect } from 'vitest';
import { Kernel } from '@core/kernel/kernel';
import { EventBus } from '@core/ipc/event-bus';

test('audit:get-stats - only system sender receives stats and values are correct', async () => {
  const kernel = new Kernel();

  // Register EventBus manually so initAuditLogger can attach handlers
  kernel.services.registerInstance('events', new EventBus());

  // Initialize AuditLogger handlers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (kernel as any).initAuditLogger();

  const events = await kernel.getService<EventBus>('events');
  const auditLogger = await kernel.getService<any>('auditLogger');

  // Populate audit logs with some entries
  auditLogger.log({
    appId: 'app:A',
    appName: 'App A',
    operation: 'read',
    path: '/tmp/a',
    allowed: true,
  });
  auditLogger.log({
    appId: 'app:B',
    appName: 'App B',
    operation: 'write',
    path: '/tmp/b',
    allowed: false,
    reason: 'No write permission',
  });
  auditLogger.log({
    appId: 'app:A',
    appName: 'App A',
    operation: 'write',
    path: '/tmp/a',
    allowed: false,
    reason: 'No write permission',
  });

  function waitForResponse(channel: string, timeout = 200) {
    return new Promise<any>(resolve => {
      let called = false;
      const handler = (data: any) => {
        if (called) return;
        called = true;
        resolve(data);
      };

      events.on(channel, handler);

      setTimeout(() => {
        if (!called) {
          events.off(channel, handler as any);
          resolve(null);
        }
      }, timeout);
    });
  }

  // Non-system sender should not receive a response
  const respChannel = `test:resp:${crypto.randomUUID()}`;
  const p1 = waitForResponse(respChannel, 150);
  await events.emit('audit:get-stats', { responseChannel: respChannel }, 'app:9');
  const r1 = await p1;
  expect(r1).toBeNull();

  // System sender should receive stats
  const respChannel2 = `test:resp:${crypto.randomUUID()}`;
  const p2 = waitForResponse(respChannel2, 500);
  await events.emit('audit:get-stats', { responseChannel: respChannel2 }, 'system:audit-viewer');
  const r2 = await p2;
  expect(r2).not.toBeNull();
  expect(r2.total).toBe(3);
  expect(r2.allowed).toBe(1);
  expect(r2.denied).toBe(2);
  expect(r2.byApp['app:A']).toBe(2);
  expect(r2.byApp['app:B']).toBe(1);
});
