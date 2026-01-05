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
