/**
 * System Roles
 * Defines access levels for users and applications
 */

export enum Role {
  /** Guest user - minimal permissions */
  GUEST = 'guest',
  /** Regular user - standard app permissions */
  USER = 'user',
  /** Admin user - elevated system access */
  ADMIN = 'admin',
  /** System processes - full kernel access */
  SYSTEM = 'system',
}

/**
 * Role hierarchy for permission checking
 * Higher roles inherit permissions from lower roles
 */
export const ROLE_HIERARCHY: Record<Role, Role[]> = {
  [Role.GUEST]: [Role.GUEST],
  [Role.USER]: [Role.GUEST, Role.USER],
  [Role.ADMIN]: [Role.GUEST, Role.USER, Role.ADMIN],
  [Role.SYSTEM]: [Role.GUEST, Role.USER, Role.ADMIN, Role.SYSTEM],
};

/**
 * Check if a role has permission of another role (via hierarchy)
 */
export function hasRolePermission(currentRole: Role, requiredRole: Role): boolean {
  return ROLE_HIERARCHY[currentRole].includes(requiredRole);
}

/**
 * Parse sender string to extract role
 * Format: "app:123" -> USER, "system:taskbar" -> SYSTEM, "kernel" -> SYSTEM, "guest:..." -> GUEST
 */
export function getSenderRole(sender: string): Role {
  if (sender === 'kernel' || sender.startsWith('system:')) {
    return Role.SYSTEM;
  }

  if (sender.startsWith('admin:')) {
    return Role.ADMIN;
  }

  if (sender.startsWith('app:') || sender.startsWith('user:')) {
    return Role.USER;
  }

  if (sender.startsWith('guest:')) {
    return Role.GUEST;
  }

  return Role.GUEST;
}
