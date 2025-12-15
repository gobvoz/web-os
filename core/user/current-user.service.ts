import { User } from './user';
import { UserManager } from './user-manager';

/**
 * CurrentUserService
 * Manages the currently logged-in user session
 */
export class CurrentUserService {
  private currentUser: User | null = null;

  constructor(private userManager: UserManager) {}

  /**
   * Initialize service
   * Auto-login as root on system boot
   */
  async init(): Promise<void> {
    // Auto-login as root user
    // TODO: In future - load from session storage or show login screen
    const root = this.userManager.getUserByName('root');
    if (root) {
      this.currentUser = root;
      console.log(`[CurrentUser] Auto-logged in as: ${root.username}`);
    } else {
      console.error('[CurrentUser] Root user not found!');
    }
  }

  /**
   * Get current logged-in user
   */
  getCurrentUser(): User {
    if (!this.currentUser) {
      throw new Error('No user logged in');
    }
    return this.currentUser;
  }

  /**
   * Login as a user
   * @param username - Username to login as
   * @param _password - Password (not checked yet, for future use)
   */
  async login(username: string, _password?: string): Promise<User> {
    // TODO: In future - check password hash
    const user = this.userManager.getUserByName(username);
    if (!user) {
      throw new Error(`User '${username}' not found`);
    }

    this.currentUser = user;
    console.log(`[CurrentUser] Logged in as: ${username}`);

    return user;
  }

  /**
   * Logout current user
   */
  logout(): void {
    if (this.currentUser) {
      console.log(`[CurrentUser] Logged out: ${this.currentUser.username}`);
      this.currentUser = null;
    }
  }

  /**
   * Check if user is logged in
   */
  isLoggedIn(): boolean {
    return this.currentUser !== null;
  }

  /**
   * Check if current user is admin
   */
  isAdmin(): boolean {
    return this.currentUser?.groups.includes('admin') ?? false;
  }

  /**
   * Check if current user is in a specific group
   */
  isInGroup(group: string): boolean {
    return this.currentUser?.groups.includes(group) ?? false;
  }
}
