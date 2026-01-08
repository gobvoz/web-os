export interface AuditLogEntry {
  timestamp: number;
  appId: string;
  appName: string;
  // operation includes VFS ops, IPC events and install lifecycle events
  operation:
    | 'read'
    | 'write'
    | 'delete'
    | 'stat'
    | 'readdir'
    | 'mkdir'
    | 'rename'
    | 'ipc'
    | 'install'
    | 'update'
    | 'approve'
    | 'reject'
    | 'rollback'
    | 'ipc:permission-denied'
    | 'ipc:app-permission-denied'
    | 'ipc:sensitive-access'
    | 'app:error'
    | 'system:error';
  path: string;
  allowed: boolean;
  reason?: string; // "Permission denied", "Protected path", etc.
}

export interface AuditLogFilter {
  appId?: string;
  operation?: string;
  allowed?: boolean;
}

/**
 * AuditLogger tracks all permission checks and security events
 */
export class AuditLogger {
  private logs: AuditLogEntry[] = [];
  private maxLogs = 1000; // Limit memory usage

  /**
   * Log a security event
   */
  log(entry: Omit<AuditLogEntry, 'timestamp'>): void {
    this.logs.push({
      ...entry,
      timestamp: Date.now(),
    });

    // Trim old logs to prevent memory issues
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Console logging for development (only denied operations)
    if (!entry.allowed) {
      console.warn(
        `[Security] ${entry.appName} denied ${entry.operation} ${entry.path}${entry.reason ? ` (${entry.reason})` : ''}`,
      );
    }
  }

  /**
   * Get logs with optional filtering
   */
  getLogs(filter?: AuditLogFilter): AuditLogEntry[] {
    let filtered = [...this.logs];

    if (filter?.appId) {
      filtered = filtered.filter(log => log.appId === filter.appId);
    }

    if (filter?.operation) {
      filtered = filtered.filter(log => log.operation === filter.operation);
    }

    if (filter?.allowed !== undefined) {
      filtered = filtered.filter(log => log.allowed === filter.allowed);
    }

    return filtered;
  }

  /**
   * Get statistics about audit logs
   */
  getStats(): {
    total: number;
    allowed: number;
    denied: number;
    byApp: Record<string, number>;
    byOperation: Record<string, number>;
  } {
    const stats = {
      total: this.logs.length,
      allowed: 0,
      denied: 0,
      byApp: {} as Record<string, number>,
      byOperation: {} as Record<string, number>,
    };

    for (const log of this.logs) {
      if (log.allowed) {
        stats.allowed++;
      } else {
        stats.denied++;
      }

      stats.byApp[log.appId] = (stats.byApp[log.appId] || 0) + 1;
      stats.byOperation[log.operation] = (stats.byOperation[log.operation] || 0) + 1;
    }

    return stats;
  }

  /**
   * Clear all logs
   */
  clear(): void {
    this.logs = [];
  }

  /**
   * Export logs as JSON string
   */
  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }
}
