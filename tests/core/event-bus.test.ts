import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventBus } from '@core/ipc/event-bus';

describe('EventBus', () => {
  let eventBus: EventBus;

  beforeEach(() => {
    eventBus = new EventBus();
  });

  describe('on/emit', () => {
    it('should register and call event handler', () => {
      const handler = vi.fn();
      eventBus.on('test-event', handler);

      eventBus.emit('test-event', { data: 'test' }, 'test-sender');

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith(
        { data: 'test' },
        expect.objectContaining({
          channel: 'test-event',
        }),
      );
    });

    it('should call multiple handlers for same event', async () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();

      eventBus.on('test-event', handler1);
      eventBus.on('test-event', handler2);

      await eventBus.emit('test-event', {}, 'test-sender');

      expect(handler1).toHaveBeenCalledTimes(1);
      expect(handler2).toHaveBeenCalledTimes(1);
    });

    it('should pass correct context', () => {
      const handler = vi.fn();
      eventBus.on('test', handler);

      eventBus.emit('test', { value: 123 }, 'sender-id');

      expect(handler).toHaveBeenCalledWith(
        { value: 123 },
        expect.objectContaining({
          channel: 'test',
          sender: 'sender-id',
          timestamp: expect.any(Number),
        }),
      );
    });
  });

  describe('off', () => {
    it('should remove event handler', () => {
      const handler = vi.fn();
      eventBus.on('test', handler);

      eventBus.off('test', handler);
      eventBus.emit('test', {}, 'test-sender');

      expect(handler).not.toHaveBeenCalled();
    });

    it('should not affect other handlers', () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();

      eventBus.on('test', handler1);
      eventBus.on('test', handler2);

      eventBus.off('test', handler1);
      eventBus.emit('test', {}, 'test-sender');

      expect(handler1).not.toHaveBeenCalled();
      expect(handler2).toHaveBeenCalledTimes(1);
    });
  });

  describe('middleware', () => {
    it('should execute middleware in order', async () => {
      const order: number[] = [];

      eventBus.use(async (_payload, _ctx, next) => {
        order.push(1);
        await next();
        order.push(4);
      });

      eventBus.use(async (_payload, _ctx, next) => {
        order.push(2);
        await next();
        order.push(3);
      });

      const handler = vi.fn(() => {
        order.push(2.5);
      });

      eventBus.on('test', handler);
      await eventBus.emit('test', {}, 'test-sender');

      expect(order).toEqual([1, 2, 2.5, 3, 4]);
    });

    it('should allow middleware to block event', async () => {
      eventBus.use(async (payload, _ctx, next) => {
        if (payload.blocked) {
          return; // Don't call next()
        }
        await next();
      });

      const handler = vi.fn();
      eventBus.on('test', handler);

      await eventBus.emit('test', { blocked: true }, 'test-sender');
      expect(handler).not.toHaveBeenCalled();

      await eventBus.emit('test', { blocked: false }, 'test-sender');
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('should prevent app access to kernel channels', async () => {
      const handler = vi.fn();
      eventBus.on('kernel:test', handler);

      await eventBus.emit('kernel:test', {}, 'app:123');

      // Built-in middleware should block this
      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('async handlers', () => {
    it('should handle async event handlers', async () => {
      const handler = vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
      });

      eventBus.on('test', handler);
      await eventBus.emit('test', {}, 'test-sender');

      expect(handler).toHaveBeenCalledTimes(1);
    });
  });
});
