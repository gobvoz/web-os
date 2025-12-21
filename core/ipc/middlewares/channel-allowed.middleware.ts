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
    const resolver = getResolver() as unknown as ((id: string) => unknown) | undefined;
    const app = resolver ? resolver(appId) : undefined;
    const appInfo = app as unknown as {
      allowedChannels?: string[];
      system?: boolean;
      name?: string;
      trusted?: boolean;
    };

    // Diagnostic logging for debugging permission issues
    console.debug('[Security][DBG] IPC attempt', {
      sender: ctx.sender,
      channel: ctx.channel,
      resolved: !!app,
      appId,
      appSystem: appInfo?.system,
      appTrusted: appInfo?.trusted,
      allowedChannels: appInfo?.allowedChannels,
    });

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
      console.debug(
        `[Security][DBG] Bypassing enforcement for ${appId} (system=${appInfo.system} trusted=${appInfo.trusted})`,
      );
      await next();
      return;
    }
    // debug print allowedChannels for visibility
    console.debug('[Security][DBG] allowedChannels for', appId, appInfo.allowedChannels);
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
