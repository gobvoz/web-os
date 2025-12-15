import { test, expect } from 'vitest';
import { Kernel } from '@core/kernel/kernel';
import { EventBus } from '@core/ipc/event-bus';
import type { EventHandler } from '@core/ipc/event-bus';

test('audit:clear-logs - only system sender can clear logs', async () => {
  const kernel = new Kernel();

  kernel.services.registerInstance('events', new EventBus());

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (kernel as any).initAuditLogger();

  const events = await kernel.getService<EventBus>('events');
  const auditLogger = await kernel.getService<any>('auditLogger');

  // Add entries
  auditLogger.log({ appId: 'x', appName: 'X', operation: 'read', path: '/a', allowed: true });
  auditLogger.log({
    appId: 'y',
    appName: 'Y',
    operation: 'write',
    path: '/b',
    allowed: false,
    reason: 'denied',
  });

  // Helper to request stats via the event bus
  async function getStatsAs(sender: string) {
    const resp = `test:resp:${crypto.randomUUID()}`;
    const p = new Promise<unknown>(resolve => {
      const handler: EventHandler = payload => {
        resolve(payload);
      };
      events.on(resp, handler);
      setTimeout(() => events.off(resp, handler), 500);
    });

    await events.emit('audit:get-stats', { responseChannel: resp }, sender);
    return p;
  }

  // Non-system clear attempt (should be rejected silently)
  await events.emit('audit:clear-logs', null, 'app:100');

  const statsAfterNonSystem = (await getStatsAs('system:audit-viewer')) as any;
  expect(statsAfterNonSystem.total).toBe(2);

  // System sender clears logs
  await events.emit('audit:clear-logs', null, 'system:audit-viewer');

  const statsAfterClear = (await getStatsAs('system:audit-viewer')) as any;
  expect(statsAfterClear.total).toBe(0);
});
