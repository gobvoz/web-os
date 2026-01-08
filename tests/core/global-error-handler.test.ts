/**
 * Tests for Global Error Handler
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GlobalErrorHandler } from '../../core/app/global-error-handler';
import { NotificationService } from '../../core/notifications/notification.service';
import { AuditLogger } from '../../core/security/audit-logger';
import { EventBus } from '../../core/ipc/event-bus';

describe('GlobalErrorHandler', () => {
  let errorHandler: GlobalErrorHandler;
  let notifications: NotificationService;
  let auditLogger: AuditLogger;

  beforeEach(() => {
    const events = new EventBus();
    notifications = new NotificationService(events);
    auditLogger = new AuditLogger();

    errorHandler = new GlobalErrorHandler(notifications, auditLogger);
  });

  describe('init()', () => {
    it('should initialize without errors', () => {
      expect(() => errorHandler.init()).not.toThrow();
    });
  });

  describe('getStats()', () => {
    it('should return zero stats initially', () => {
      const stats = errorHandler.getStats();
      expect(stats.totalErrors).toBe(0);
      expect(stats.recentErrors).toBe(0);
      expect(stats.lastError).toBeUndefined();
    });
  });

  describe('getRecentErrors()', () => {
    it('should return empty array initially', () => {
      const errors = errorHandler.getRecentErrors();
      expect(errors).toEqual([]);
    });
  });

  describe('clearHistory()', () => {
    it('should clear error history', () => {
      errorHandler.clearHistory();
      const stats = errorHandler.getStats();
      expect(stats.totalErrors).toBe(0);
    });
  });
});
