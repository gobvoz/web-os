import { describe, it, expect, beforeEach } from 'vitest';
import { EventBus } from '@core/ipc/event-bus';

describe('whiteListVfs middleware', () => {
  let events: EventBus;

  beforeEach(() => {
    events = new EventBus();
  });

  it('allows common VFS channels for app senders', async () => {
    const allowed = [
      'vfs:stat',
      'vfs:readdir',
      'vfs:readfile',
      'vfs:writefile',
      'vfs:mkdir',
      'vfs:remove',
      'vfs:rename',
      'vfs:copy',
    ];

    for (const ch of allowed) {
      let called = false;
      events.on(ch, () => {
        called = true;
      });
      await events.emit(ch, {}, 'app:foo');
      expect(called).toBe(true);
    }
  });

  it('blocks unknown VFS channels for app senders', async () => {
    let called = false;
    events.on('vfs:format', () => {
      called = true;
    });

    await events.emit('vfs:format', {}, 'app:foo');
    expect(called).toBe(false);
  });
});
