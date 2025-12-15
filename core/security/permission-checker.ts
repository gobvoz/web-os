import type { AppManifest } from '../app/app-manifest.type';

/**
 * Protected system paths that require special permission to write
 */
const PROTECTED_PATHS = [
  '/system/kernel/**',
  '/system/config/users.json',
  '/system/config/boot.json',
];

/**
 * PermissionChecker validates app permissions for VFS and system operations
 */
export class PermissionChecker {
  constructor(private manifest: AppManifest) {}

  /**
   * Check if app can read from specified path
   */
  canRead(path: string): boolean {
    const patterns = this.manifest.permissions?.vfs?.read || [];

    // No permissions = no access
    if (patterns.length === 0) {
      return false;
    }

    return this.matchesAnyPattern(path, patterns);
  }

  /**
   * Check if app can write to specified path
   */
  canWrite(path: string): boolean {
    // Check if path is protected
    if (this.isProtectedPath(path)) {
      return this.manifest.permissions?.system?.allowProtectedPaths === true;
    }

    const patterns = this.manifest.permissions?.vfs?.write || [];

    // No permissions = no access
    if (patterns.length === 0) {
      return false;
    }

    return this.matchesAnyPattern(path, patterns);
  }

  /**
   * Check if app can delete specified path
   */
  canDelete(path: string): boolean {
    // Protected paths cannot be deleted even with allowProtectedPaths
    if (this.isProtectedPath(path)) {
      return false;
    }

    const patterns = this.manifest.permissions?.vfs?.delete || [];

    // No permissions = no access
    if (patterns.length === 0) {
      return false;
    }

    return this.matchesAnyPattern(path, patterns);
  }

  /**
   * Check if path is protected (requires special system permission)
   */
  private isProtectedPath(path: string): boolean {
    return PROTECTED_PATHS.some(pattern => this.matchGlob(path, pattern));
  }

  /**
   * Check if path matches any of the provided patterns
   */
  private matchesAnyPattern(path: string, patterns: string[]): boolean {
    return patterns.some(pattern => this.matchGlob(path, pattern));
  }

  /**
   * Match path against glob pattern
   * Supports:
   * - ** : any number of directories (including 0)
   * - * : any characters except /
   *
   * Examples:
   * - /** matches /, /home, /home/user/file.txt (everything)
   * - /home/** matches /home, /home/user/file.txt
   * - /home/user/* matches /home/user/file.txt but not /home/user/dir/file.txt
   * - /tmp/*.txt matches /tmp/file.txt but not /tmp/subdir/file.txt
   */
  private matchGlob(path: string, pattern: string): boolean {
    // Normalize paths (remove trailing slashes, except for root)
    const normalizedPath = path === '/' ? '/' : path.replace(/\/+$/, '');
    const normalizedPattern = pattern === '/' ? '/' : pattern.replace(/\/+$/, '');

    // Special case: /** should match everything including /
    if (normalizedPattern === '/**') {
      return true;
    }

    // Check if pattern ends with /** - it should match the base path too
    // e.g., /home/** should match /home and /home/user/file.txt
    if (normalizedPattern.endsWith('/**')) {
      const basePath = normalizedPattern.slice(0, -3); // Remove /**
      if (normalizedPath === basePath || normalizedPath.startsWith(basePath + '/')) {
        return true;
      }
    }

    // Escape special regex characters except * and /
    const regexPattern = normalizedPattern
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      // Replace ** with placeholder
      .replace(/\*\*/g, '__DOUBLE_STAR__')
      // Replace single * with regex for any chars except /
      .replace(/\*/g, '[^/]*')
      // Replace placeholder with regex for any chars including /
      .replace(/__DOUBLE_STAR__/g, '.*');

    // Exact match
    const regex = new RegExp(`^${regexPattern}$`);
    return regex.test(normalizedPath);
  }
}
