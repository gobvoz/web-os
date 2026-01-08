/**
 * Type-safe Service Map
 * Defines all available services and their types
 */

import type { EventBus } from '../ipc/event-bus';
import type { ProcessManager } from '../process/process-manager';
import type { Scheduler } from './scheduler';
import type { AppRegistry } from '../app/app-registry';
import type { AppLoader } from '../app/app-loader';
import type { AppRuntimeService } from '../app/app-runtime.service';
import type { AuditLogger } from '../security/audit-logger';
import type { ShellService } from '../shell/shell.service';
import type { CurrentUserService } from '../user/current-user.service';
import type { UserManager } from '../user/user-manager';
import type { Logger } from '../logging/logger';
import type { BootstrapLogger } from '../logging/bootstrap-logger';
import type { IndexedDBVFS } from '../vfs/indexeddb-vfs';
import type { WindowManagerService } from '../ui/window-manager.service';
import type { DialogService } from '../ui/dialog.service';
import type { NotificationService } from '../notifications/notification.service';
import type { InstallerService } from '../app/installer.service';
import type { TaskbarSettingsService } from '../services/taskbar-settings.service';
import type { DesktopSettingsService } from '../services/desktop-settings.service';
import type { WorkAreaService } from '../ui/work-area.service';
import type { WindowRenderer } from '../../ui/window-renderer';
import type { GlobalErrorHandler } from '../app/global-error-handler';

/**
 * Central registry of all system services with their types
 *
 * Usage:
 * ```typescript
 * const events = await kernel.getService('events'); // Type: EventBus
 * const vfs = await kernel.getService('vfs');       // Type: IndexedDBVFS
 * ```
 *
 * Benefits:
 * - Compile-time type safety
 * - Auto-complete for service names
 * - Prevents typos in service names
 * - Clear documentation of available services
 */
export interface ServiceMap {
  // Core Services
  events: EventBus;
  processes: ProcessManager;
  scheduler: Scheduler;

  // App System
  appRegistry: AppRegistry;
  appLoader: AppLoader;
  appRuntime: AppRuntimeService;
  installer: InstallerService;

  // Security & Audit
  auditLogger: AuditLogger;
  errorHandler: GlobalErrorHandler;

  // User Management
  currentUser: CurrentUserService;
  userManager: UserManager;

  // Logging
  logger: Logger;
  bootstrapLogger: BootstrapLogger;

  // File System
  vfs: IndexedDBVFS;

  // UI Services
  windows: WindowManagerService;
  windowManager: WindowManagerService; // Alias for 'windows'
  windowRenderer: WindowRenderer;
  dialogs: DialogService;
  notifications: NotificationService;
  workArea: WorkAreaService;

  // Shell
  shell: ShellService;

  // Settings Services
  taskbarSettings: TaskbarSettingsService;
  desktopSettings: DesktopSettingsService;
}

/**
 * Extract service name keys
 */
export type ServiceName = keyof ServiceMap;

/**
 * Get service type by name
 */
export type ServiceType<K extends ServiceName> = ServiceMap[K];
