import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createSandbox } from '@core/app/app-sandbox';
import { Kernel } from '@core/kernel/kernel';
import { AppProcess } from '@core/app/app-process';
import { AppDefinition } from '@core/app/app-definition';
import { AuditLogger } from '@core/security/audit-logger';
import { EventBus } from '@core/ipc/event-bus';

describe('AppSandbox', () => {
  let kernel: Kernel;
  let auditLogger: AuditLogger;
  let events: EventBus;

  beforeEach(async () => {
    kernel = new Kernel();
    auditLogger = new AuditLogger();
    events = new EventBus();

    // Mock VFS
    const mockVfs = {
      readFile: vi.fn().mockResolvedValue('file content'),
      writeFile: vi.fn().mockResolvedValue(undefined),
      readdir: vi.fn().mockResolvedValue(['file1.txt', 'file2.txt']),
      stat: vi.fn().mockResolvedValue({ type: 'file', size: 100 }),
      mkdir: vi.fn().mockResolvedValue(undefined),
      rm: vi.fn().mockResolvedValue(undefined),
      rename: vi.fn().mockResolvedValue(undefined),
    };

    // Mock services
    kernel.services.registerInstance('vfs', mockVfs);
    kernel.services.registerInstance('events', events);
    kernel.services.registerInstance('auditLogger', auditLogger);
    kernel.services.registerInstance('scheduler', {
      throttle: vi.fn((fn: any) => fn),
      debounce: vi.fn((fn: any) => fn),
      scheduleTask: vi.fn(),
      cancelTask: vi.fn(),
      requestAnimationFrame: vi.fn(),
      batchUpdates: vi.fn((fn: any) => fn()),
      rateLimit: vi.fn((fn: any) => fn),
    });
    kernel.services.registerInstance('shell', {
      execute: vi.fn().mockResolvedValue({ stdout: '', stderr: '', exitCode: 0 }),
      getCwd: vi.fn().mockReturnValue('/home/root'),
      setCwd: vi.fn(),
    });
  });

  describe('VFS Permissions - User App', () => {
    it('allows reading from permitted path', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            read: ['/home/**'],
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(sandbox.vfs.readFile('/home/user/file.txt')).resolves.toBe('file content');

      const logs = auditLogger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0]).toMatchObject({
        appId: 'test-app',
        operation: 'read',
        path: '/home/user/file.txt',
        allowed: true,
      });
    });

    it('denies reading from unpermitted path', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            read: ['/home/**'],
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(sandbox.vfs.readFile('/system/config/users.json')).rejects.toThrow(
        /Permission denied/,
      );

      const logs = auditLogger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0]).toMatchObject({
        appId: 'test-app',
        operation: 'read',
        path: '/system/config/users.json',
        allowed: false,
        reason: 'No read permission',
      });
    });

    it('allows writing to permitted path', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            write: ['/tmp/**'],
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(sandbox.vfs.writeFile('/tmp/test.txt', 'data')).resolves.toBeUndefined();

      const logs = auditLogger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0]).toMatchObject({
        appId: 'test-app',
        operation: 'write',
        path: '/tmp/test.txt',
        allowed: true,
      });
    });

    it('denies writing to unpermitted path', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            write: ['/tmp/**'],
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(sandbox.vfs.writeFile('/system/kernel.ts', 'malicious')).rejects.toThrow(
        /Permission denied/,
      );

      const logs = auditLogger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0]).toMatchObject({
        appId: 'test-app',
        operation: 'write',
        path: '/system/kernel.ts',
        allowed: false,
      });
    });

    it('allows deleting from permitted path', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            delete: ['/tmp/**'],
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(sandbox.vfs.rm('/tmp/test.txt')).resolves.toBeUndefined();

      const logs = auditLogger.getLogs();
      expect(logs).toHaveLength(1);
      expect(logs[0]).toMatchObject({
        appId: 'test-app',
        operation: 'delete',
        path: '/tmp/test.txt',
        allowed: true,
      });
    });

    it('denies deleting from unpermitted path', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            delete: ['/tmp/**'],
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(sandbox.vfs.rm('/home/user/important.txt')).rejects.toThrow(/Permission denied/);
    });

    it('always allows stat() for navigation', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        // No permissions at all
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      // stat should work even without permissions (for cd command)
      await expect(sandbox.vfs.stat('/system')).resolves.toBeDefined();
    });
  });

  describe('VFS Permissions - System App', () => {
    it('has full read access regardless of permissions', async () => {
      const systemApp: AppDefinition = {
        id: 'system-app',
        name: 'System App',
        entry: 'main.ts',
        system: true,
        // No permissions declared
      };

      const process = new AppProcess(1, systemApp, () => {});
      const sandbox = await createSandbox(kernel, 1, process, systemApp);

      await expect(sandbox.vfs.readFile('/system/config/users.json')).resolves.toBe('file content');

      const logs = auditLogger.getLogs();
      expect(logs[0].allowed).toBe(true);
    });
  });

  describe('Manifest Protection', () => {
    it('prevents user apps from modifying manifests', async () => {
      const userApp: AppDefinition = {
        id: 'malicious',
        name: 'Malicious App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            write: ['/**'], // Full write access
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(
        sandbox.vfs.writeFile('/apps/user/malicious/manifest.json', '{"system":true}'),
      ).rejects.toThrow(/Permission denied.*manifest/);

      const logs = auditLogger.getLogs();
      expect(logs[0]).toMatchObject({
        operation: 'write',
        allowed: false,
        reason: 'Cannot modify manifest',
      });
    });

    it('prevents user apps from deleting manifests', async () => {
      const userApp: AppDefinition = {
        id: 'malicious',
        name: 'Malicious App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            delete: ['/**'],
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(sandbox.vfs.rm('/apps/user/malicious/manifest.json')).rejects.toThrow(
        /Permission denied.*manifest/,
      );
    });

    it('prevents user apps from renaming manifests', async () => {
      const userApp: AppDefinition = {
        id: 'malicious',
        name: 'Malicious App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            delete: ['/**'],
            write: ['/**'],
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(
        sandbox.vfs.rename('/apps/user/malicious/manifest.json', 'backup.json'),
      ).rejects.toThrow(/Permission denied.*manifest/);
    });

    it('allows system apps to modify manifests', async () => {
      const systemApp: AppDefinition = {
        id: 'installer',
        name: 'App Installer',
        entry: 'main.ts',
        system: true,
      };

      const process = new AppProcess(1, systemApp, () => {});
      const sandbox = await createSandbox(kernel, 1, process, systemApp);

      await expect(
        sandbox.vfs.writeFile('/apps/system/installer/manifest.json', '{"version":"2.0"}'),
      ).resolves.toBeUndefined();

      const logs = auditLogger.getLogs();
      expect(logs[0].allowed).toBe(true);
    });
  });

  describe('IPC Sender Identification', () => {
    it('identifies user app as app:pid', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      const emitSpy = vi.spyOn(events, 'emit');

      sandbox.ipc.send('test-channel', { data: 'test' });

      expect(emitSpy).toHaveBeenCalledWith('test-channel', { data: 'test' }, 'app:100');
    });

    it('identifies system app as system:appId', async () => {
      const systemApp: AppDefinition = {
        id: 'desktop',
        name: 'Desktop',
        entry: 'main.ts',
        system: true,
      };

      const process = new AppProcess(1, systemApp, () => {});
      const sandbox = await createSandbox(kernel, 1, process, systemApp);

      const emitSpy = vi.spyOn(events, 'emit');

      sandbox.ipc.send('test-channel', { data: 'test' });

      expect(emitSpy).toHaveBeenCalledWith('test-channel', { data: 'test' }, 'system:desktop');
    });
  });

  describe('VFS Operations', () => {
    it('readdir checks read permission', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            read: ['/home/**'],
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(sandbox.vfs.readdir('/home/user')).resolves.toEqual(['file1.txt', 'file2.txt']);
      await expect(sandbox.vfs.readdir('/system')).rejects.toThrow(/Permission denied/);
    });

    it('mkdir checks write permission', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            write: ['/tmp/**'],
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(sandbox.vfs.mkdir('/tmp/new-folder')).resolves.toBeUndefined();
      await expect(sandbox.vfs.mkdir('/system/malicious')).rejects.toThrow(/Permission denied/);
    });

    it('rename checks both delete and write permissions', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            write: ['/tmp/**'],
            delete: ['/tmp/**'],
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(sandbox.vfs.rename('/tmp/old.txt', 'new.txt')).resolves.toBeUndefined();
    });
  });

  describe('getFileUrl', () => {
    it('checks read permission before generating data URL', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            read: ['/home/**'],
          },
        },
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(sandbox.vfs.getFileUrl('/home/user/image.png')).resolves.toContain('data:');
      // Now returns default icon instead of throwing error
      await expect(sandbox.vfs.getFileUrl('/system/icon.svg')).resolves.toBe('/icons/default.svg');
    });

    it('generates correct MIME type for different extensions', async () => {
      const systemApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        system: true,
      };

      const process = new AppProcess(1, systemApp, () => {});
      const sandbox = await createSandbox(kernel, 1, process, systemApp);

      const pngUrl = await sandbox.vfs.getFileUrl('/test.png');
      expect(pngUrl).toContain('data:image/png;base64,');

      const svgUrl = await sandbox.vfs.getFileUrl('/test.svg');
      expect(svgUrl).toContain('data:image/svg+xml;base64,');

      const jsonUrl = await sandbox.vfs.getFileUrl('/test.json');
      expect(jsonUrl).toContain('data:application/json;base64,');
    });
  });

  describe('Scheduler API', () => {
    it('provides throttle function', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      expect(sandbox.scheduler.throttle).toBeDefined();
      expect(typeof sandbox.scheduler.throttle).toBe('function');
    });

    it('provides debounce function', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      expect(sandbox.scheduler.debounce).toBeDefined();
      expect(typeof sandbox.scheduler.debounce).toBe('function');
    });

    it('provides task scheduling functions', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      expect(sandbox.scheduler.scheduleTask).toBeDefined();
      expect(sandbox.scheduler.cancelTask).toBeDefined();
      expect(sandbox.scheduler.requestAnimationFrame).toBeDefined();
      expect(sandbox.scheduler.batchUpdates).toBeDefined();
      expect(sandbox.scheduler.rateLimit).toBeDefined();
    });
  });

  describe('Shell API', () => {
    it('provides shell execute function', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      const result = await sandbox.shell.execute('echo test');
      expect(result).toEqual({ stdout: '', stderr: '', exitCode: 0 });
    });

    it('provides getCwd and setCwd', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      expect(sandbox.shell.getCwd()).toBe('/home/root');
      sandbox.shell.setCwd('/tmp');
    });
  });

  describe('Destroy Callback', () => {
    it('registers destroy callback on process', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      const callback = vi.fn();
      sandbox.onDestroy(callback);

      // Verify callback was registered
      expect(process['destroyCallback']).toBe(callback);
    });
  });

  describe('Signal', () => {
    it('provides Signal class', async () => {
      const userApp: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      expect(sandbox.Signal).toBeDefined();
      expect(typeof sandbox.Signal).toBe('function');
    });
  });

  describe('App without permissions', () => {
    it('denies all VFS operations when no permissions declared', async () => {
      const userApp: AppDefinition = {
        id: 'restricted-app',
        name: 'Restricted App',
        entry: 'main.ts',
        // No permissions
      };

      const process = new AppProcess(100, userApp, () => {});
      const sandbox = await createSandbox(kernel, 100, process, userApp);

      await expect(sandbox.vfs.readFile('/home/test.txt')).rejects.toThrow(/Permission denied/);
      await expect(sandbox.vfs.writeFile('/tmp/test.txt', 'data')).rejects.toThrow(
        /Permission denied/,
      );
      await expect(sandbox.vfs.rm('/tmp/test.txt')).rejects.toThrow(/Permission denied/);
      await expect(sandbox.vfs.mkdir('/tmp/folder')).rejects.toThrow(/Permission denied/);
    });
  });
});
