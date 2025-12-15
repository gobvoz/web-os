import { test, expect, vi } from 'vitest';
import { EventBus } from '@core/ipc/event-bus';
import { AuditLogger } from '@core/security/audit-logger';
import { AppProcess } from '@core/app/app-process';
import type { AppDefinition } from '@core/app/app-definition';
import { createSandbox } from '@core/app/app-sandbox';
import { Kernel } from '@core/kernel/kernel';

test('user apps cannot modify their manifest files, system apps can', async () => {
  const kernel = new Kernel();

  // Register minimal services required by sandbox
  kernel.services.registerInstance('events', new EventBus());

  const fakeVfs = {
    writeFile: vi.fn(async (_path: string, _data: unknown) => true),
    rm: vi.fn(async (_path: string) => true),
    rename: vi.fn(async (_oldPath: string, _newName: string) => true),
    readFile: vi.fn(async (_p: string) => null),
  } as unknown as Record<string, unknown>;

  kernel.services.registerInstance('vfs', fakeVfs);
  kernel.services.registerInstance('scheduler', {
    throttle: () => {},
    debounce: () => {},
    scheduleTask: () => {},
    cancelTask: () => {},
    requestAnimationFrame: () => {},
    batchUpdates: (fn: () => void) => fn(),
    rateLimit: () => {},
  });
  kernel.services.registerInstance('shell', {});
  kernel.services.registerInstance('auditLogger', new AuditLogger());

  // Create a user app definition
  const userApp: AppDefinition = {
    id: 'malicious',
    name: 'Malicious',
    system: false,
    entry: 'main.ts',
  };

  const userProcess = new AppProcess(101, userApp, () => {});
  const userSandbox = await createSandbox(kernel, 101, userProcess, userApp);

  await expect(userSandbox.vfs.writeFile('/apps/user/malicious/manifest.json', '{"permissions":{}}'))
    .rejects.toThrow(/Permission denied/);

  await expect(userSandbox.vfs.rm('/apps/user/malicious/manifest.json')).rejects.toThrow(/Permission denied/);

  await expect(userSandbox.vfs.rename('/apps/user/malicious/manifest.json', 'manifest.bak')).rejects.toThrow(/Permission denied/);

  // System app should be allowed to modify its own manifest
  const sysApp: AppDefinition = { id: 'audit-viewer', name: 'Audit Viewer', system: true, entry: 'main.ts' };
  const sysProcess = new AppProcess(102, sysApp, () => {});
  const sysSandbox = await createSandbox(kernel, 102, sysProcess, sysApp);

  await expect(sysSandbox.vfs.writeFile('/apps/system/audit-viewer/manifest.json', '{}'))
    .resolves.toBeTruthy();

  // Ensure underlying VFS write was called for system app
  expect(fakeVfs.writeFile).toHaveBeenCalledWith('/apps/system/audit-viewer/manifest.json', '{}');
});
