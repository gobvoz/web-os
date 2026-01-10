import { describe, it, expect } from 'vitest';
import { AppValidation } from '@core/app/app-validation';

describe('AppValidation - Manifest Validation', () => {
  const validation = new AppValidation();

  describe('validateManifest()', () => {
    it('accepts valid minimal manifest', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: 'main.ts',
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('accepts valid full manifest', () => {
      const manifest = {
        id: 'calculator',
        name: 'Calculator',
        entry: 'main.ts',
        description: 'A simple calculator',
        version: '1.0.0',
        icon: 'icon.svg',
        category: 'Utility',
        system: false,
        permissions: {
          vfs: {
            read: ['/data/*'],
            write: ['/data/*'],
            delete: ['/data/*'],
          },
          system: {
            manageApps: false,
            manageProcesses: false,
          },
          ipc: {
            allowedChannels: ['app:*', 'kernel:get-current-user'],
          },
        },
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(true);
    });

    it('rejects null manifest', () => {
      const result = validation.validateManifest(null);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Manifest must be an object');
    });

    it('rejects manifest without id', () => {
      const manifest = {
        name: 'My App',
        entry: 'main.ts',
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('id');
    });

    it('rejects manifest without name', () => {
      const manifest = {
        id: 'my-app',
        entry: 'main.ts',
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('name');
    });

    it('rejects manifest without entry', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('entry');
    });

    it('rejects invalid id format', () => {
      const manifest = {
        id: 'My-App', // uppercase not allowed
        name: 'My App',
        entry: 'main.ts',
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('invalid characters');
    });

    it('rejects entry with directory traversal', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: '../../../etc/passwd',
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('entry');
      expect(result.error).toContain('traversal');
    });

    it('rejects absolute entry path', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: '/etc/passwd',
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('relative path');
    });

    it('rejects icon with directory traversal', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: 'main.ts',
        icon: '../../../malicious.svg',
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('icon');
      expect(result.error).toContain('traversal');
    });

    it('accepts resolved icon paths', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: 'main.ts',
        icon: '/apps/my-app/icon.svg',
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(true);
    });

    it('rejects invalid description type', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: 'main.ts',
        description: 123, // should be string
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('description');
    });

    it('rejects invalid system type', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: 'main.ts',
        system: 'yes', // should be boolean
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('system');
    });

    it('rejects invalid permissions structure', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: 'main.ts',
        permissions: 'all', // should be object
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Permissions must be an object');
    });

    it('rejects invalid VFS permissions', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            read: '/data/*', // should be array
          },
        },
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('vfs.read');
      expect(result.error).toContain('array');
    });

    it('rejects VFS permissions with non-string elements', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            read: ['/data/*', 123, '/config/*'], // 123 is not string
          },
        },
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('strings');
    });

    it('rejects invalid system permissions type', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: 'main.ts',
        permissions: {
          system: {
            manageApps: 'yes', // should be boolean
          },
        },
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('system.manageApps');
    });

    it('rejects invalid IPC permissions', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: 'main.ts',
        permissions: {
          ipc: {
            allowedChannels: 'app:*', // should be array
          },
        },
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('allowedChannels');
      expect(result.error).toContain('array');
    });

    it('rejects IPC channels with non-string elements', () => {
      const manifest = {
        id: 'my-app',
        name: 'My App',
        entry: 'main.ts',
        permissions: {
          ipc: {
            allowedChannels: ['app:*', 123],
          },
        },
      };

      const result = validation.validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('strings');
    });
  });

  describe('validateAppId()', () => {
    it('accepts valid app IDs', () => {
      const validIds = ['my-app', 'calculator', 'app-123', 'text-editor', 'my-app-v2'];

      for (const id of validIds) {
        const result = validation.validateAppId(id);
        expect(result.valid).toBe(true);
      }
    });

    it('rejects app ID with uppercase', () => {
      const result = validation.validateAppId('MyApp');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('invalid characters');
    });

    it('rejects app ID starting with hyphen', () => {
      const result = validation.validateAppId('-myapp');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('cannot start with a hyphen');
    });

    it('rejects app ID ending with hyphen', () => {
      const result = validation.validateAppId('myapp-');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('cannot end with a hyphen');
    });

    it('rejects app ID with consecutive hyphens', () => {
      const result = validation.validateAppId('my--app');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('consecutive hyphens');
    });

    it('rejects too short app ID', () => {
      const result = validation.validateAppId('a');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('too short');
    });

    it('rejects app ID with special characters', () => {
      const result = validation.validateAppId('my_app!');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('invalid characters');
    });

    it('rejects empty app ID', () => {
      const result = validation.validateAppId('');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('required');
    });
  });
});
