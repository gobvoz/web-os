import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProcessManager } from '@core/process/process-manager';

describe('ProcessManager', () => {
  let processManager: ProcessManager;

  beforeEach(() => {
    processManager = new ProcessManager();
  });

  describe('startProcess', () => {
    it('should create process with auto-incrementing PID', () => {
      const pid1 = processManager.startProcess({
        name: 'app1',
        start: vi.fn(),
        stop: vi.fn(),
      });
      const pid2 = processManager.startProcess({
        name: 'app2',
        start: vi.fn(),
        stop: vi.fn(),
      });

      expect(pid1).toBe(1);
      expect(pid2).toBe(2);
      expect(pid2).toBeGreaterThan(pid1);
    });

    it('should register process in internal list', () => {
      const pid = processManager.startProcess({
        name: 'calculator',
        start: vi.fn(),
        stop: vi.fn(),
      });
      const processes = processManager.list();

      expect(processes).toContainEqual(
        expect.objectContaining({
          pid,
          name: 'calculator',
        }),
      );
    });

    it('should call process start() method if provided', () => {
      const startFn = vi.fn();
      processManager.startProcess({
        name: 'app',
        start: startFn,
        stop: vi.fn(),
      });

      expect(startFn).toHaveBeenCalledTimes(1);
    });
  });

  describe('stopProcess', () => {
    it('should call stop() method if provided', () => {
      const stopFn = vi.fn();
      const pid = processManager.startProcess({
        name: 'app',
        start: vi.fn(),
        stop: stopFn,
      });

      processManager.stopProcess(pid);

      expect(stopFn).toHaveBeenCalledTimes(1);
    });

    it('should remove process from list', () => {
      const pid = processManager.startProcess({
        name: 'app',
        start: vi.fn(),
        stop: vi.fn(),
      });

      processManager.stopProcess(pid);

      const processes = processManager.list();
      expect(processes).not.toContainEqual(expect.objectContaining({ pid }));
    });

    it('should not throw when stopping non-existent process', () => {
      expect(() => {
        processManager.stopProcess(9999);
      }).not.toThrow();
    });
  });

  describe('list', () => {
    it('should return empty array initially', () => {
      const processes = processManager.list();

      expect(processes).toEqual([]);
    });

    it('should return all running processes', () => {
      const pid1 = processManager.startProcess({
        name: 'app1',
        start: vi.fn(),
        stop: vi.fn(),
      });
      const pid2 = processManager.startProcess({
        name: 'app2',
        start: vi.fn(),
        stop: vi.fn(),
      });

      const processes = processManager.list();

      expect(processes).toHaveLength(2);
      expect(processes).toContainEqual(expect.objectContaining({ pid: pid1, name: 'app1' }));
      expect(processes).toContainEqual(expect.objectContaining({ pid: pid2, name: 'app2' }));
    });

    it('should not include stopped processes', () => {
      const pid1 = processManager.startProcess({
        name: 'app1',
        start: vi.fn(),
        stop: vi.fn(),
      });
      const pid2 = processManager.startProcess({
        name: 'app2',
        start: vi.fn(),
        stop: vi.fn(),
      });

      processManager.stopProcess(pid1);

      const processes = processManager.list();

      expect(processes).toHaveLength(1);
      expect(processes).toContainEqual(expect.objectContaining({ pid: pid2 }));
    });
  });

  describe('process lifecycle', () => {
    it('should handle multiple process starts and stops', () => {
      const pids: number[] = [];

      // Start 5 processes
      for (let i = 0; i < 5; i++) {
        const pid = processManager.startProcess({
          name: `app${i}`,
          start: vi.fn(),
          stop: vi.fn(),
        });
        pids.push(pid);
      }

      expect(processManager.list()).toHaveLength(5);

      // Stop first 3
      pids.slice(0, 3).forEach(pid => processManager.stopProcess(pid));

      expect(processManager.list()).toHaveLength(2);

      // Start 2 more
      processManager.startProcess({ name: 'app5', start: vi.fn(), stop: vi.fn() });
      processManager.startProcess({ name: 'app6', start: vi.fn(), stop: vi.fn() });

      expect(processManager.list()).toHaveLength(4);
    });

    it('should maintain PID counter after stops', () => {
      const pid1 = processManager.startProcess({
        name: 'app1',
        start: vi.fn(),
        stop: vi.fn(),
      });
      processManager.stopProcess(pid1);

      const pid2 = processManager.startProcess({
        name: 'app2',
        start: vi.fn(),
        stop: vi.fn(),
      });

      expect(pid2).toBeGreaterThan(pid1);
      expect(pid2).toBe(2);
    });
  });
});
