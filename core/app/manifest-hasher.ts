import { AppDefinition } from './app-definition';

/**
 * Manifest Hasher - computes cryptographic hashes of app manifests
 * Used for integrity verification and change detection
 */
export class ManifestHasher {
  /**
   * Normalize manifest for hashing - extract only AppDefinition fields
   * Removes meta fields like manifestHash, source, trusted, installedAt
   */
  private normalizeManifest(manifest: any): AppDefinition {
    const {
      id,
      name,
      entry,
      version,
      description,
      system,
      icon,
      styles,
      pinnedToTaskbar,
      window,
      permissions,
    } = manifest;

    // Only include defined fields
    const normalized: any = { id, name, entry };
    if (version !== undefined) normalized.version = version;
    if (description !== undefined) normalized.description = description;
    if (system !== undefined) normalized.system = system;
    if (icon !== undefined) normalized.icon = icon;
    if (styles !== undefined) normalized.styles = styles;
    if (pinnedToTaskbar !== undefined) normalized.pinnedToTaskbar = pinnedToTaskbar;
    if (window !== undefined) normalized.window = window;
    if (permissions !== undefined) normalized.permissions = permissions;

    return normalized;
  }

  /**
   * Compute manifest hash (SHA-256 if available, fallback to simple hash)
   */
  async hash(manifest: AppDefinition): Promise<string> {
    // Normalize to ensure consistent hashing regardless of extra fields
    const normalized = this.normalizeManifest(manifest);
    const str = JSON.stringify(normalized);

    // Try Web Crypto API (browser/modern Node.js)
    try {
      type SubtleLike = {
        digest(alg: string, data: ArrayBuffer | ArrayBufferView): Promise<ArrayBuffer>;
      };
      const maybeCrypto = globalThis as unknown as { crypto?: { subtle?: SubtleLike } };
      const subtle = maybeCrypto.crypto?.subtle;

      if (subtle && typeof subtle.digest === 'function') {
        const data = new TextEncoder().encode(str);
        const hashBuf = await subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuf));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch {
      // Fallthrough to fallback
    }

    // Fallback: simple non-cryptographic hash for environments without SubtleCrypto
    return this.fallbackHash(str);
  }

  /**
   * Simple non-cryptographic hash (for testing/legacy environments)
   */
  private fallbackHash(str: string): string {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = (h << 5) - h + str.charCodeAt(i);
      h |= 0; // Convert to 32-bit integer
    }
    return `fallback-${(h >>> 0).toString(16)}`;
  }

  /**
   * Verify manifest integrity by comparing computed hash with stored hash
   * Returns true if hashes match, false otherwise
   */
  async verify(manifest: AppDefinition, expectedHash: string): Promise<boolean> {
    const actualHash = await this.hash(manifest);
    return actualHash === expectedHash;
  }

  /**
   * Check if manifest has been modified since installation
   * Throws error if hashes don't match
   */
  async ensureIntegrity(manifest: AppDefinition, expectedHash: string): Promise<void> {
    const actualHash = await this.hash(manifest);

    if (actualHash !== expectedHash) {
      throw new Error(
        `Manifest integrity violation: expected hash ${expectedHash}, got ${actualHash}. ` +
          `Manifest may have been tampered with.`,
      );
    }
  }
}
