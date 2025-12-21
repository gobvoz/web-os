import { describe, it, expect, beforeEach } from 'vitest';
import { EventBus } from '@core/ipc/event-bus';
import { AuditLogger } from '@core/security/audit-logger';

describe('EventBus middleware - channelAllowed & kernel/vfs whitelists', () => {
  let events: EventBus;
  let audit: AuditLogger;

  beforeEach(() => {
    events = new EventBus();
    audit = new AuditLogger();
    events.setAuditLogger(audit);
  });

  it('allows when app manifest includes exact channel in allowedChannels', async () => {
    const app = { id: 'my-app', name: 'My App', allowedChannels: ['app:test:ping'] } as any;
    events.setAppResolver(() => app);

    let called = false;
    events.on('app:test:ping', (_payload, ctx) => {
      called = true;
      expect(ctx.sender).toBe('app:my-app');
    });

    await events.emit('app:test:ping', { hello: true }, 'app:my-app');
    expect(called).toBe(true);
    expect(audit.getLogs({ appId: 'my-app' }).length).toBe(0);
  });

  it('denies when allowedChannels is missing (strict default-deny)', async () => {
    const app = { id: 'no-channels-app', name: 'No Channels' } as any;
    events.setAppResolver(() => app);

    let called = false;
    events.on('some:channel', () => {
      called = true;
    });

    await events.emit('some:channel', {}, 'app:no-channels-app');
    expect(called).toBe(false);

    const logs = audit.getLogs({ appId: 'no-channels-app' });
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].operation).toBe('ipc');
    expect(logs[0].allowed).toBe(false);
  });

  it('allows system apps even without allowedChannels', async () => {
    const app = { id: 'sys', name: 'SysApp', system: true } as any;
    events.setAppResolver(() => app);

    let called = false;
    events.on('some:kernel:op', () => {
      called = true;
    });

    await events.emit('some:kernel:op', {}, 'app:sys');
    expect(called).toBe(true);
  });

  it('kernel whitelist blocks non-whitelisted kernel channels even if allowedChannels contains kernel:*', async () => {
    const app = { id: 'kapp', name: 'KApp', allowedChannels: ['kernel:*'] } as any;
    events.setAppResolver(() => app);

    let called = false;
    events.on('kernel:secret', () => {
      called = true;
    });

    await events.emit('kernel:secret', {}, 'app:kapp');
    expect(called).toBe(false);

    // Because whiteListKernel prevents calling next(), channelAllowed didn't log; audit should be empty
    const logs = audit.getLogs({ appId: 'kapp' });
    expect(logs.length).toBe(0);
  });
});
