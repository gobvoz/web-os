/**
 * User Interface
 * Represents a system user with permissions and home directory
 */

export interface User {
  uid: number; // User ID (unique)
  username: string; // Login name
  displayName?: string; // Display name
  homeDir: string; // /home/username
  groups: string[]; // ['users', 'admin', ...]
  createdAt: number; // Timestamp
}

/**
 * System user IDs
 */
export const SYSTEM_USERS = {
  ROOT: 0,
  GUEST: 1000,
} as const;
