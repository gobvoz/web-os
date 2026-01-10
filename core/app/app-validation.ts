import { AppDefinition } from './app-definition';

export interface AppDefinitionExtended extends AppDefinition {
  system?: boolean;
  extensions?: string[];
  manifestHash?: string;
  source?: 'download' | 'vfs' | 'system';
  trusted?: boolean;
  installedAt?: number;
  pendingApproval?: boolean;
}

/**
 * App Validation - validates app IDs and resolves icon paths
 */
export class AppValidation {
  /**
   * Validates application ID format
   * Rules:
   * - Only lowercase letters (a-z), numbers (0-9), hyphens (-)
   * - Minimum 2 characters
   * - Cannot start or end with hyphen
   * - Cannot contain consecutive hyphens
   */
  validateAppId(id: string): { valid: boolean; error?: string } {
    if (!id || typeof id !== 'string') {
      return { valid: false, error: 'Application ID is required and must be a string' };
    }

    if (id.length < 2) {
      return { valid: false, error: `Application ID "${id}" is too short (minimum 2 characters)` };
    }

    // Check for valid characters only: a-z, 0-9, hyphen
    const validCharsRegex = /^[a-z0-9-]+$/;
    if (!validCharsRegex.test(id)) {
      return {
        valid: false,
        error: `Application ID "${id}" contains invalid characters. Only lowercase letters, numbers, and hyphens are allowed`,
      };
    }

    // Cannot start with hyphen
    if (id.startsWith('-')) {
      return { valid: false, error: `Application ID "${id}" cannot start with a hyphen` };
    }

    // Cannot end with hyphen
    if (id.endsWith('-')) {
      return { valid: false, error: `Application ID "${id}" cannot end with a hyphen` };
    }

    // Cannot contain consecutive hyphens
    if (id.includes('--')) {
      return { valid: false, error: `Application ID "${id}" cannot contain consecutive hyphens` };
    }

    return { valid: true };
  }

  /**
   * Validates full manifest structure before installation
   * Checks required fields, types, and security constraints
   */
  validateManifest(manifest: unknown): { valid: boolean; error?: string } {
    // Type check
    if (!manifest || typeof manifest !== 'object') {
      return { valid: false, error: 'Manifest must be an object' };
    }

    const m = manifest as Record<string, unknown>;

    // Required fields
    if (!m.id || typeof m.id !== 'string') {
      return { valid: false, error: 'Manifest must have a valid "id" field (string)' };
    }

    if (!m.name || typeof m.name !== 'string') {
      return { valid: false, error: 'Manifest must have a valid "name" field (string)' };
    }

    if (!m.entry || typeof m.entry !== 'string') {
      return { valid: false, error: 'Manifest must have a valid "entry" field (string)' };
    }

    // Validate ID format
    const idValidation = this.validateAppId(m.id);
    if (!idValidation.valid) {
      return idValidation;
    }

    // Validate optional fields if present
    if (m.description !== undefined && typeof m.description !== 'string') {
      return { valid: false, error: 'Field "description" must be a string' };
    }

    if (m.version !== undefined && typeof m.version !== 'string') {
      return { valid: false, error: 'Field "version" must be a string' };
    }

    if (m.icon !== undefined && typeof m.icon !== 'string') {
      return { valid: false, error: 'Field "icon" must be a string' };
    }

    if (m.category !== undefined && typeof m.category !== 'string') {
      return { valid: false, error: 'Field "category" must be a string' };
    }

    if (m.system !== undefined && typeof m.system !== 'boolean') {
      return { valid: false, error: 'Field "system" must be a boolean' };
    }

    // Validate permissions structure
    if (m.permissions !== undefined) {
      const permsValidation = this.validatePermissions(m.permissions);
      if (!permsValidation.valid) {
        return permsValidation;
      }
    }

    // Security: entry point must be relative path, no traversal
    if (typeof m.entry === 'string') {
      if (m.entry.includes('..') || m.entry.startsWith('/')) {
        return {
          valid: false,
          error: 'Field "entry" must be a relative path without directory traversal',
        };
      }
    }

    // Security: icon must be relative path if provided
    if (typeof m.icon === 'string' && m.icon !== '') {
      if (m.icon.startsWith('/apps/') || m.icon.startsWith('/icons/')) {
        // Already resolved, ok
      } else if (m.icon.includes('..') || m.icon.startsWith('/')) {
        return {
          valid: false,
          error: 'Field "icon" must be a relative path without directory traversal',
        };
      }
    }

    return { valid: true };
  }

  /**
   * Validates permissions structure
   */
  private validatePermissions(permissions: unknown): { valid: boolean; error?: string } {
    if (typeof permissions !== 'object' || permissions === null) {
      return { valid: false, error: 'Permissions must be an object' };
    }

    const p = permissions as Record<string, unknown>;

    // Validate VFS permissions
    if (p.vfs !== undefined) {
      if (typeof p.vfs !== 'object' || p.vfs === null) {
        return { valid: false, error: 'Permissions.vfs must be an object' };
      }

      const vfs = p.vfs as Record<string, unknown>;

      if (vfs.read !== undefined && !Array.isArray(vfs.read)) {
        return { valid: false, error: 'Permissions.vfs.read must be an array of strings' };
      }

      if (vfs.write !== undefined && !Array.isArray(vfs.write)) {
        return { valid: false, error: 'Permissions.vfs.write must be an array of strings' };
      }

      if (vfs.delete !== undefined && !Array.isArray(vfs.delete)) {
        return { valid: false, error: 'Permissions.vfs.delete must be an array of strings' };
      }

      // Validate array elements are strings
      const arrays = [vfs.read, vfs.write, vfs.delete].filter(a => a !== undefined);
      for (const arr of arrays) {
        if (Array.isArray(arr) && !arr.every(item => typeof item === 'string')) {
          return { valid: false, error: 'VFS permission paths must be strings' };
        }
      }
    }

    // Validate system permissions
    if (p.system !== undefined) {
      if (typeof p.system !== 'object' || p.system === null) {
        return { valid: false, error: 'Permissions.system must be an object' };
      }

      const sys = p.system as Record<string, unknown>;

      const booleanFields = ['manageApps', 'manageProcesses', 'accessAudit', 'allowProtectedPaths'];

      for (const field of booleanFields) {
        if (sys[field] !== undefined && typeof sys[field] !== 'boolean') {
          return { valid: false, error: `Permissions.system.${field} must be a boolean` };
        }
      }
    }

    // Validate IPC permissions
    if (p.ipc !== undefined) {
      if (typeof p.ipc !== 'object' || p.ipc === null) {
        return { valid: false, error: 'Permissions.ipc must be an object' };
      }

      const ipc = p.ipc as Record<string, unknown>;

      if (ipc.allowedChannels !== undefined && !Array.isArray(ipc.allowedChannels)) {
        return { valid: false, error: 'Permissions.ipc.allowedChannels must be an array' };
      }

      if (
        Array.isArray(ipc.allowedChannels) &&
        !ipc.allowedChannels.every(ch => typeof ch === 'string')
      ) {
        return { valid: false, error: 'IPC channel names must be strings' };
      }
    }

    return { valid: true };
  }

  /**
   * Resolves and sanitizes icon path for security
   * Security: Always resolve icon path within app's own folder
   * Apps cannot access icons outside their directory
   */
  resolveIconPath(appDef: AppDefinitionExtended): void {
    if (appDef.icon) {
      // Skip if already resolved (starts with /apps/ or /icons/)
      if (appDef.icon.startsWith('/apps/') || appDef.icon.startsWith('/icons/')) {
        return;
      }

      // Remove any path traversal attempts (../, ./, /)
      let iconFile = appDef.icon
        .replace(/^\.?\/+/, '') // Remove leading ./ or /
        .replace(/\.\.\//g, '') // Remove ../ attempts
        .replace(/\\/g, '/'); // Normalize backslashes

      // If empty after sanitization, use default
      if (!iconFile) {
        iconFile = 'icon.svg';
      }

      // Force icon to be within app folder
      appDef.icon = `/apps/${appDef.id}/${iconFile}`;
    } else {
      // No icon specified - use default
      appDef.icon = '/icons/default.svg';
    }
  }
}
