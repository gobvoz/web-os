# Application Manifest Documentation

## Overview

Every application in the system must have a `manifest.json` file that describes the application's metadata, requirements, and configuration.

## Manifest Structure

### Required Fields

#### `id` (string, required)

Unique identifier for the application. Must be unique within its scope (VFS or hardcoded).

**Format:**

Application IDs must follow these strict rules:

- **Characters**: Lowercase letters (a-z), numbers (0-9), hyphens (-) **only**
- **Length**: Minimum 2 characters
- **Start/End**: Cannot start or end with a hyphen
- **Consecutive**: Cannot contain consecutive hyphens (e.g., `--`)
- **Case**: Must be lowercase

**Valid Examples:**
```
calculator          ✓
text-editor         ✓
app-manager         ✓
my-app-v2           ✓
file-manager        ✓
```

**Invalid Examples:**
```
My-App              ✗ Contains uppercase
my app              ✗ Contains space
my_app              ✗ Contains underscore
my.app              ✗ Contains dot
-my-app             ✗ Starts with hyphen
my-app-             ✗ Ends with hyphen
my--app             ✗ Consecutive hyphens
a                   ✗ Too short
```

**Note:** These strict rules apply **only** to the application `id` field. File and folder names (like `AppManager` or `app-manifest.type.ts`) can use any valid filesystem characters including underscores, dots, and mixed case.

**ID Shadowing (Current Implementation):**

Applications in VFS can have the same ID as hardcoded applications. This creates a "shadow" effect:

1. **VFS takes priority** - When launching an app, system checks VFS first
2. **Hardcoded is fallback** - If not found in VFS, uses hardcoded version
3. **No restrictions** - Any ID can be used, including system app IDs
4. **Automatic restore** - Delete from VFS → hardcoded version becomes active again

**Example scenarios:**

```
Scenario 1: Custom Calculator
- Hardcoded: /apps/user/calculator (v1.0)
- User installs custom calculator to VFS
- Launch "calculator" → Runs VFS version
- Delete from VFS → Runs hardcoded version automatically

Scenario 2: Custom Desktop (Advanced)
- Hardcoded: /apps/system/Desktop (system: true)
- User installs custom Desktop to VFS
- Launch "Desktop" → Runs VFS version
- System boots → Runs VFS version if exists
- Delete from VFS → Original Desktop becomes active
```

**No Reserved IDs** - All IDs can be shadowed, even critical system apps.

---

**🚀 Future Enhancement (v2.0): Namespaced IDs with Aliases**

> **Status:** Planned, not yet implemented. This section documents the future direction.

**Proposed Format:**

```json
{
  "id": "@author/app-name",
  "alias": "short-name"
}
```

**Benefits:**

- Globally unique IDs in app marketplace
- Multiple apps can have same alias (e.g., multiple calculators)
- Default system per alias for easy launching

**Examples:**

```json
// Built-in system app
{
  "id": "calculator",
  "system": false
}

// User-installed apps
{
  "id": "@john/calculator",
  "alias": "calculator",
  "name": "John's Calculator"
}

{
  "id": "@mary/super-calc",
  "alias": "calculator",
  "name": "Super Calculator"
}
```

**Launch behavior:**

```bash
# Launch by short alias (uses default)
app-launch calculator  → @john/calculator

# Launch specific version
app-launch @mary/super-calc

# Set new default
app set-default calculator @mary/super-calc
```

**App Registry structure:**

```typescript
interface AppRegistry {
  apps: Map<string, AppDefinition>; // @author/name → app
  aliases: Map<string, string>; // calculator → @john/calculator (default)
  allByAlias: Map<string, string[]>; // calculator → [@john/calculator, @mary/super-calc]
}
```

See [GitHub Issue #XXX] for implementation tracking.

---

**Current Example:**

```json
"id": "text-editor"
```

#### `name` (string, required)

Human-readable name of the application, displayed in UI.

**Example:**

```json
"name": "Text Editor"
```

#### `entry` (string, required)

Entry point file for the application. Usually `main.ts`.

**Example:**

```json
"entry": "main.ts"
```

---

### Optional Fields

#### `version` (string, optional)

Semantic version of the application.

**Example:**

```json
"version": "1.0.0"
```

#### `description` (string, optional)

Brief description of the application's purpose. Displayed in App Manager and tooltips.

**Example:**

```json
"description": "Edit text files with syntax highlighting"
```

#### `author` (string, optional)

Author or creator of the application.

**Example:**

```json
"author": "System"
```

#### `icon` (string, optional)

Relative path to the application icon (from the app's directory).

**Security:** Icons are automatically resolved to be within the app's directory. Path traversal attempts (`../`) are sanitized.

**Default:** `/icons/default.svg` if not specified.

**Example:**

```json
"icon": "text-editor.svg"
```

**Resolution:**

- If `type: 'system'` or `system: true`: `/apps/system/{id}/{icon}`
- If `type: 'user'` or `system: false`: `/apps/user/{id}/{icon}`

---

### System Configuration

#### `system` (boolean, optional)

Indicates if the application is a critical system component.

**Default:** `false`

**Behavior:**

- `true`: Critical system component
  - Auto-launched on system boot
  - Cannot be pinned to Taskbar
  - **Cannot be replaced** by custom applications
  - Usually doesn't have windows (Desktop, Taskbar)
  - Protected from ID conflicts
- `false`: Regular application
  - Manually launched by user
  - Can be pinned to Taskbar
  - Can be added to Desktop

**Example:**

```json
"system": true
```

**System Apps:**

- `Desktop` - `system: true` (auto-launched, critical)
- `Taskbar` - `system: true` (auto-launched, critical)
- `AppManager` - `system: false` (system utility, not critical)

**Note on Shadowing:**

Even apps with `system: true` can be shadowed by VFS versions. The `system` flag only affects:

- Auto-launch behavior
- Taskbar pinning restrictions
- UI categorization

It does NOT prevent installation of VFS apps with the same ID.

#### `type` (string, optional)

Physical location of the application in the file system.

**Values:**

- `'system'` - Located in `/apps/system/`
- `'user'` - Located in `/apps/user/`

**Default:** `'user'` if not specified

**Note:** This is an internal field primarily used in `defaultApps` array in `app-registry.ts`. Manifest files typically don't need this field as it's determined by physical location.

**Example:**

```json
"type": "system"
```

---

### Window Configuration

#### `window` (object, optional)

Configuration for the application's window appearance and behavior.

**Properties:**

##### `title` (string, optional)

Default window title. If not specified, uses `name` from manifest.

```json
"title": "My Application"
```

##### `width` (number, optional)

Default window width in pixels.

**Default:** 800

```json
"width": 600
```

##### `height` (number, optional)

Default window height in pixels.

**Default:** 600

```json
"height": 500
```

##### `resizable` (boolean, optional)

Whether the window can be resized by the user.

**Default:** `true`

```json
"resizable": false
```

##### `maximizable` (boolean, optional)

Whether the window can be maximized.

**Default:** `true`

```json
"maximizable": false
```

##### `minimizable` (boolean, optional)

Whether the window can be minimized to Taskbar.

**Default:** `true`

```json
"minimizable": true
```

**Full Example:**

```json
"window": {
  "title": "Calculator",
  "width": 400,
  "height": 500,
  "resizable": false,
  "maximizable": false,
  "minimizable": true
}
```

---

### Application Features

#### `extensions` (array of strings, optional)

File extensions that this application can open/handle.

**Used by:** File Manager to determine which app to use for opening files.

**Example:**

```json
"extensions": [".txt", ".md", ".json"]
```

#### `permissions` (array of strings, optional)

Permissions required by the application.

**Note:** Currently informational. Full permission system not yet implemented.

**Example:**

```json
"permissions": [
  "vfs:read",
  "vfs:write",
  "process:list",
  "process:kill",
  "app:launch"
]
```

---

## Complete Examples

### System Application (Critical)

`Desktop` - Critical system component, auto-launched, cannot be pinned.

```json
{
  "id": "Desktop",
  "name": "Desktop",
  "entry": "main.ts",
  "system": true,
  "icon": "desktop.svg"
}
```

### System Application (Non-Critical)

`AppManager` - System utility, can be pinned, manually launched.

```json
{
  "id": "AppManager",
  "name": "App Manager",
  "version": "1.0.0",
  "description": "Browse and launch applications",
  "icon": "app-manager.svg",
  "entry": "main.ts",
  "system": false,
  "window": {
    "width": 600,
    "height": 500,
    "resizable": true,
    "minimizable": true,
    "maximizable": true
  }
}
```

### User Application (Simple)

`Calculator` - Basic user application.

```json
{
  "id": "calculator",
  "name": "Calculator",
  "version": "1.0.0",
  "description": "Simple calculator",
  "icon": "calculator.svg",
  "entry": "main.ts",
  "system": false
}
```

### User Application (Full Featured)

`Text Editor` - Advanced user application with file associations.

```json
{
  "id": "text-editor",
  "name": "Text Editor",
  "version": "1.0.0",
  "description": "Edit text files with syntax highlighting",
  "author": "System",
  "icon": "text-editor.svg",
  "entry": "main.ts",
  "system": false,
  "extensions": [".txt", ".md", ".json"],
  "permissions": ["vfs:read", "vfs:write"],
  "window": {
    "width": 800,
    "height": 600,
    "resizable": true,
    "minimizable": true,
    "maximizable": true
  }
}
```

---

## Field Reference Table

| Field                | Type     | Required | Default              | Description                                |
| -------------------- | -------- | -------- | -------------------- | ------------------------------------------ |
| `id`                 | string   | ✅ Yes   | -                    | Unique application identifier              |
| `name`               | string   | ✅ Yes   | -                    | Display name                               |
| `entry`              | string   | ✅ Yes   | -                    | Entry point file (usually `main.ts`)       |
| `version`            | string   | ❌ No    | -                    | Semantic version                           |
| `description`        | string   | ❌ No    | -                    | Brief description                          |
| `author`             | string   | ❌ No    | -                    | Application author                         |
| `icon`               | string   | ❌ No    | `/icons/default.svg` | Icon filename (relative to app dir)        |
| `system`             | boolean  | ❌ No    | `false`              | Is critical system component               |
| `type`               | string   | ❌ No    | `'user'`             | Physical location (`'system'` or `'user'`) |
| `window`             | object   | ❌ No    | -                    | Window configuration                       |
| `window.title`       | string   | ❌ No    | `name`               | Default window title                       |
| `window.width`       | number   | ❌ No    | 800                  | Default width (px)                         |
| `window.height`      | number   | ❌ No    | 600                  | Default height (px)                        |
| `window.resizable`   | boolean  | ❌ No    | `true`               | Can resize window                          |
| `window.maximizable` | boolean  | ❌ No    | `true`               | Can maximize window                        |
| `window.minimizable` | boolean  | ❌ No    | `true`               | Can minimize window                        |
| `extensions`         | string[] | ❌ No    | -                    | File extensions handled                    |
| `permissions`        | string[] | ❌ No    | -                    | Required permissions                       |

---

## Best Practices

### 1. Application ID Naming

- Use lowercase with hyphens for consistency: `my-app`, `calculator`, `text-editor`
- Keep it short and descriptive
- Avoid special characters (stick to alphanumeric and hyphens)
- Must be valid as a file/directory name
- No strict convention enforced - use what makes sense

**Examples:**
- ✅ `calculator`, `text-editor`, `my-cool-app`
- ✅ `Desktop`, `AppManager` (existing system apps)
- ⚠️ `My App!`, `app@123` (may cause issues with file systems)

### 2. Icon Files

- Place icon file in the app's directory
- Use relative filename in manifest: `"icon": "my-app.svg"`
- System resolves to full path automatically
- Always provide a fallback (system uses `/icons/default.svg`)

### 3. System Flag Usage

- Use `system: true` only for critical components (Desktop, Taskbar)
- Most apps should be `system: false` or omit the field
- System apps with `system: true` cannot be pinned to Taskbar

### 4. Window Configuration

- Provide sensible defaults for `width` and `height`
- Set `resizable: false` for fixed-layout apps (Calculator, Clock)
- Set `maximizable: false` for utility windows that shouldn't be fullscreen

### 5. Descriptions

- Keep descriptions concise (1-2 lines)
- Focus on primary functionality
- Used in App Manager tooltips and search

---

## Migration Notes

### From Old Format

If you have old manifests without all fields, add:

1. `system: false` for all user applications
2. `icon` field with icon filename
3. `version` and `description` for better UX

### Icon Path Resolution

Old manifests might have full paths like `/icons/app.svg`. These should be changed to relative filenames like `"icon": "app.svg"` and the actual file placed in the app's directory.

---

## Application Installation and Shadowing

### Application Lookup Strategy

The system uses a **two-tier lookup** when launching applications:

1. **VFS (Virtual File System)** - Check first
2. **Hardcoded (Physical files)** - Check if not found in VFS

This creates a "shadow" effect where VFS applications override hardcoded ones.

### Installation Process

When a user installs a custom application:

1. **Parse manifest** - Validate required fields (`id`, `name`, `entry`)
2. **Save to VFS** - Store application files in VFS
3. **Register in AppRegistry** - Make available for launch
4. **No conflict checks needed** - ID conflicts are allowed by design

### Shadowing Examples

#### Example 1: Custom Calculator (Simple)

```
Timeline:
1. System boots → calculator (hardcoded v1.0) registered
2. User installs custom calculator to VFS
3. Launch "calculator" → VFS version runs
4. User uninstalls from VFS
5. Launch "calculator" → hardcoded v1.0 runs (automatic fallback)
```

#### Example 2: Custom Desktop (Advanced)

```
Timeline:
1. System boots → Desktop (hardcoded) auto-launched
2. User creates custom Desktop in VFS
3. System reboot → Custom Desktop auto-launched (VFS priority)
4. User deletes custom Desktop from VFS
5. System reboot → Original Desktop auto-launched (automatic fallback)
```

#### Example 3: New Application (No Shadow)

```
Timeline:
1. User installs "my-awesome-app" to VFS
2. No hardcoded version exists
3. Launch "my-awesome-app" → VFS version runs
4. Delete from VFS → app no longer available
```

### Application Sources

Applications can come from two sources:

#### 1. Hardcoded (Built-in)

- Located in `/apps/system/` or `/apps/user/`
- Defined in `defaultApps` array in `app-registry.ts`
- Cannot be deleted or modified
- Serve as fallback when VFS version doesn't exist

#### 2. VFS (User-installed)

- Stored in Virtual File System (IndexedDB)
- Can be installed, modified, deleted by user
- Take priority over hardcoded versions
- Persist across sessions

### Implementation Notes

**AppRegistry lookup logic:**

```typescript
async getApp(id: string): Promise<AppDefinition | undefined> {
  // 1. Check VFS first
  const vfsApp = await this.vfs.readApp(id);
  if (vfsApp) return vfsApp;

  // 2. Fall back to hardcoded
  const hardcodedApp = this.defaultApps.find(app => app.id === id);
  return hardcodedApp;
}
```

**Registration strategy:**

```typescript
async init() {
  // Register all hardcoded apps
  this.apps = [...defaultApps];

  // Load and register VFS apps (will override duplicates)
  const vfsApps = await this.vfs.listApps();
  vfsApps.forEach(vfsApp => {
    const index = this.apps.findIndex(app => app.id === vfsApp.id);
    if (index >= 0) {
      // Shadow: Replace hardcoded with VFS
      this.apps[index] = { ...vfsApp, source: 'vfs' };
    } else {
      // New: Add VFS app
      this.apps.push({ ...vfsApp, source: 'vfs' });
    }
  });
}
```

### User Experience

**App Manager indicators:**

- � **Built-in** - Hardcoded application (cannot delete)
- 💾 **VFS** - User-installed from VFS (can delete)
- � **Shadowed** - VFS version overriding built-in (shows both)

**Example App Manager UI:**

```
� Desktop           (Built-in, system)
� Taskbar           (Built-in, system)
💿 Calculator        (Built-in)
   └─ 💾 Calculator  (VFS - Shadowing built-in) [Delete]
💾 Text Editor       (VFS - Shadowing built-in) [Delete]
💾 My Cool App       (VFS only) [Delete]
```

### Deletion Behavior

**Delete VFS app:**

- If shadowing built-in → Built-in becomes active
- If no built-in → App completely removed

**Cannot delete built-in apps:**

- They are part of the codebase
- Can only be shadowed by VFS versions

### Security Considerations

1. **No ID restrictions** - Any app can shadow any other
2. **Validation** - All VFS apps must pass manifest validation
3. **Sandboxing** - VFS apps run in same sandbox as built-in apps
4. **Code isolation** - VFS app code cannot access system internals
5. **Auto-fallback** - System remains functional even if VFS corrupted
   📦 My Cool App (Custom)

```

```
