/**
 * IPC Permission Policy
 * Defines which roles can access which IPC channels
 */

import { Role } from './roles';
import { IPC } from '../ipc/types/ipc-channels.type';

/**
 * Channel permission requirements
 * Maps channel patterns to required roles and optional app permissions
 */
export interface ChannelPermission {
  /** Minimum role required to use this channel */
  minRole: Role;

  /** Optional: specific app permission required (e.g., 'manageApps', 'executeCommands') */
  appPermission?: keyof import('../app/app-manifest.type').SystemPermissions;

  /** Description for audit logs */
  description: string;
}

/**
 * Permission policy for all IPC channels
 */
export const IPC_PERMISSIONS: Record<string, ChannelPermission> = {
  // ============================================================================
  // SYSTEM CHANNELS - Require SYSTEM role (kernel, system apps)
  // ============================================================================

  [IPC.Kernel.ProcessKill]: {
    minRole: Role.SYSTEM,
    description: 'Kill process by PID',
  },

  [IPC.Kernel.ProcessList]: {
    minRole: Role.SYSTEM,
    description: 'List all running processes',
  },

  [IPC.Kernel.TaskbarGetPinnedApps]: {
    minRole: Role.SYSTEM,
    description: 'Get taskbar pinned apps',
  },

  [IPC.Kernel.AppSetTaskbarPinned]: {
    minRole: Role.SYSTEM,
    description: 'Pin/unpin app to taskbar',
  },

  [IPC.Installer.Approve]: {
    minRole: Role.ADMIN,
    description: 'Approve pending app installation',
  },

  [IPC.Installer.Reject]: {
    minRole: Role.ADMIN,
    description: 'Reject pending app installation',
  },

  [IPC.Installer.InstallFromVFS]: {
    minRole: Role.ADMIN,
    appPermission: 'manageApps',
    description: 'Install app from VFS path',
  },

  [IPC.Audit.GetLogs]: {
    minRole: Role.SYSTEM,
    description: 'Query audit logs (system apps only)',
  },

  [IPC.Audit.ClearLogs]: {
    minRole: Role.SYSTEM,
    description: 'Clear all audit logs',
  },

  [IPC.EventTracer.GetEvents]: {
    minRole: Role.SYSTEM,
    description: 'Get EventBus traces (system apps only)',
  },

  [IPC.EventTracer.Clear]: {
    minRole: Role.SYSTEM,
    description: 'Clear EventBus traces',
  },

  // Window management (system apps like taskbar, desktop)
  [IPC.Window.GetAll]: {
    minRole: Role.SYSTEM,
    description: 'Get all windows list',
  },

  // WorkArea management (taskbar)
  [IPC.WorkArea.Register]: {
    minRole: Role.SYSTEM,
    description: 'Register reserved screen area',
  },

  [IPC.WorkArea.Unregister]: {
    minRole: Role.SYSTEM,
    description: 'Unregister reserved screen area',
  },

  // ============================================================================
  // USER CHANNELS - Accessible to regular apps (USER role and above)
  // ============================================================================

  [IPC.App.Launch]: {
    minRole: Role.USER,
    description: 'Launch application by ID',
  },

  [IPC.App.Start]: {
    minRole: Role.USER,
    description: 'Start application',
  },

  [IPC.App.GetInstalledApps]: {
    minRole: Role.USER,
    description: 'Query installed apps',
  },

  [IPC.Window.Create]: {
    minRole: Role.GUEST,
    description: 'Create new window',
  },

  [IPC.Window.Destroy]: {
    minRole: Role.GUEST,
    description: 'Destroy window',
  },

  [IPC.Window.Focus]: {
    minRole: Role.GUEST,
    description: 'Focus window',
  },

  [IPC.Window.Minimize]: {
    minRole: Role.USER,
    description: 'Minimize window',
  },

  [IPC.Window.Restore]: {
    minRole: Role.USER,
    description: 'Restore window',
  },

  [IPC.Window.Update]: {
    minRole: Role.USER,
    description: 'Update window content',
  },

  [IPC.Dialog.Show]: {
    minRole: Role.USER,
    description: 'Show dialog to user',
  },

  [IPC.Notification.New]: {
    minRole: Role.USER,
    description: 'Show notification',
  },

  // VFS operations - require USER role (permissions checked separately by VFS middleware)
  [IPC.VFS.Stat]: {
    minRole: Role.USER,
    description: 'Get file/directory stats',
  },

  [IPC.VFS.ReadDir]: {
    minRole: Role.USER,
    description: 'Read directory contents',
  },

  [IPC.VFS.ReadFile]: {
    minRole: Role.USER,
    description: 'Read file contents',
  },

  [IPC.VFS.WriteFile]: {
    minRole: Role.USER,
    description: 'Write file',
  },

  [IPC.VFS.MkDir]: {
    minRole: Role.USER,
    description: 'Create directory',
  },

  [IPC.VFS.Remove]: {
    minRole: Role.USER,
    description: 'Remove file/directory',
  },

  [IPC.VFS.Rename]: {
    minRole: Role.USER,
    description: 'Rename file/directory',
  },

  [IPC.VFS.Copy]: {
    minRole: Role.USER,
    description: 'Copy file/directory',
  },

  // ============================================================================
  // GUEST CHANNELS - Minimal access (read-only info)
  // ============================================================================

  [IPC.Kernel.GetCurrentUser]: {
    minRole: Role.GUEST,
    description: 'Get current user info',
  },

  [IPC.Desktop.GetApps]: {
    minRole: Role.GUEST,
    description: 'Get desktop apps (read-only)',
  },
};

/**
 * Get permission requirements for a channel
 * Returns undefined if channel is not restricted (default allow for unspecified channels)
 */
export function getChannelPermission(channel: string): ChannelPermission | undefined {
  return IPC_PERMISSIONS[channel];
}

/**
 * Check if a channel requires elevated permissions
 */
export function isRestrictedChannel(channel: string): boolean {
  return channel in IPC_PERMISSIONS;
}

/**
 * Get all channels requiring a specific role
 */
export function getChannelsByRole(role: Role): string[] {
  return Object.entries(IPC_PERMISSIONS)
    .filter(([_, perm]) => perm.minRole === role)
    .map(([channel]) => channel);
}
