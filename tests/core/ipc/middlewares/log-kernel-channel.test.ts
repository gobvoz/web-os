import { describe, it, expect, beforeEach, vi } from 'vitest';
import { EventBus } from '@core/ipc/event-bus';

describe('logKernelChannel middleware', () => {
  let events: EventBus;

  beforeEach(() => {
    events = new EventBus();
  });

  it('logs kernel events that pass the kernel whitelist', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});

    // Use a whitelisted kernel channel so middleware chain reaches logKernelChannel
    await events.emit('kernel:taskbar:get-pinned-apps', { test: true }, 'app:foo');

    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
