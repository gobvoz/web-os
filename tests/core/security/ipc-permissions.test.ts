import { describe, it, expect } from 'vitest';
import { EventBus } from '@core/ipc/event-bus';
import { createPermissionChecker } from '@core/ipc/middlewares/permission-checker.middleware';
import { IPC } from '@core/ipc/types/ipc-channels.type';
import { AuditLogger } from '@core/security/audit-logger';
import type { AppManifest } from '@core/app/app-manifest.type';

describe('Permission System - IPC Middleware', () => {
  it('should allow kernel to use SYSTEM channels', async () => {
    const events = new EventBus();
    const auditLogger = new AuditLogger();

    events.use(createPermissionChecker({ auditLogger }));

    let called = false;
    events.on(IPC.Kernel.ProcessKill, () => {
      called = true;
    });

    await events.emit(IPC.Kernel.ProcessKill, { pid: 123 }, 'kernel');
    expect(called).toBe(true);
  });

  it('should allow system apps to use SYSTEM channels', async () => {
    const events = new EventBus();
    const auditLogger = new AuditLogger();

    events.use(createPermissionChecker({ auditLogger }));

    let called = false;
    events.on(IPC.Kernel.ProcessList, () => {
      called = true;
    });

    await events.emit(IPC.Kernel.ProcessList, {}, 'system:taskbar');
    expect(called).toBe(true);
  });

  it('should block regular apps from SYSTEM channels', async () => {
    const events = new EventBus();
    const auditLogger = new AuditLogger();

    events.use(createPermissionChecker({ auditLogger }));

    let called = false;
    events.on(IPC.Kernel.ProcessKill, () => {
      called = true;
    });

    await events.emit(IPC.Kernel.ProcessKill, { pid: 123 }, 'app:calculator');
    expect(called).toBe(false);

    // Should log permission denial
    const logs = auditLogger.getLogs();
    expect(logs.length).toBe(1);
    expect(logs[0].operation).toBe('ipc:permission-denied');
    expect(logs[0].allowed).toBe(false);
  });

  it('should allow regular apps to use USER channels', async () => {
    const events = new EventBus();
    const auditLogger = new AuditLogger();

    events.use(createPermissionChecker({ auditLogger }));

    let called = false;
    events.on(IPC.Window.Create, () => {
      called = true;
    });

    await events.emit(IPC.Window.Create, { title: 'Test', content: 'content' }, 'app:calculator');
    expect(called).toBe(true);
  });

  it('should allow apps to use GUEST channels', async () => {
    const events = new EventBus();
    const auditLogger = new AuditLogger();

    events.use(createPermissionChecker({ auditLogger }));

    let called = false;
    events.on(IPC.Kernel.GetCurrentUser, () => {
      called = true;
    });

    await events.emit(IPC.Kernel.GetCurrentUser, {}, 'app:test');
    expect(called).toBe(true);
  });

  it('should check app-specific permissions for restricted operations', async () => {
    const auditLogger = new AuditLogger();

    const appManifestWithPermission: AppManifest = {
      id: 'installer',
      name: 'App Installer',
      entry: 'main.ts',
      permissions: {
        system: {
          manageApps: true,
        },
      },
    };

    const appManifestWithoutPermission: AppManifest = {
      id: 'calculator',
      name: 'Calculator',
      entry: 'main.ts',
    };

    // Test with app that HAS permission
    const events1 = new EventBus();
    events1.use(
      createPermissionChecker({
        auditLogger,
        getAppManifest: (sender: string) => {
          if (sender === 'admin:installer') return appManifestWithPermission;
          return undefined;
        },
      }),
    );

    let called1 = false;
    events1.on(IPC.Installer.InstallFromVFS, () => {
      called1 = true;
    });
    await events1.emit(IPC.Installer.InstallFromVFS, { path: '/test' }, 'admin:installer');
    expect(called1).toBe(true);

    // Test with app that DOESN'T have permission
    const events2 = new EventBus();
    const auditLogger2 = new AuditLogger();

    events2.use(
      createPermissionChecker({
        auditLogger: auditLogger2,
        getAppManifest: (sender: string) => {
          if (sender === 'admin:calculator') return appManifestWithoutPermission;
          return undefined;
        },
      }),
    );

    let called2 = false;
    events2.on(IPC.Installer.InstallFromVFS, () => {
      called2 = true;
    });
    await events2.emit(IPC.Installer.InstallFromVFS, { path: '/test' }, 'admin:calculator');
    expect(called2).toBe(false);

    // Verify audit log recorded the denial
    const logs2 = auditLogger2.getLogs();
    expect(logs2.some(log => log.operation === 'ipc:app-permission-denied')).toBe(true);
  });

  it('should allow unrestricted channels by default', async () => {
    const events = new EventBus();

    events.use(createPermissionChecker({}));

    let called = false;
    events.on('custom:channel', () => {
      called = true;
    });

    await events.emit('custom:channel', {}, 'app:test');
    expect(called).toBe(true);
  });
});
