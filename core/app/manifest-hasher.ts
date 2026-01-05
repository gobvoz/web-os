import { AppDefinition } from './app-definition';

/**
 * Manifest Hasher - computes cryptographic hashes of app manifests
 * Used for integrity verification and change detection
 */
export class ManifestHasher {
  /**
   * Compute manifest hash (SHA-256 if available, fallback to simple hash)
   */
  async hash(manifest: AppDefinition): Promise<string> {
    const str = JSON.stringify(manifest);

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
}
