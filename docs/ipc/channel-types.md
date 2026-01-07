# IPC Channel Type System

## Overview

The IPC type system provides compile-time type safety for EventBus communication. All channel names and their payloads are defined in `core/ipc/types/ipc-channels.type.ts`.

## Benefits

- **Type Safety**: Catch channel name typos at compile time
- **Autocomplete**: IDE suggestions for channel names and payload structure
- **Documentation**: Payload types serve as inline documentation
- **Refactoring**: Safely rename channels across the entire codebase
- **Validation**: Ensure correct payload structure

## Usage

### Recommended Usage (Constants + Types)

```typescript
import { EventBus } from '@core/ipc/event-bus';
import { IPC } from '@core/ipc/types/ipc-channels.type';

// ✅ Best practice: Use constants
events.on(IPC.Kernel.GetCurrentUser, (payload, ctx) => {
  // payload is correctly typed (void)
});

events.emit(
  IPC.Kernel.CurrentUserInfo,
  {
    username: 'admin',
    isAdmin: true,
  },
  'kernel',
);

// ✅ VFS operations (responseChannel is dynamic string)
const responseChannel = `vfs:response:${crypto.randomUUID()}`;
events.emit(
  IPC.VFS.ReadFile,
  {
    path: '/config.json',
    responseChannel,
  },
  'app:my-app',
);

// ✅ Process management
events.emit(IPC.Kernel.ProcessKill, { pid: 123 }, 'kernel');
```

### Legacy Usage (Magic Strings)

```typescript
// ⚠️ Works but not recommended - magic strings
events.on('kernel:get-current-user', (payload, ctx) => {
  // payload is `any`
});

events.emit('kernel:current-user-info', { username: 'user', isAdmin: false }, 'kernel');
```

## Channel Categories

All channels are available as constants in the `IPC` object:

### Kernel Channels (`IPC.Kernel.*`)

Core system operations:

- `IPC.Kernel.GetCurrentUser` - Request current user info
- `IPC.Kernel.CurrentUserInfo` - Response with user data
- `IPC.Kernel.AppSetTaskbarPinned` - Pin/unpin app to taskbar
- `IPC.Kernel.AppLaunch` - Launch application
- `IPC.Kernel.ProcessKill` - Kill process by PID
- `IPC.Kernel.ProcessList` - List all processes

### Taskbar Channels (`IPC.Taskbar.*`)

Taskbar state management:

- `IPC.Kernel.TaskbarGetPinnedApps` - Get pinned apps
- `IPC.Kernel.TaskbarPinnedAppsResponse` - Pinned apps list
- `IPC.Kernel.TaskbarAppPinned` - App pinned notification
- `IPC.Taskbar.WindowDestroyed/Restored/Minimized` - Window state changes

### Desktop Channels (`IPC.Desktop.*`)

Desktop icon management:

- `IPC.Desktop.GetApps` - Request desktop apps
- `IPC.Desktop.AppsResponse` - Desktop apps data
- `IPC.Desktop.SaveApps` - Save desktop layout
- `IPC.Desktop.Ready` - Desktop initialized

### Process Channels (`IPC.Process.*`)

Process lifecycle:

- `IPC.Kernel.ProcessKill` - Kill process by PID
- `IPC.Kernel.ProcessList` - List all processes
- `IPC.Process.Killed` - Process terminated notification

### VFS Channels (`IPC.VFS.*`)

Virtual filesystem operations:

- `IPC.VFS.Stat` - Get file/directory stats
- `IPC.VFS.ReadDir` - Read directory contents
- `IPC.VFS.ReadFile` - Read file contents
- `IPC.VFS.WriteFile` - Write file
- `IPC.VFS.MkDir`, `IPC.VFS.Remove`, `IPC.VFS.Rename`, `IPC.VFS.Copy`

All VFS channels use `responseChannel` pattern for async responses.

### App Channels (`IPC.App.*`)

Application management:

- `IPC.App.Launch` - Launch app
- `IPC.App.GetInstalledApps` - Query installed apps
- `IPC.App.InstalledAppsResponse` - Installed apps list

### Window Channels (`IPC.Window.*`)

Window manager operations:

- `IPC.Window.Create` - Create new window
- `IPC.Window.Destroy` - Close window
- `IPC.Window.Focus` - Focus window
- `IPC.Window.Minimize/Restore` - Window state
- `IPC.WindowRender.*` - Rendering instructions

### Audit Channels (`IPC.Audit.*`)

Security audit logging:

- `IPC.Audit.GetLogs` - Query audit logs (system apps only)
- `IPC.Audit.GetStats` - Audit statistics
- `IPC.Audit.ClearLogs` - Clear all logs (system apps only)

### Event Tracer Channels (`IPC.EventTracer.*`)

EventBus observability:

- `IPC.EventTracer.GetEvents` - Query traced events (system apps only)
- `IPC.EventTracer.Clear` - Clear traces (system apps only)

## Adding New Channels

1. **Define the channel interface:**

```typescript
// In core/ipc/types/ipc-channels.type.ts

export interface MyFeatureChannels {
  'myfeature:do-something': {
    param1: string;
    param2: number;
  };
  'myfeature:response': {
    result: boolean;
  };
}

// Add constants
export const IPC = {
  // ... existing channels
  MyFeature: {
    DoSomething: 'myfeature:do-something',
    Response: 'myfeature:response',
  },
} as const;
```

2. **Add to IPCChannelMap:**

```typescript
export interface IPCChannelMap
  extends
    KernelChannels,
    TaskbarChannels,
    // ... other channels
    MyFeatureChannels {} // Add here
```

3. **Use in code:**

```typescript
import { IPC } from '@core/ipc/types/ipc-channels.type';

// Type-safe immediately available
events.on(IPC.MyFeature.DoSomething, ({ param1, param2 }, ctx) => {
  // param1 and param2 are correctly typed
  const result = doWork(param1, param2);

  events.emit(IPC.MyFeature.Response, { result }, 'kernel');
});
```

## Response Channel Pattern

Many IPC operations use dynamic response channels:

```typescript
// Request with unique response channel
const responseChannel = `myop:response:${crypto.randomUUID()}`;

events.on(responseChannel, data => {
  console.log('Got response:', data);
});

events.emit(
  IPC.VFS.ReadFile,
  {
    path: '/config.json',
    responseChannel,
  },
  'app:my-app',
);
```

## Type Definitions

```typescript
import { IPCChannel, IPCPayload, IPC } from '@core/ipc/types/ipc-channels.type';

// Get channel names
type Channel = IPCChannel; // Union of all channel names

// Get payload type for specific channel
type UserInfoPayload = IPCPayload<typeof IPC.Kernel.CurrentUserInfo>;
// Result: { username: string; isAdmin: boolean; }

// Or use string literals if needed
type UserInfoPayload2 = IPCPayload<'kernel:current-user-info'>;

// Void payloads
type NoPayload = IPCPayload<typeof IPC.Kernel.GetCurrentUser>;
// Result: void
```

## Migration Guide

### Before (Magic Strings)

```typescript
events.on('kernel:taskbar:get-pinned-apps', () => {
  const apps = taskbar.getPinnedApps();
  events.emit('kernel:taskbar:pinned-apps-response', apps, 'kernel');
});
```

### After (Constants + Types)

```typescript
import { IPC } from '@core/ipc/types/ipc-channels.type';

events.on(IPC.Kernel.TaskbarGetPinnedApps, (payload, ctx) => {
  const apps = taskbar.getPinnedApps();
  events.emit(IPC.Kernel.TaskbarPinnedAppsResponse, apps, 'kernel');
});
```

**Benefits of migration:**

- ✅ No typos - `IPC.Kernel.Proces` → compile error
- ✅ Easy refactoring - change constant definition once
- ✅ Discoverability - IDE shows all available channels
- ✅ Type safety - payload automatically validated

## Best Practices

1. **Always use constants** - `IPC.Kernel.ProcessKill` instead of `'kernel:process:kill'`
2. **Import IPC object** - `import { IPC } from '@core/ipc/types/ipc-channels.type'`
3. **Document payload structure** - Add JSDoc comments to interfaces
4. **Use specific types** - Avoid `any` in payloads
5. **Group related channels** - Keep feature channels together in IPC object
6. **Consistent naming**:
   - Constants: PascalCase (`IPC.Kernel.ProcessKill`)
   - String values: kebab-case (`'kernel:process:kill'`)
   - Request: `feature:action`
   - Response: `feature:action-response`
   - Event: `feature:event-name`

## Example: Adding a Feature

```typescript
// 1. Define types AND constants (ipc-channels.type.ts)
export interface NotificationChannels {
  'notification:show': {
    title: string;
    message: string;
    type: 'info' | 'warning' | 'error';
  };
  'notification:close': {
    notificationId: string;
  };
}

// 2. Add to IPCChannelMap
export interface IPCChannelMap extends
  KernelChannels,
  TaskbarChannels,
  // ... other channels
  NotificationChannels {} // Add here

// 3. Add constants to IPC object
export const IPC = {
  // ... existing
  Notification: {
    Show: 'notification:show',
    Close: 'notification:close',
  },
} as const;

// 4. Register handlers (ipc-router.ts)
import { IPC } from '@core/ipc/types/ipc-channels.type';
import { EventBus } from '@core/ipc/event-bus';

private async registerNotificationHandlers(): Promise<void> {
  const notificationService = await this.kernel.getService('notifications');

  this.events.on(IPC.Notification.Show, ({ title, message, type }, ctx) => {
    notificationService.show(title, message, type);
  });

  this.events.on(IPC.Notification.Close, ({ notificationId }, ctx) => {
    notificationService.close(notificationId);
  });
}

// 5. Use in apps (via sandbox API)
// Apps can access constants: api.ipc.channels.Notification.Show
// Or use strings directly (backwards compatible):

api.ipc.send('notification:show', {
  title: 'Hello',
  message: 'World',
  type: 'info',
});
```

## Type Safety Benefits

The type system catches errors at compile time:

```typescript
import { IPC } from '@core/ipc/types/ipc-channels.type';

// ✅ Correct
events.emit(IPC.Kernel.ProcessKill, { pid: 123 }, 'kernel');

// ❌ TypeScript Error: Property 'pid' is missing
events.emit(IPC.Kernel.ProcessKill, {}, 'kernel');

// ❌ TypeScript Error: IPC.Kernel.Proces does not exist
events.emit(IPC.Kernel.Proces, { pid: 123 }, 'kernel');

// ❌ TypeScript Error: Type 'string' is not assignable to type 'number'
events.emit(IPC.Kernel.ProcessKill, { pid: '123' }, 'kernel');
```

**Advantages over magic strings:**

- Typos caught at compile time, not runtime
- Refactoring is safe - rename in one place
- IDE autocomplete shows all available channels
- Can't accidentally create invalid channel names
