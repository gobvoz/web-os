/**
 * Error Recovery System
 * Handles process crashes and provides restart mechanisms
 */

import type { ProcessManager } from '../process/process-manager';
import type { NotificationService } from '../notifications/notification.service';
import type { AuditLogger } from '../security/audit-logger';

export interface ErrorContext {
  pid: number;
  appId: string;
  appName: string;
  error: Error;
  timestamp: number;
}

export interface RecoveryPolicy {
  maxRestarts: number; // Max restart attempts
  restartWindow: number; // Time window in ms
  notifyUser: boolean; // Show notification to user
  killOnFailure: boolean; // Kill process after max restarts
  requireUserConfirmation: boolean; // Ask user before restarting
  confirmationTimeout: number; // Timeout in ms for user confirmation
}

export const DEFAULT_RECOVERY_POLICY: RecoveryPolicy = {
  maxRestarts: 3,
  restartWindow: 60000, // 1 minute
  notifyUser: true,
  killOnFailure: true,
  requireUserConfirmation: true, // Ask user for restart confirmation
  confirmationTimeout: 30000, // 30 seconds
};

export const SERVICE_RECOVERY_POLICY: RecoveryPolicy = {
  maxRestarts: 3,
  restartWindow: 60000,
  notifyUser: false,
  killOnFailure: true,
  requireUserConfirmation: false, // Auto-restart services
  confirmationTimeout: 1000, // 1 second delay for services
};

interface RestartAttempt {
  timestamp: number;
  count: number;
}

export class ErrorRecoveryService {
  private restartAttempts = new Map<number, RestartAttempt[]>();
  private crashedProcesses = new Set<number>();
  private lastNotificationTime = 0;
  private readonly notificationThrottle = 2000; // 2 seconds between notifications

  constructor(
    private processes: ProcessManager,
    private notifications?: NotificationService,
    private auditLogger?: AuditLogger,
    private dialogs?: any, // DialogService
  ) {}

  /**
   * Handle app error with recovery policy
   */
  async handleError(
    context: ErrorContext,
    policy: RecoveryPolicy = DEFAULT_RECOVERY_POLICY,
    restartFn?: () => Promise<void>,
  ): Promise<void> {
    const { pid, appId, appName, error, timestamp } = context;

    // Log error to audit
    if (this.auditLogger) {
      this.auditLogger.log({
        operation: 'app:error',
        appId,
        appName,
        path: `pid:${pid}`,
        allowed: false,
        reason: error.message,
      });
    }

    console.error(`[ErrorRecovery] App ${appName} (PID ${pid}) crashed:`, error);

    // Notify user about crash (with throttling)
    const now = Date.now();
    const shouldNotify =
      policy.notifyUser &&
      this.notifications &&
      now - this.lastNotificationTime > this.notificationThrottle;

    if (shouldNotify) {
      this.lastNotificationTime = now;
      this.notifications.notify('App Crashed', `${appName} has stopped working`, 'error');
    }

    // Check if we should attempt restart
    if (!restartFn) {
      // No restart function - just kill process
      this.killProcess(pid, appName, 'No restart handler available');
      return;
    }

    const canRestart = this.canRestart(pid, policy);

    if (canRestart) {
      // Check if user confirmation is required
      if (policy.requireUserConfirmation) {
        const userConfirmed = await this.askUserForRestart(context, policy);
        if (!userConfirmed) {
          console.log(`[ErrorRecovery] User declined restart for ${appName}`);
          this.killProcess(pid, appName, 'User declined restart');
          return;
        }
      } else {
        // For services: wait before auto-restart
        if (policy.confirmationTimeout > 0) {
          await new Promise(resolve => setTimeout(resolve, policy.confirmationTimeout));
        }
      }

      // Attempt restart
      await this.attemptRestart(context, policy, restartFn);
    } else {
      // Max restarts exceeded
      const attempts = this.getRestartAttempts(pid);
      this.killProcess(
        pid,
        appName,
        `Max restart attempts (${attempts.length}/${policy.maxRestarts}) exceeded`,
      );

      if (policy.notifyUser && this.notifications) {
        this.notifications.notify(
          'App Failed',
          `${appName} crashed repeatedly and was terminated`,
          'error',
        );
      }
    }
  }

  /**
   * Ask user if they want to restart the crashed app
   */
  private async askUserForRestart(context: ErrorContext, policy: RecoveryPolicy): Promise<boolean> {
    const { appName, error } = context;

    if (!this.dialogs) {
      console.warn('[ErrorRecovery] DialogService not available, auto-declining restart');
      return false;
    }

    try {
      const result = await this.dialogs.confirm(
        'Application Crashed',
        `${appName} has stopped working unexpectedly.\n\nError: ${error.message}\n\nWould you like to restart it?`,
        {
          confirmText: 'Restart',
          cancelText: 'Close',
          timeout: policy.confirmationTimeout,
        },
      );

      return result;
    } catch (err) {
      console.error('[ErrorRecovery] Failed to show confirmation dialog:', err);
      return false;
    }
  }

  /**
   * Check if process can be restarted based on policy
   */
  private canRestart(pid: number, policy: RecoveryPolicy): boolean {
    const attempts = this.getRestartAttempts(pid);
    const now = Date.now();

    // Filter attempts within restart window
    const recentAttempts = attempts.filter(
      attempt => now - attempt.timestamp < policy.restartWindow,
    );

    return recentAttempts.length < policy.maxRestarts;
  }

  /**
   * Attempt to restart crashed process
   */
  private async attemptRestart(
    context: ErrorContext,
    policy: RecoveryPolicy,
    restartFn: () => Promise<void>,
  ): Promise<void> {
    const { pid, appName } = context;

    // Record restart attempt
    this.recordRestartAttempt(pid);
    const attempts = this.getRestartAttempts(pid);

    console.log(
      `[ErrorRecovery] Attempting to restart ${appName} (attempt ${attempts.length}/${policy.maxRestarts})`,
    );

    try {
      // Execute restart function
      await restartFn();

      console.log(`[ErrorRecovery] Successfully restarted ${appName}`);

      // Don't notify on successful restart - reduces spam
    } catch (restartError) {
      console.error(`[ErrorRecovery] Failed to restart ${appName}:`, restartError);

      // Restart failed - kill process
      this.killProcess(pid, appName, 'Restart failed');

      if (policy.notifyUser && this.notifications) {
        this.notifications.notify('Restart Failed', `${appName} could not be restarted`, 'error');
      }
    }
  }

  /**
   * Kill process and clean up
   */
  private killProcess(pid: number, appName: string, reason: string): void {
    console.warn(`[ErrorRecovery] Killing process ${appName} (PID ${pid}): ${reason}`);

    this.crashedProcesses.add(pid);

    try {
      this.processes.stopProcess(pid);
    } catch (err) {
      console.error(`[ErrorRecovery] Failed to kill process ${pid}:`, err);
    }

    // Clean up restart attempts after some time
    setTimeout(() => {
      this.restartAttempts.delete(pid);
      this.crashedProcesses.delete(pid);
    }, 300000); // 5 minutes
  }

  /**
   * Record restart attempt
   */
  private recordRestartAttempt(pid: number): void {
    const attempts = this.getRestartAttempts(pid);
    attempts.push({
      timestamp: Date.now(),
      count: attempts.length + 1,
    });
  }

  /**
   * Get restart attempts for process
   */
  private getRestartAttempts(pid: number): RestartAttempt[] {
    if (!this.restartAttempts.has(pid)) {
      this.restartAttempts.set(pid, []);
    }
    return this.restartAttempts.get(pid)!;
  }

  /**
   * Check if process has crashed
   */
  hasCrashed(pid: number): boolean {
    return this.crashedProcesses.has(pid);
  }

  /**
   * Clear restart history for process
   */
  clearHistory(pid: number): void {
    this.restartAttempts.delete(pid);
    this.crashedProcesses.delete(pid);
  }

  /**
   * Get statistics
   */
  getStats(): {
    totalCrashed: number;
    totalRestarts: number;
    crashedProcesses: number[];
  } {
    let totalRestarts = 0;
    for (const attempts of this.restartAttempts.values()) {
      totalRestarts += attempts.length;
    }

    return {
      totalCrashed: this.crashedProcesses.size,
      totalRestarts,
      crashedProcesses: Array.from(this.crashedProcesses),
    };
  }
}
