# Permission System

## Overview

The Web OS implements a capability-based permission system to control application access to system resources. Applications must declare their required permissions in their manifest file, and the system enforces these permissions at runtime.

## Permission Types

### VFS Permissions

Control access to the Virtual File System:

```typescript
{
  "permissions": {
    "vfs": {
      "read": ["/home/**", "/tmp/**"],    // Glob patterns for read access
      "write": ["/home/**", "/tmp/**"],   // Glob patterns for write access
      "delete": ["/tmp/**"]               // Glob patterns for delete access
    }
  }
}
```

**Operations covered:**

- `read`: `readFile()`, `readdir()`, `stat()` (except stat is always allowed for navigation)
- `write`: `writeFile()`, `mkdir()`, `rename()`
- `delete`: `rm()`, `rename()` (on source path)

### System Permissions

Control access to privileged system operations:

```typescript
{
  "permissions": {
    "system": {
      "executeCommands": true,         // Execute shell commands
      "manageWindows": true,           // Window management operations
      "manageApps": true,              // Application lifecycle management
      "allowProtectedPaths": true      // Write to protected system paths
    }
  }
}
```

## Glob Pattern Syntax

Permissions use glob patterns to match file paths:

- `/**` - Matches everything (including root `/`)
- `/home/**` - Matches `/home` and all files/directories inside
- `/home/user/*` - Matches direct children of `/home/user` (not nested)
- `/tmp/*.txt` - Matches `.txt` files in `/tmp` directory only

**Examples:**

```typescript
// Full system access (File Manager)
{
  "vfs": {
    "read": ["/**"],
    "write": ["/**"],
    "delete": ["/home/**", "/tmp/**"]  // Cannot delete /system
  }
}

// User data only (Text Editor)
{
  "vfs": {
    "read": ["/home/**", "/tmp/**"],
    "write": ["/home/**", "/tmp/**"],
    "delete": ["/home/**", "/tmp/**"]
  }
}

// No VFS access (Calculator, Clock)
{
  // No permissions object needed
}
```

## Protected Paths

Certain system paths are protected and require special permission:

- `/system/kernel/**` - Kernel files
- `/system/config/users.json` - User database
- `/system/config/boot.json` - Boot configuration

To write to protected paths, an application must have:

```typescript
{
  "system": {
    "allowProtectedPaths": true
  }
}
```

Even with this permission, protected paths **cannot be deleted**.

## Permission Enforcement

### VFS API

All VFS operations in the application sandbox are wrapped with permission checks:

```typescript
// Example: Reading a file
await api.vfs.readFile('/system/config/users.json');
// ❌ Throws: "Permission denied: Text Editor cannot read /system/config/users.json"

await api.vfs.readFile('/home/root/document.txt');
// ✅ Succeeds if app has read permission for /home/**
```

### Navigation

The `stat()` operation is always allowed without permission checks to enable directory navigation (`cd` command). This does not grant access to read file contents or list directory contents - only to check if a path exists and get basic metadata.

### Shell Commands

**Important:** Applications with `executeCommands: true` have full VFS access through shell commands. This is by design - the Terminal application is a privileged system utility.

Shell commands (`mkdir`, `rm`, `cat`, etc.) operate directly on the VFS without permission checks. Only grant `executeCommands` permission to trusted applications.

## Default Permissions by Application Type

### System Applications

- **File Manager**: Full read/write, limited delete
- **Terminal**: Full access + shell commands
- **Settings**: Config directories + protected paths
- **Desktop/Taskbar**: No VFS access (IPC only)

### User Applications

- **Text Editor**: User directories only (`/home/**`, `/tmp/**`)
- **Calculator/Clock**: No VFS access
- **Custom Apps**: Must explicitly declare permissions

## Error Handling

When an application attempts an unauthorized operation:

```typescript
try {
  await api.vfs.writeFile('/system/important.conf', 'data');
} catch (error) {
  // Error message format:
  // "Permission denied: {AppName} cannot {operation} {path}"
  console.error(error.message);
}
```

Error messages are user-friendly and include:

- The application name
- The attempted operation (read/write/delete)
- The path that was denied

## Best Practices

### For Application Developers

1. **Request minimum permissions** - Only request what your app needs
2. **Be specific with patterns** - Use `/home/user/appdata/**` instead of `/**`
3. **Handle permission errors** - Catch and display user-friendly messages
4. **Document permissions** - Explain why your app needs each permission

### For System Administrators

1. **Review manifests** - Check permissions before installing applications
2. **Audit logs** - Monitor permission denied errors (future feature)
3. **Principle of least privilege** - Don't grant `/**` unless necessary

## Security Model

The Web OS permission system follows these principles:

1. **Deny by default** - Applications have no permissions unless explicitly granted
2. **Explicit grants** - All permissions must be declared in manifest
3. **Non-bypassable** - Applications cannot escalate privileges at runtime
4. **Transparent** - Users can inspect application permissions
5. **Defense in depth** - Multiple layers of security (sandbox + permissions + protected paths)

## Future Enhancements

Planned features for future releases:

- **Dynamic permissions** - Request permissions at runtime with user approval
- **IPC permissions** - Control which IPC channels apps can access
- **Network permissions** - Control external network access
- **Storage quotas** - Limit disk space per application
- **Audit logging** - Track all permission checks and violations
- **Permission UI** - Visual interface to view and manage app permissions

## Example Manifests

### Minimal App (No Permissions)

```json
{
  "id": "calculator",
  "name": "Calculator",
  "entry": "main.ts"
}
```

### Document Editor

```json
{
  "id": "text-editor",
  "name": "Text Editor",
  "entry": "main.ts",
  "permissions": {
    "vfs": {
      "read": ["/home/**", "/tmp/**"],
      "write": ["/home/**", "/tmp/**"],
      "delete": ["/home/**", "/tmp/**"]
    }
  }
}
```

### System Utility

```json
{
  "id": "file-manager",
  "name": "File Manager",
  "entry": "main.ts",
  "permissions": {
    "vfs": {
      "read": ["/**"],
      "write": ["/**"],
      "delete": ["/home/**", "/tmp/**"]
    }
  }
}
```

### Terminal (Privileged)

```json
{
  "id": "terminal",
  "name": "Terminal",
  "entry": "main.ts",
  "permissions": {
    "vfs": {
      "read": ["/**"],
      "write": ["/**"],
      "delete": ["/home/**", "/tmp/**"]
    },
    "system": {
      "executeCommands": true
    }
  }
}
```

## Technical Implementation

For developers working on the OS core:

- **PermissionChecker**: `core/security/permission-checker.ts`
- **Sandbox Integration**: `core/app/app-sandbox.ts`
- **Manifest Types**: `core/app/app-manifest.type.ts`

See the source code for implementation details.
