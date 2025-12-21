import { describe, it, expect, beforeEach } from 'vitest';
import { EventBus } from '@core/ipc/event-bus';

type TestApp = { id: string; name: string; allowedChannels?: string[]; system?: boolean };

describe('whiteListKernel middleware', () => {
  let events: EventBus;

  beforeEach(() => {
    events = new EventBus();
  });

  it('allows whitelisted kernel channels for app senders', async () => {
    // Provide resolver so channelAllowed will allow the channel as well
    events.setAppResolver(
      () =>
        ({
          id: 'some',
          name: 'Some',
          allowedChannels: ['kernel:taskbar:get-pinned-apps'],
        }) as TestApp,
    );
    let called = false;
    events.on('kernel:taskbar:get-pinned-apps', () => {
      called = true;
    });

    await events.emit('kernel:taskbar:get-pinned-apps', {}, 'app:some');
    expect(called).toBe(true);
  });

  it('blocks non-whitelisted kernel channels from app senders', async () => {
    let called = false;
    events.on('kernel:secret', () => {
      called = true;
    });

    await events.emit('kernel:secret', {}, 'app:some');
    expect(called).toBe(false);
  });

  it('passes kernel channels from non-app senders', async () => {
    let called = false;
    events.on('kernel:secret', () => {
      called = true;
    });

    await events.emit('kernel:secret', {}, 'kernel');
    expect(called).toBe(true);
  });
});
