/**
 * IPC Channel definitions with typed payloads
 * Provides type safety for EventBus communication
 */

// ============================================================================
// CHANNEL CONSTANTS
// ============================================================================

/**
 * Centralized IPC channel name constants
 * Use these instead of magic strings: IPC.Kernel.ProcessKill instead of 'kernel:process:kill'
 */
export const IPC = {
  Kernel: {
    GetCurrentUser: 'kernel:get-current-user',
    CurrentUserInfo: 'kernel:current-user-info',
    AppSetTaskbarPinned: 'kernel:app:set-taskbar-pinned',
    AppLaunch: 'kernel:app:launch',
    ProcessKill: 'kernel:process:kill',
    ProcessKillResponse: 'kernel:process:kill-response',
    ProcessList: 'kernel:process:list',
    ProcessListResponse: 'kernel:process:list-response',
    TaskbarGetPinnedApps: 'kernel:taskbar:get-pinned-apps',
    TaskbarPinnedAppsResponse: 'kernel:taskbar:pinned-apps-response',
    TaskbarAppPinned: 'kernel:taskbar:app-pinned',
    TaskbarAppUnpinned: 'kernel:taskbar:app-unpinned',
  },
  Taskbar: {
    WindowCreated: 'taskbar:window-created',
    WindowDestroyed: 'taskbar:window-destroyed',
    WindowRestored: 'taskbar:window-restored',
    WindowMinimized: 'taskbar:window-minimized',
  },
  Desktop: {
    GetApps: 'desktop:get-apps',
    AppsResponse: 'desktop:apps-response',
    SaveApps: 'desktop:save-apps',
    GetAppsList: 'desktop:get-apps-list',
    AppsList: 'desktop:apps-list',
    Ready: 'desktop:ready',
  },
  Process: {
    Killed: 'process:killed',
  },
  WorkArea: {
    Register: 'workarea:register',
    Unregister: 'workarea:unregister',
  },
  VFS: {
    Stat: 'vfs:stat',
    ReadDir: 'vfs:readdir',
    ReadFile: 'vfs:readfile',
    WriteFile: 'vfs:writefile',
    MkDir: 'vfs:mkdir',
    Remove: 'vfs:remove',
    Rename: 'vfs:rename',
    Copy: 'vfs:copy',
  },
  App: {
    Launch: 'app:launch',
    Start: 'app:start',
    Register: 'app:register',
    GetInstalledApps: 'app:get-installed-apps',
    InstalledAppsResponse: 'app:installed-apps-response',
    OpenFile: 'open-file',
  },
  Installer: {
    ListPending: 'installer:list-pending',
    Pending: 'installer:pending',
    Approved: 'installer:approved',
    Rejected: 'installer:rejected',
    Done: 'installer:done',
    Failed: 'installer:failed',
    Approve: 'installer:approve',
    ApproveDone: 'installer:approve:done',
    ApproveFailed: 'installer:approve:failed',
    Reject: 'installer:reject',
    RejectDone: 'installer:reject:done',
    RejectFailed: 'installer:reject:failed',
    InstallFromVFS: 'installer:install-from-vfs',
  },
  Window: {
    Create: 'ui:window:create',
    Destroy: 'ui:window:destroy',
    Focus: 'ui:window:focus',
    FocusOrMinimize: 'ui:window:focus-or-minimize',
    Update: 'ui:window:update',
    Restore: 'ui:window:restore',
    Minimize: 'ui:window:minimize',
    GetAll: 'ui:window:get-all',
  },
  WindowRender: {
    Create: 'ui:render:window:create',
    Destroy: 'ui:render:window:destroy',
    Focus: 'ui:render:window:focus',
    Update: 'ui:render:window:update',
    Restore: 'ui:render:window:restore',
    Minimize: 'ui:render:window:minimize',
  },
  Dialog: {
    Show: 'ui:show-dialog',
    PermissionWarning: 'ui:permission-warning',
  },
  Audit: {
    GetLogs: 'audit:get-logs',
    GetStats: 'audit:get-stats',
    ClearLogs: 'audit:clear-logs',
  },
  EventTracer: {
    GetEvents: 'event-tracer:get-events',
    Clear: 'event-tracer:clear',
  },
  Notification: {
    New: 'notification:new',
  },
} as const;

// ============================================================================
// TYPE INTERFACES
// ============================================================================

export interface KernelChannels {
  'kernel:get-current-user': void;
  'kernel:current-user-info': {
    username: string;
    isAdmin: boolean;
  };
  'kernel:app:set-taskbar-pinned': {
    appId: string;
    pinned: boolean;
  };
  'kernel:app:launch': {
    appId: string;
    args?: unknown;
  };
}

// ============================================================================
// TASKBAR CHANNELS
// ============================================================================

export interface TaskbarChannels {
  'kernel:taskbar:get-pinned-apps': void;
  'kernel:taskbar:pinned-apps-response': string[];
  'kernel:taskbar:app-pinned': { appId: string };
  'kernel:taskbar:app-unpinned': { appId: string };
  'taskbar:window-destroyed': { windowId: string; appId: string };
  'taskbar:window-restored': { windowId: string; appId: string };
  'taskbar:window-minimized': { windowId: string; appId: string };
}

// ============================================================================
// DESKTOP CHANNELS
// ============================================================================

export interface DesktopChannels {
  'desktop:get-apps': void;
  'desktop:apps-response': {
    apps: Array<{ appId: string; position: { x: number; y: number } }>;
  };
  'desktop:save-apps': {
    apps: Array<{ appId: string; position: { x: number; y: number } }>;
  };
  'desktop:get-apps-list': void;
  'desktop:apps-list': { apps: string[] };
  'desktop:ready': void;
}

// ============================================================================
// PROCESS CHANNELS
// ============================================================================

export interface ProcessChannels {
  'kernel:process:kill': { pid: number };
  'kernel:process:kill-response': { error: string | null };
  'kernel:process:list': void;
  'kernel:process:list-response': Array<{
    pid: number;
    appId: string;
    appName: string;
    startTime: number;
  }>;
  'process:killed': { pid: number };
}

// ============================================================================
// WORKAREA CHANNELS
// ============================================================================

export interface WorkAreaChannels {
  'workarea:register': {
    id: string;
    area: { x: number; y: number; width: number; height: number };
  };
  'workarea:unregister': { id: string };
}

// ============================================================================
// VFS CHANNELS
// ============================================================================

export interface VFSChannels {
  'vfs:stat': {
    path: string;
    responseChannel: string;
  };
  'vfs:readdir': {
    path: string;
    responseChannel: string;
  };
  'vfs:readfile': {
    path: string;
    responseChannel: string;
  };
  'vfs:writefile': {
    path: string;
    content: string | ArrayBuffer;
    responseChannel: string;
  };
  'vfs:mkdir': {
    path: string;
    responseChannel: string;
  };
  'vfs:remove': {
    path: string;
    responseChannel: string;
  };
  'vfs:rename': {
    oldPath: string;
    newPath: string;
    responseChannel: string;
  };
  'vfs:copy': {
    sourcePath: string;
    destPath: string;
    responseChannel: string;
  };
}

// ============================================================================
// APP CHANNELS
// ============================================================================

export interface AppChannels {
  'app:launch': {
    appId: string;
    payload?: unknown;
  };
  'app:start': {
    id?: string;
    appId?: string;
    payload?: unknown;
  };
  'app:register': {
    id: string;
    name: string;
    version?: string;
    icon?: string;
    system?: boolean;
  };
  'open-file': {
    path: string;
  };
  'app:get-installed-apps': void;
  'app:installed-apps-response': Array<{
    id: string;
    name: string;
    version: string;
    icon?: string;
    system?: boolean;
  }>;
}

// ============================================================================
// INSTALLER CHANNELS
// ============================================================================

export interface InstallerChannels {
  'installer:list-pending': {
    responseChannel: string;
  };
  'installer:pending': {
    installId: string;
    appId: string;
    source: string;
  };
  'installer:approve': {
    installId: string;
    responseChannel?: string;
  };
  'installer:approved': {
    installId: string;
    appId: string;
  };
  'installer:reject': {
    installId: string;
    reason?: string;
    responseChannel?: string;
  };
  'installer:rejected': {
    installId: string;
    appId: string;
    reason: string;
  };
  'installer:done': {
    installId: string;
    appId: string;
  };
  'installer:approve:done': { installId: string };
  'installer:approve:failed': { installId: string; reason: string };
  'installer:reject:done': { installId: string };
  'installer:reject:failed': { installId: string; reason: string };
  'installer:install-from-vfs': {
    path: string;
    source?: 'vfs' | 'download' | 'system';
    responseChannel?: string;
  };
}

// ============================================================================
// WINDOW MANAGER CHANNELS
// ============================================================================

export interface WindowChannels {
  'ui:window:create': {
    id: string;
    title: string;
    content: HTMLElement;
    pid: number;
    appId: string;
    width?: number;
    height?: number;
    x?: number;
    y?: number;
  };
  'ui:window:destroy': { id: string };
  'ui:window:focus': { id: string };
  'ui:window:update': {
    id: string;
    content: HTMLElement;
  };
  'ui:window:restore': { id: string };
  'ui:window:minimize': { id: string };
  'ui:window:get-all': { responseChannel: string };
  'ui:render:window:create': {
    id: string;
    title: string;
    content: HTMLElement;
    pid: number;
    appId: string;
    width?: number;
    height?: number;
    x?: number;
    y?: number;
  };
  'ui:render:window:destroy': { id: string };
  'ui:render:window:focus': { id: string };
  'ui:render:window:update': { id: string; content: HTMLElement };
  'ui:render:window:restore': { id: string };
  'ui:render:window:minimize': { id: string };
}

// ============================================================================
// DIALOG CHANNELS
// ============================================================================

export interface DialogChannels {
  'ui:show-dialog': {
    type: 'alert' | 'confirm' | 'prompt';
    message: string;
    title?: string;
    defaultValue?: string;
  };
  'ui:permission-warning': {
    app: unknown;
    responseChannel: string;
  };
}

// ============================================================================
// AUDIT CHANNELS
// ============================================================================

export interface AuditChannels {
  'audit:get-logs': {
    filter?: {
      allowed?: boolean;
      appId?: string;
    };
    responseChannel: string;
  };
  'audit:get-stats': {
    responseChannel: string;
  };
  'audit:clear-logs': void;
}

// ============================================================================
// EVENT TRACER CHANNELS
// ============================================================================

export interface EventTracerChannels {
  'event-tracer:get-events': {
    filter?: {
      channel?: string;
      limit?: number;
    };
    responseChannel: string;
  };
  'event-tracer:clear': void;
}

// ============================================================================
// NOTIFICATION CHANNELS
// ============================================================================

export interface NotificationChannels {
  'notification:new': {
    id: string;
    title: string;
    message: string;
    type: 'info' | 'warning' | 'error' | 'success';
    timestamp: number;
  };
}

// ============================================================================
// COMBINED TYPE MAP
// ============================================================================

export interface IPCChannelMap
  extends
    KernelChannels,
    TaskbarChannels,
    DesktopChannels,
    ProcessChannels,
    WorkAreaChannels,
    VFSChannels,
    AppChannels,
    InstallerChannels,
    WindowChannels,
    DialogChannels,
    AuditChannels,
    EventTracerChannels,
    NotificationChannels {}

export type IPCChannel = keyof IPCChannelMap;

/**
 * Get payload type for a specific channel
 */
export type IPCPayload<T extends IPCChannel> = IPCChannelMap[T];

/**
 * Helper type for response channels (dynamic string)
 */
export type ResponseChannel<T = unknown> = string & { __payloadType?: T };
