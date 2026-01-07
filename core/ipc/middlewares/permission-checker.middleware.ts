/**
 * IPC Permission Checker Middleware
 * Validates role-based permissions before IPC handler execution
 */

import { Middleware } from '../types/event-bus.type';
import { getSenderRole, hasRolePermission, Role } from '../../security/roles';
import { getChannelPermission } from '../../security/ipc-permissions';
import { AuditLogger } from '../../security/audit-logger';
import type { AppManifest } from '../../app/app-manifest.type';

export interface PermissionMiddlewareOptions {
  /** Optional audit logger for permission violations */
  auditLogger?: AuditLogger;

  /** Optional function to get app manifest for app permission checks */
  getAppManifest?: (sender: string) => Promise<AppManifest | undefined> | AppManifest | undefined;
}

/**
 * Create permission checking middleware
 */
export function createPermissionChecker(options: PermissionMiddlewareOptions = {}): Middleware {
  const { auditLogger, getAppManifest } = options;

  return async (payload, ctx, next) => {
    const { channel, sender } = ctx;

    // Get permission requirements for this channel
    const permission = getChannelPermission(channel);

    // If channel has no restrictions, allow by default
    if (!permission) {
      return await next();
    }

    // Determine sender's role
    const senderRole = getSenderRole(sender);

    // Check if sender has sufficient role
    if (!hasRolePermission(senderRole, permission.minRole)) {
      // Permission denied - log violation
      if (auditLogger) {
        const appId = extractAppId(sender);
        auditLogger.log({
          operation: 'ipc:permission-denied',
          appId: appId || 'unknown',
          appName: `Role: ${senderRole}`,
          path: channel,
          allowed: false,
          reason: `Requires ${permission.minRole} role, has ${senderRole}`,
        });
      }

      console.warn(
        `[Permission] Denied ${channel} for ${sender}: requires ${permission.minRole}, has ${senderRole}`,
      );

      // Block execution
      ctx.blocked = true;
      ctx.blockReason = `Insufficient permissions: requires ${permission.minRole} role`;
      return; // Don't call next()
    }

    // Check app-specific permissions if required
    if (permission.appPermission && getAppManifest) {
      const appId = extractAppId(sender);

      // Only check app permissions for non-system, non-kernel senders
      if (appId && !sender.startsWith('system:') && sender !== 'kernel') {
        try {
          const manifest = await getAppManifest(sender);

          if (manifest) {
            // Check if app has the required permission
            // If permissions.system is missing, treat as no permissions
            const hasPermission = manifest.permissions?.system?.[permission.appPermission] === true;

            if (!hasPermission) {
              // App permission denied
              if (auditLogger) {
                auditLogger.log({
                  operation: 'ipc:app-permission-denied',
                  appId,
                  appName: manifest.name || appId,
                  path: channel,
                  allowed: false,
                  reason: `Missing app permission: ${permission.appPermission}`,
                });
              }

              console.warn(
                `[Permission] Denied ${channel} for app ${appId}: missing ${permission.appPermission} permission`,
              );

              ctx.blocked = true;
              ctx.blockReason = `App missing required permission: ${permission.appPermission}`;
              return;
            }
          }
        } catch (err) {
          console.error(`[Permission] Error checking app manifest for ${sender}:`, err);
          // On error, allow if role check passed (fail open for manifest errors)
        }
      }
    }

    // Permission granted - log successful access for sensitive operations
    if (auditLogger && (permission.minRole === Role.ADMIN || permission.minRole === Role.SYSTEM)) {
      auditLogger.log({
        operation: 'ipc:sensitive-access',
        appId: extractAppId(sender) || 'system',
        appName: `Role: ${senderRole}`,
        path: channel,
        allowed: true,
        reason: permission.description,
      });
    }

    // Permission check passed - continue
    await next();
  };
}

/**
 * Extract app ID from sender string
 * "app:123" -> "123"
 * "system:taskbar" -> "taskbar"
 * "admin:calculator" -> "calculator"
 * "guest:123" -> "123"
 */
function extractAppId(sender: string): string | null {
  if (sender.startsWith('app:')) {
    return sender.substring(4);
  }

  if (sender.startsWith('system:')) {
    return sender.substring(7);
  }

  if (sender.startsWith('admin:')) {
    return sender.substring(6);
  }

  if (sender.startsWith('guest:')) {
    return sender.substring(6);
  }

  if (sender === 'kernel') {
    return 'kernel';
  }

  return null;
}
