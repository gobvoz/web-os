/**
 * Tests for Error Recovery System
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  ErrorRecoveryService,
  RecoveryPolicy,
  ErrorContext,
} from '../../core/app/error-recovery.service';
import { ProcessManager } from '../../core/process/process-manager';
import { NotificationService } from '../../core/notifications/notification.service';
import { AuditLogger } from '../../core/security/audit-logger';
import { EventBus } from '../../core/ipc/event-bus';

describe('ErrorRecoveryService', () => {
  let errorRecovery: ErrorRecoveryService;
  let processManager: ProcessManager;
  let notifications: NotificationService;
  let auditLogger: AuditLogger;

  beforeEach(() => {
    const events = new EventBus();
    processManager = new ProcessManager();
    processManager.setEventBus(events);
    notifications = new NotificationService(events);
    auditLogger = new AuditLogger();

    errorRecovery = new ErrorRecoveryService(processManager, notifications, auditLogger);
  });

  describe('handleError()', () => {
    it('should attempt restart on first error', async () => {
      const policy: RecoveryPolicy = {
        maxRestarts: 3,
        restartWindow: 60000,
        notifyUser: true,
        killOnFailure: true,
        requireUserConfirmation: false,
        confirmationTimeout: 0,
      };

      const restartFn = vi.fn().mockResolvedValue(undefined);
      const context: ErrorContext = {
        pid: 123,
        appId: 'test-app',
        appName: 'Test App',
        error: new Error('Test crash'),
        timestamp: Date.now(),
      };

      await errorRecovery.handleError(context, policy, restartFn);

      expect(restartFn).toHaveBeenCalled();
    });

    it('should not restart when maxRestarts exceeded', async () => {
      const policy: RecoveryPolicy = {
        maxRestarts: 1,
        restartWindow: 60000,
        notifyUser: false,
        killOnFailure: true,
        requireUserConfirmation: false,
        confirmationTimeout: 0,
      };

      const restartFn = vi.fn().mockResolvedValue(undefined);
      const context: ErrorContext = {
        pid: 123,
        appId: 'test-app',
        appName: 'Test App',
        error: new Error('Test crash'),
        timestamp: Date.now(),
      };

      // First crash - restart
      await errorRecovery.handleError(context, policy, restartFn);
      expect(restartFn).toHaveBeenCalledTimes(1);

      // Second crash - no restart (exceeded limit)
      await errorRecovery.handleError(context, policy, restartFn);
      expect(restartFn).toHaveBeenCalledTimes(1); // Still 1
    });

    it('should log to audit logger on error', async () => {
      const policy: RecoveryPolicy = {
        maxRestarts: 1,
        restartWindow: 60000,
        notifyUser: false,
        killOnFailure: true,
        requireUserConfirmation: false,
        confirmationTimeout: 0,
      };

      const restartFn = vi.fn().mockResolvedValue(undefined);
      const context: ErrorContext = {
        pid: 123,
        appId: 'test-app',
        appName: 'Test App',
        error: new Error('Test crash'),
        timestamp: Date.now(),
      };
      const auditSpy = vi.spyOn(auditLogger, 'log');

      await errorRecovery.handleError(context, policy, restartFn);

      expect(auditSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          appId: 'test-app',
          appName: 'Test App',
          operation: 'app:error',
          allowed: false,
          reason: expect.stringContaining('Test crash'),
        }),
      );
    });
  });

  describe('hasCrashed()', () => {
    it('should return false for never crashed process', () => {
      expect(errorRecovery.hasCrashed(999)).toBe(false);
    });
  });

  describe('getStats()', () => {
    it('should return initial stats', () => {
      const stats = errorRecovery.getStats();
      expect(stats.totalCrashed).toBe(0);
      expect(stats.totalRestarts).toBe(0);
      expect(stats.crashedProcesses).toEqual([]);
    });
  });
});
