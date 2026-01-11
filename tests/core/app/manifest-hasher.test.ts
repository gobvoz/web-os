import { describe, it, expect, beforeEach } from 'vitest';
import { ManifestHasher } from '@core/app/manifest-hasher';
import type { AppDefinition } from '@core/app/app-definition';

describe('ManifestHasher - Integrity Verification', () => {
  let hasher: ManifestHasher;

  beforeEach(() => {
    hasher = new ManifestHasher();
  });

  describe('hash()', () => {
    it('generates consistent hash for same manifest', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const hash1 = await hasher.hash(manifest);
      const hash2 = await hasher.hash(manifest);

      expect(hash1).toBe(hash2);
      expect(hash1).toBeTruthy();
      expect(hash1.length).toBeGreaterThan(10);
    });

    it('generates different hashes for different manifests', async () => {
      const manifest1: AppDefinition = {
        id: 'app-one',
        name: 'App One',
        entry: 'main.ts',
      };

      const manifest2: AppDefinition = {
        id: 'app-two',
        name: 'App Two',
        entry: 'main.ts',
      };

      const hash1 = await hasher.hash(manifest1);
      const hash2 = await hasher.hash(manifest2);

      expect(hash1).not.toBe(hash2);
    });

    it('changes hash when manifest is modified', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const originalHash = await hasher.hash(manifest);

      // Modify manifest
      manifest.name = 'Modified App';

      const newHash = await hasher.hash(manifest);

      expect(newHash).not.toBe(originalHash);
    });

    it('detects permission changes', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const hash1 = await hasher.hash(manifest);

      // Add permissions
      const manifestWithPerms = {
        ...manifest,
        permissions: {
          vfs: {
            read: ['/data/*'],
          },
        },
      };

      const hash2 = await hasher.hash(manifestWithPerms);

      expect(hash2).not.toBe(hash1);
    });

    it('ignores meta fields (manifestHash, source, trusted, installedAt)', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const hash1 = await hasher.hash(manifest);

      // Add meta fields (should be ignored)
      const manifestWithMeta = {
        ...manifest,
        manifestHash: 'abc123',
        source: 'vfs' as const,
        trusted: true,
        installedAt: 123456789,
      };

      const hash2 = await hasher.hash(manifestWithMeta as any);

      // Hashes should be identical - meta fields are normalized out
      expect(hash2).toBe(hash1);
    });
  });

  describe('verify()', () => {
    it('returns true for matching hash', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const hash = await hasher.hash(manifest);
      const isValid = await hasher.verify(manifest, hash);

      expect(isValid).toBe(true);
    });

    it('returns false for non-matching hash', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const originalHash = await hasher.hash(manifest);

      // Modify manifest
      manifest.name = 'Modified App';

      const isValid = await hasher.verify(manifest, originalHash);

      expect(isValid).toBe(false);
    });

    it('returns false for completely wrong hash', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const isValid = await hasher.verify(manifest, 'invalid-hash-123');

      expect(isValid).toBe(false);
    });
  });

  describe('ensureIntegrity()', () => {
    it('passes for valid manifest', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const hash = await hasher.hash(manifest);

      await expect(hasher.ensureIntegrity(manifest, hash)).resolves.toBeUndefined();
    });

    it('throws error for tampered manifest', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const originalHash = await hasher.hash(manifest);

      // Tamper with manifest
      manifest.name = 'Malicious App';

      await expect(hasher.ensureIntegrity(manifest, originalHash)).rejects.toThrow(
        /integrity violation/i,
      );
    });

    it('throws error with descriptive message', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const originalHash = await hasher.hash(manifest);
      manifest.entry = 'malicious.ts';

      await expect(hasher.ensureIntegrity(manifest, originalHash)).rejects.toThrow(
        /expected hash/i,
      );
    });

    it('detects subtle permission escalation', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        permissions: {
          vfs: {
            read: ['/data/test/*'],
          },
        },
      };

      const originalHash = await hasher.hash(manifest);

      // Attacker tries to escalate permissions
      manifest.permissions = {
        vfs: {
          read: ['/data/test/*'],
          write: ['/system/*'], // Added write permission
        },
      };

      await expect(hasher.ensureIntegrity(manifest, originalHash)).rejects.toThrow(
        /integrity violation/i,
      );
    });

    it('detects entry point change', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const originalHash = await hasher.hash(manifest);

      // Attacker changes entry point to malicious code
      manifest.entry = 'malicious.ts';

      await expect(hasher.ensureIntegrity(manifest, originalHash)).rejects.toThrow();
    });
  });

  describe('Hash format', () => {
    it('produces hex string for SHA-256', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
      };

      const hash = await hasher.hash(manifest);

      // SHA-256 produces 64 hex characters, or fallback produces "fallback-" prefix
      const isSHA256 = /^[a-f0-9]{64}$/.test(hash);
      const isFallback = /^fallback-[a-f0-9]+$/.test(hash);

      expect(isSHA256 || isFallback).toBe(true);
    });

    it('is deterministic across multiple calls', async () => {
      const manifest: AppDefinition = {
        id: 'test-app',
        name: 'Test App',
        entry: 'main.ts',
        permissions: {
          vfs: { read: ['/data/*'] },
        },
      };

      const hashes = await Promise.all([
        hasher.hash(manifest),
        hasher.hash(manifest),
        hasher.hash(manifest),
      ]);

      expect(hashes[0]).toBe(hashes[1]);
      expect(hashes[1]).toBe(hashes[2]);
    });
  });

  describe('Real-world scenarios', () => {
    it('detects manifest file replacement attack', async () => {
      // Original legitimate app
      const legitApp: AppDefinition = {
        id: 'calculator',
        name: 'Calculator',
        entry: 'calculator.ts',
      };

      const legitHash = await hasher.hash(legitApp);

      // Attacker replaces manifest with malicious version
      const maliciousApp: AppDefinition = {
        id: 'calculator', // Same ID
        name: 'Calculator', // Same name
        entry: 'keylogger.ts', // Different entry point!
      };

      const isValid = await hasher.verify(maliciousApp, legitHash);
      expect(isValid).toBe(false);
    });

    it('allows safe manifest updates with new hash', async () => {
      // Version 1.0
      const v1: AppDefinition = {
        id: 'text-editor',
        name: 'Text Editor',
        entry: 'main.ts',
        version: '1.0.0',
      };

      const v1Hash = await hasher.hash(v1);

      // Version 2.0 - legitimate update
      const v2: AppDefinition = {
        ...v1,
        version: '2.0.0',
        description: 'Now with syntax highlighting!',
      };

      const v2Hash = await hasher.hash(v2);

      // Old hash should not match new version
      expect(await hasher.verify(v2, v1Hash)).toBe(false);

      // New hash should match new version
      expect(await hasher.verify(v2, v2Hash)).toBe(true);
    });
  });
});
