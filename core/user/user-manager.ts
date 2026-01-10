import { User, SYSTEM_USERS } from './user';
import { Role } from '../security/roles';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';

/**
 * UserManager
 * Manages system users: creation, deletion, storage
 */
export class UserManager {
  private users = new Map<number, User>();
  private usersByName = new Map<string, User>();
  private nextUid = 1001; // After system users

  constructor(private vfs: VFSDriver) {}

  /**
   * Initialize user manager
   * Loads users from VFS and creates default users if needed
   */
  async init(): Promise<void> {
    await this.loadUsers();

    // Create default users if none exist
    if (this.users.size === 0) {
      await this.createDefaultUsers();
    }
  }

  /**
   * Create default system users
   */
  private async createDefaultUsers(): Promise<void> {
    console.log('[UserManager] Creating default users');

    // Root user (admin role)
    await this.createUser({
      uid: SYSTEM_USERS.ROOT,
      username: 'root',
      displayName: 'Administrator',
      homeDir: '/root',
      role: Role.ADMIN,
      groups: ['root', 'admin', 'users'],
    });

    // Guest user (guest role)
    await this.createUser({
      uid: SYSTEM_USERS.GUEST,
      username: 'guest',
      displayName: 'Guest User',
      homeDir: '/home/guest',
      role: Role.GUEST,
      groups: ['guests'],
    });

    // Default user (user role)
    await this.createUser({
      uid: this.getNextUid(),
      username: 'user',
      displayName: 'Default User',
      homeDir: '/home/user',
      role: Role.USER,
      groups: ['users'],
    });
  }

  /**
   * Load users from /system/config/users.json
   */
  private async loadUsers(): Promise<void> {
    try {
      const data = await this.vfs.readFile('/system/config/users.json');
      if (data) {
        const usersData = typeof data === 'string' ? data : new TextDecoder().decode(data);
        const users = JSON.parse(usersData) as User[];
        users.forEach(u => {
          this.users.set(u.uid, u);
          this.usersByName.set(u.username, u);
          // Update nextUid to be higher than any existing user
          if (u.uid >= this.nextUid) {
            this.nextUid = u.uid + 1;
          }
        });
      }
    } catch {
      // File doesn't exist - will create default users
      console.log('[UserManager] No users.json found, creating default users');
    }
  }

  /**
   * Create a new user
   */
  async createUser(userData: Omit<User, 'createdAt'>): Promise<User> {
    // Check if username already exists
    if (this.usersByName.has(userData.username)) {
      throw new Error(`User '${userData.username}' already exists`);
    }

    // Check if UID already exists
    if (this.users.has(userData.uid)) {
      throw new Error(`UID ${userData.uid} already exists`);
    }

    const newUser: User = {
      ...userData,
      createdAt: Date.now(),
    };

    this.users.set(newUser.uid, newUser);
    this.usersByName.set(newUser.username, newUser);

    // Create home directory structure
    try {
      await this.vfs.mkdir(newUser.homeDir);
      await this.vfs.mkdir(`${newUser.homeDir}/.config`);
    } catch {
      // Directory might already exist, that's ok
      console.log(`[UserManager] Home directory for ${newUser.username} already exists`);
    }

    // Save users to disk
    await this.saveUsers();

    console.log(`[UserManager] Created user: ${newUser.username} (UID: ${newUser.uid})`);
    return newUser;
  }

  /**
   * Delete a user
   */
  async deleteUser(uid: number): Promise<void> {
    // Cannot delete system users
    if (uid === SYSTEM_USERS.ROOT || uid === SYSTEM_USERS.GUEST) {
      throw new Error('Cannot delete system user');
    }

    const user = this.users.get(uid);
    if (!user) {
      throw new Error(`User with UID ${uid} not found`);
    }

    this.users.delete(uid);
    this.usersByName.delete(user.username);

    await this.saveUsers();

    console.log(`[UserManager] Deleted user: ${user.username} (UID: ${uid})`);
  }

  /**
   * Get user by UID
   */
  getUser(uid: number): User | undefined {
    return this.users.get(uid);
  }

  /**
   * Get user by username
   */
  getUserByName(username: string): User | undefined {
    return this.usersByName.get(username);
  }

  /**
   * List all users
   */
  listUsers(): User[] {
    return Array.from(this.users.values());
  }

  /**
   * Get next available UID
   */
  getNextUid(): number {
    return this.nextUid++;
  }

  /**
   * Save users to /system/config/users.json
   */
  private async saveUsers(): Promise<void> {
    const users = Array.from(this.users.values());
    await this.vfs.writeFile('/system/config/users.json', JSON.stringify(users, null, 2));
  }
}
