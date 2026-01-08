/**
 * Global Error Handler
 * Catches unhandled errors and Promise rejections
 */

import type { NotificationService } from '../notifications/notification.service';
import type { AuditLogger } from '../security/audit-logger';

export class GlobalErrorHandler {
  private errorCount = 0;
  private lastErrors: Array<{ error: Error; timestamp: number }> = [];
  private readonly maxStoredErrors = 50;

  constructor(
    private notifications?: NotificationService,
    private auditLogger?: AuditLogger,
  ) {}

  /**
   * Initialize global error handlers
   */
  init(): void {
    // Handle unhandled errors
    window.addEventListener('error', event => {
      this.handleError(event.error || new Error(event.message), 'window.onerror');

      // Prevent default browser error handling
      event.preventDefault();
    });

    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', event => {
      const error = event.reason instanceof Error ? event.reason : new Error(String(event.reason));

      this.handleError(error, 'unhandledrejection');

      // Prevent default browser handling
      event.preventDefault();
    });

    console.log('[GlobalErrorHandler] Initialized');
  }

  /**
   * Handle error
   */
  private handleError(error: Error, source: string): void {
    this.errorCount++;

    // Store error
    this.lastErrors.push({
      error,
      timestamp: Date.now(),
    });

    // Keep only recent errors
    if (this.lastErrors.length > this.maxStoredErrors) {
      this.lastErrors.shift();
    }

    // Log to console
    console.error(`[GlobalErrorHandler] Uncaught error (${source}):`, error);

    // Log to audit if available
    if (this.auditLogger) {
      this.auditLogger.log({
        operation: 'system:error',
        appId: 'system',
        appName: 'System',
        path: source,
        allowed: false,
        reason: `${error.name}: ${error.message}`,
      });
    }

    // Don't show notifications - ErrorRecoveryService handles app errors
    // Only log to console and audit
  }

  /**
   * Determine if user should be notified
   */
  private shouldNotifyUser(error: Error): boolean {
    // Don't spam user with too many notifications
    const recentErrors = this.lastErrors.filter(
      e => Date.now() - e.timestamp < 5000, // Last 5 seconds
    );

    if (recentErrors.length > 3) {
      return false; // Too many errors recently
    }

    // Notify for critical errors
    const criticalPatterns = [/critical/i, /fatal/i, /cannot/i, /failed to/i];

    return criticalPatterns.some(
      pattern => pattern.test(error.message) || pattern.test(error.name),
    );
  }

  /**
   * Get error statistics
   */
  getStats(): {
    totalErrors: number;
    recentErrors: number;
    lastError?: { message: string; timestamp: number };
  } {
    const recentErrors = this.lastErrors.filter(
      e => Date.now() - e.timestamp < 60000, // Last minute
    );

    const lastError = this.lastErrors[this.lastErrors.length - 1];

    return {
      totalErrors: this.errorCount,
      recentErrors: recentErrors.length,
      lastError: lastError
        ? {
            message: lastError.error.message,
            timestamp: lastError.timestamp,
          }
        : undefined,
    };
  }

  /**
   * Get recent errors
   */
  getRecentErrors(count = 10): Array<{ error: Error; timestamp: number }> {
    return this.lastErrors.slice(-count);
  }

  /**
   * Clear error history
   */
  clearHistory(): void {
    this.lastErrors = [];
    this.errorCount = 0;
  }
}
