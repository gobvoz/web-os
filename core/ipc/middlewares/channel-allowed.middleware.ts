import { AuditLogger } from '@core/security/audit-logger';
import { Middleware } from '../types/event-bus.type';

// Enforcement middleware: strict allow-only based on manifest.allowedChannels.
// This middleware runs early and enforces default-deny when allowedChannels is absent.

export function createChannelAllowed(
  getResolver: () => unknown,
  getAudit: () => AuditLogger | undefined,
): Middleware {
  return async (payload, ctx, next) => {
    if (!ctx.sender?.startsWith('app:')) {
      await next();
      return;
    }

    const parts = ctx.sender.split(':');
    const appId = parts[1];
    const resolverFn = getResolver() as unknown as ((id: string) => unknown) | undefined;

    // If no resolver has been provided yet (e.g. during early init or tests),
    // do not enforce manifest-based channel restrictions.
    if (!resolverFn) {
      await next();
      return;
    }

    const app = resolverFn ? resolverFn(appId) : undefined;
    const appInfo = app as unknown as {
      allowedChannels?: string[];
      system?: boolean;
      name?: string;
      trusted?: boolean;
    };

    // Diagnostic logging for debugging permission issues (removed in production)

    if (!app) {
      console.warn(`[Security] Unknown app attempted IPC: ${ctx.sender} -> ${ctx.channel}`);
      getAudit()?.log({
        appId: appId || 'unknown',
        appName: appId || 'unknown',
        operation: 'ipc',
        path: ctx.channel,
        allowed: false,
        reason: 'unknown-app',
      });
      return;
    }

    // System apps or trusted apps bypass manifest enforcement
    if (appInfo.system || appInfo.trusted) {
      await next();
      return;
    }
    // allowedChannels visibility (debug logs removed)
    const allowedChannels = appInfo.allowedChannels as string[] | undefined;

    // STRICT MODE: if allowedChannels is not present, deny by default
    if (!Array.isArray(allowedChannels)) {
      console.warn(
        `[Security] App ${appId} attempted IPC but has no allowedChannels declared: ${ctx.channel}`,
      );
      getAudit()?.log({
        appId,
        appName: appInfo.name || appId,
        operation: 'ipc',
        path: ctx.channel,
        allowed: false,
        reason: 'no-allowedChannels',
      });
      return;
    }

    const matches = allowedChannels.some(pattern => {
      if (pattern.endsWith('*')) {
        return ctx.channel.startsWith(pattern.slice(0, -1));
      }
      return ctx.channel === pattern;
    });

    if (!matches) {
      console.warn(
        `[Security] App ${appId} attempted to access disallowed channel: ${ctx.channel}`,
      );
      getAudit()?.log({
        appId,
        appName: appInfo.name || appId,
        operation: 'ipc',
        path: ctx.channel,
        allowed: false,
        reason: 'not-in-allowed-channels',
      });
      return;
    }

    await next();
  };
}
