export interface ExtractedFile {
  path: string;
  content: Uint8Array;
}

export class TarGzService {
  constructor() {}

  // -------------------------------------------------
  // 0. Check if data is gzipped
  // -------------------------------------------------
  isGzipped(data: Uint8Array): boolean {
    return data.length >= 2 && data[0] === 0x1f && data[1] === 0x8b;
  }

  // -------------------------------------------------
  // 1. GZIP → ArrayBuffer
  // -------------------------------------------------
  async ungzip(data: Uint8Array): Promise<Uint8Array> {
    // Verify gzip magic bytes (0x1f 0x8b)
    if (data.length < 2 || data[0] !== 0x1f || data[1] !== 0x8b) {
      console.error('[TarGzService] Invalid gzip data - magic bytes:', data[0], data[1]);
      throw new Error('Invalid gzip format: missing magic bytes 0x1f 0x8b');
    }
    console.log('[TarGzService] Valid gzip magic bytes, decompressing...');

    try {
      const ds = new DecompressionStream('gzip');
      const decompressed = await new Response(
        new Blob([data]).stream().pipeThrough(ds),
      ).arrayBuffer();
      return new Uint8Array(decompressed);
    } catch (err) {
      console.error('[TarGzService] Gzip decompression failed:', err);
      console.error(
        '[TarGzService] Data length:',
        data.length,
        'First 20 bytes:',
        Array.from(data.slice(0, 20)),
      );
      throw err;
    }
  }

  // -------------------------------------------------
  // 2. TAR parsing
  // -------------------------------------------------
  extractTar(tar: Uint8Array): ExtractedFile[] {
    const files: ExtractedFile[] = [];
    let offset = 0;
    const blockSize = 512;

    while (offset + blockSize <= tar.length) {
      const header = tar.subarray(offset, offset + blockSize);

      // end of archive - two empty blocks
      if (this.isEmptyBlock(header)) break;

      const name = this.getString(header, 0, 100).replace(/\0/g, '').trim();
      const sizeOct = this.getString(header, 124, 12).replace(/\0/g, '').trim();
      const typeFlag = this.getString(header, 156, 1);
      const size = parseInt(sizeOct, 8) || 0;

      // Skip directories (type '5') and handle only regular files (type '0' or empty)
      const isFile = typeFlag === '0' || typeFlag === '' || typeFlag === '\0';

      if (isFile && name && size > 0) {
        const contentStart = offset + blockSize;
        const contentEnd = contentStart + size;
        const content = tar.subarray(contentStart, contentEnd);

        const safePath = this.sanitizePath(name);
        if (safePath) {
          files.push({
            path: safePath,
            content: new Uint8Array(content),
          });
        }
      }

      // Move to next header (content + padding to 512-byte boundary)
      const contentBlocks = Math.ceil(size / blockSize);
      offset += blockSize + contentBlocks * blockSize;
    }

    return files;
  }

  // -------------------------------------------------
  // 3. Extract TAR or TAR.GZ (auto-detect)
  // -------------------------------------------------
  async extractTarGz(data: Uint8Array): Promise<ExtractedFile[]> {
    let tar: Uint8Array;

    if (this.isGzipped(data)) {
      console.log('[TarGzService] Detected gzip, decompressing...');
      tar = await this.ungzip(data);
      console.log('[TarGzService] Decompressed, TAR size:', tar.length);
    } else {
      console.log('[TarGzService] Plain TAR detected, skipping decompression');
      tar = data;
    }

    const files = this.extractTar(tar);
    console.log(
      '[TarGzService] Extracted files:',
      files.map(f => f.path),
    );
    return files;
  }

  // -------------------------------------------------
  // Helpers
  // -------------------------------------------------
  private getString(buf: Uint8Array, start: number, length: number): string {
    return new TextDecoder().decode(buf.subarray(start, start + length));
  }

  private isEmptyBlock(block: Uint8Array): boolean {
    return block.every(b => b === 0);
  }

  private sanitizePath(path: string): string {
    // Replace backslashes with forward slashes to prevent issues going outside the directory
    path = path.replace(/\\/g, '/');

    const parts = path.split('/').filter(p => p !== '.' && p !== '');
    const safe: string[] = [];

    for (const part of parts) {
      if (part === '..') continue;
      safe.push(part);
    }

    return safe.join('/');
  }
}
