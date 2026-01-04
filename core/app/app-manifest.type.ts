export interface AppManifest {
  id: string;
  name: string;
  entry: string;
  version?: string;
  description?: string;
  system?: boolean;
  icon?: string;
  styles?: string[]; // CSS files to load with the app
  pinnedToTaskbar?: boolean;
  window?: {
    resizable?: boolean;
    maximizable?: boolean;
    minimizable?: boolean;
    width?: number;
    height?: number;
  };
  permissions?: AppPermissions;
}

export interface AppPermissions {
  vfs?: VFSPermissions;
  system?: SystemPermissions;
}

export interface VFSPermissions {
  read?: string[]; // Glob patterns like ['/home/**', '/tmp/**']
  write?: string[]; // Glob patterns like ['/home/user/documents/**']
  delete?: string[]; // Glob patterns like ['/tmp/**']
}

export interface SystemPermissions {
  executeCommands?: boolean; // For Terminal
  manageWindows?: boolean; // For Desktop/WindowManager
  manageApps?: boolean; // For AppManager
  allowProtectedPaths?: boolean; // Allow writing to /system/**
}
