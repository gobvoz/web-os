/**
 * VFS Driver Interface
 * Abstract interface for virtual file system implementations
 * Allows pluggable storage backends (IndexedDB, Memory, Remote, etc.)
 */

export interface VFSRecord {
  path: string;
  name?: string;
  parent?: string;
  type: 'file' | 'dir';
  content?: Uint8Array | string | null;
  createdAt: number;
  modifiedAt: number;
}

export interface VFSDriver {
  // ============================================
  // LIFECYCLE
  // ============================================

  /**
   * Initialize the VFS driver (open database, connect to server, etc.)
   */
  init(): Promise<void>;

  /**
   * Create default file system structure (root directory, etc.)
   */
  initDefaultStructure(): Promise<void>;

  // ============================================
  // DIRECTORY OPERATIONS
  // ============================================

  /**
   * Create a directory at the given path
   * @param path - Absolute path starting with '/'
   * @throws Error if parent directory doesn't exist
   */
  mkdir(path: string): Promise<void>;

  /**
   * List contents of a directory
   * @param path - Absolute path to directory
   * @returns Array of file/directory names (not full paths)
   */
  readdir(path: string): Promise<string[]>;

  // ============================================
  // FILE OPERATIONS
  // ============================================

  /**
   * Write data to a file (creates or overwrites)
   * @param path - Absolute path to file
   * @param data - File content (string or binary)
   * @throws Error if parent directory doesn't exist
   */
  writeFile(path: string, data: string | Uint8Array): Promise<void>;

  /**
   * Read file contents
   * @param path - Absolute path to file
   * @returns File content or null if not found
   */
  readFile(path: string): Promise<string | Uint8Array | null>;

  // ============================================
  // FILE SYSTEM METADATA
  // ============================================

  /**
   * Get file/directory metadata
   * @param path - Absolute path
   * @returns VFSRecord with metadata or null if not found
   */
  stat(path: string): Promise<VFSRecord | null>;

  // ============================================
  // DESTRUCTIVE OPERATIONS
  // ============================================

  /**
   * Remove file or directory (recursive for directories)
   * @param path - Absolute path to remove
   */
  rm(path: string): Promise<void>;

  /**
   * Rename file or directory
   * @param oldPath - Current absolute path
   * @param newName - New name (not full path)
   * @throws Error if source doesn't exist
   */
  rename(oldPath: string, newName: string): Promise<void>;

  /**
   * Copy file or directory (recursive for directories)
   * @param sourcePath - Source absolute path
   * @param destPath - Destination absolute path
   * @throws Error if source doesn't exist
   */
  copy(sourcePath: string, destPath: string): Promise<void>;
}
