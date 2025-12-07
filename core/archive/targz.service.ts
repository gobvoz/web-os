export interface ExtractedFile {
  path: string;
  content: Uint8Array;
}

export class TarGzService {
  constructor() {}

  // -------------------------------------------------
  // 1. GZIP → ArrayBuffer
  // -------------------------------------------------
  async ungzip(data: Uint8Array): Promise<Uint8Array> {
    const ds = new DecompressionStream('gzip');
    const decompressed = await new Response(
      new Blob([data]).stream().pipeThrough(ds),
    ).arrayBuffer();

    return new Uint8Array(decompressed);
  }

  // -------------------------------------------------
  // 2. TAR parsing
  // -------------------------------------------------
  extractTar(tar: Uint8Array): ExtractedFile[] {
    const files: ExtractedFile[] = [];
    let offset = 0;
    const blockSize = 512;

    while (offset < tar.length) {
      const header = tar.subarray(offset, offset + blockSize);

      // end of archive
      if (this.isEmptyBlock(header)) break;

      const name = this.getString(header, 0, 100).trim();
      const sizeOct = this.getString(header, 124, 12).trim();
      const size = parseInt(sizeOct, 8);

      const contentStart = offset + blockSize;
      const contentEnd = contentStart + size;

      const content = tar.subarray(contentStart, contentEnd);

      // normalize path
      if (name && size >= 0) {
        const safePath = this.sanitizePath(name);
        files.push({
          path: safePath,
          content: new Uint8Array(content),
        });
      }

      // move offset to next header
      const padding = (blockSize - (size % blockSize)) % blockSize;
      offset = contentEnd + padding;
    }

    return files;
  }

  // -------------------------------------------------
  // 3. Ungzip + Extract TAR in one call
  // -------------------------------------------------
  async extractTarGz(data: Uint8Array): Promise<ExtractedFile[]> {
    const tar = await this.ungzip(data);
    return this.extractTar(tar);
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
