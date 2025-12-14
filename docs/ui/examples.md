# UI Framework Examples

## Overview

This document provides real-world examples of building application UIs with the framework.

## Simple Application

### Basic Window Content

```typescript
// apps/user/hello-world/main.ts
import { AppApi } from '@web-os/sdk';

export function main(api: AppApi) {
  const content = api.ui.Stack({
    direction: 'vertical',
    gap: 'md',
    align: 'center',
    children: [
      api.ui.Text({
        children: 'Hello, World!',
        size: 'xl',
        weight: 'bold',
      }),
      api.ui.Text({
        children: 'Welcome to Web OS',
        variant: 'muted',
      }),
      api.ui.Button({
        label: 'Click Me',
        onClick: () => alert('Button clicked!'),
      }),
    ],
  });

  api.ui.updateWindowContent(content);
}
```

**Result:**

- Vertically stacked layout
- Centered content
- 16px gap between elements
- Large bold heading
- Muted description text
- Clickable button

---

## Form Application

### Login Form

```typescript
export function main(api: AppApi) {
  let username = '';
  let password = '';

  const form = api.ui.Container({
    size: 'sm',
    centered: true,
    children: [
      api.ui.Stack({
        direction: 'vertical',
        gap: 'lg',
        children: [
          // Header
          api.ui.Stack({
            direction: 'vertical',
            gap: 'xs',
            align: 'center',
            children: [
              api.ui.Text({
                children: 'Sign In',
                size: 'xl',
                weight: 'bold',
              }),
              api.ui.Text({
                children: 'Enter your credentials to continue',
                size: 'sm',
                variant: 'muted',
              }),
            ],
          }),

          // Form fields
          api.ui.Stack({
            direction: 'vertical',
            gap: 'md',
            children: [
              api.ui.Input({
                type: 'text',
                placeholder: 'Username',
                fullWidth: true,
                onChange: val => (username = val),
              }),
              api.ui.Input({
                type: 'password',
                placeholder: 'Password',
                fullWidth: true,
                onChange: val => (password = val),
                onEnter: () => handleLogin(),
              }),
            ],
          }),

          // Actions
          api.ui.Stack({
            direction: 'vertical',
            gap: 'sm',
            children: [
              api.ui.Button({
                label: 'Sign In',
                variant: 'primary',
                fullWidth: true,
                onClick: handleLogin,
              }),
              api.ui.Button({
                label: 'Forgot Password?',
                variant: 'ghost',
                fullWidth: true,
                onClick: () => console.log('Forgot password'),
              }),
            ],
          }),
        ],
      }),
    ],
  });

  function handleLogin() {
    if (!username || !password) {
      alert('Please fill in all fields');
      return;
    }
    console.log('Logging in:', username);
    // Handle authentication
  }

  api.ui.updateWindowContent(form);
}
```

---

## Settings Application

### Settings Panel with Sections

```typescript
export function main(api: AppApi) {
  const settings = api.ui.Container({
    size: 'md',
    children: [
      api.ui.Stack({
        direction: 'vertical',
        gap: 'xl',
        children: [
          // Header
          api.ui.Text({
            children: 'Settings',
            size: 'xl',
            weight: 'bold',
          }),

          // Appearance Section
          createSection('Appearance', [
            createSetting(
              'Theme',
              'Choose your preferred color theme',
              api.ui.Stack({
                direction: 'horizontal',
                gap: 'sm',
                children: [
                  api.ui.Button({
                    label: 'Dark',
                    variant: 'secondary',
                    size: 'sm',
                    onClick: () => setTheme('dark'),
                  }),
                  api.ui.Button({
                    label: 'Light',
                    variant: 'secondary',
                    size: 'sm',
                    onClick: () => setTheme('light'),
                  }),
                ],
              }),
            ),
            createSetting(
              'Font Size',
              'Adjust the editor font size',
              api.ui.Stack({
                direction: 'horizontal',
                gap: 'sm',
                children: [
                  api.ui.Button({ label: '-', size: 'sm', onClick: decreaseFontSize }),
                  api.ui.Text({ children: '13px', size: 'sm' }),
                  api.ui.Button({ label: '+', size: 'sm', onClick: increaseFontSize }),
                ],
              }),
            ),
          ]),

          api.ui.Separator({ orientation: 'horizontal' }),

          // System Section
          createSection('System', [
            createSetting(
              'Notifications',
              'Enable desktop notifications',
              api.ui.Button({
                label: 'Enabled',
                variant: 'primary',
                size: 'sm',
                onClick: toggleNotifications,
              }),
            ),
            createSetting(
              'Auto-save',
              'Automatically save changes',
              api.ui.Button({
                label: 'On',
                variant: 'primary',
                size: 'sm',
                onClick: toggleAutoSave,
              }),
            ),
          ]),

          api.ui.Separator({ orientation: 'horizontal' }),

          // Footer
          api.ui.Stack({
            direction: 'horizontal',
            gap: 'sm',
            children: [
              api.ui.Button({
                label: 'Reset to Defaults',
                variant: 'danger',
                onClick: resetSettings,
              }),
              api.ui.Button({
                label: 'Save Changes',
                variant: 'primary',
                onClick: saveSettings,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  function createSection(title: string, settings: HTMLElement[]): HTMLElement {
    return api.ui.Stack({
      direction: 'vertical',
      gap: 'md',
      children: [api.ui.Text({ children: title, size: 'lg', weight: 'bold' }), ...settings],
    });
  }

  function createSetting(label: string, description: string, control: HTMLElement): HTMLElement {
    return api.ui.Card({
      padding: 'md',
      children: [
        api.ui.Stack({
          direction: 'horizontal',
          gap: 'md',
          align: 'center',
          children: [
            api.ui.Stack({
              direction: 'vertical',
              gap: 'xs',
              children: [
                api.ui.Text({ children: label, weight: 'medium' }),
                api.ui.Text({ children: description, size: 'sm', variant: 'muted' }),
              ],
            }),
            control,
          ],
        }),
      ],
    });
  }

  function setTheme(theme: string) {
    console.log('Set theme:', theme);
  }
  function decreaseFontSize() {
    console.log('Decrease font size');
  }
  function increaseFontSize() {
    console.log('Increase font size');
  }
  function toggleNotifications() {
    console.log('Toggle notifications');
  }
  function toggleAutoSave() {
    console.log('Toggle auto-save');
  }
  function resetSettings() {
    console.log('Reset settings');
  }
  function saveSettings() {
    console.log('Save settings');
  }

  api.ui.updateWindowContent(settings);
}
```

---

## File Manager Application

### Two-Pane Layout

```typescript
export function main(api: AppApi) {
  const files = [
    { name: 'Documents', type: 'folder', icon: '/icons/folder.svg' },
    { name: 'Pictures', type: 'folder', icon: '/icons/folder.svg' },
    { name: 'readme.txt', type: 'file', icon: '/icons/file.svg' },
  ];

  const fileManager = api.ui.Stack({
    direction: 'horizontal',
    gap: 'md',
    children: [
      // Sidebar
      createSidebar(),

      api.ui.Separator({ orientation: 'vertical' }),

      // Main content
      createMainPanel(files),
    ],
  });

  function createSidebar(): HTMLElement {
    return api.ui.Stack({
      direction: 'vertical',
      gap: 'sm',
      children: [
        api.ui.Text({ children: 'Favorites', size: 'sm', weight: 'bold' }),
        createNavItem('Home', '/icons/home.svg'),
        createNavItem('Desktop', '/icons/desktop.svg'),
        createNavItem('Documents', '/icons/folder.svg'),
        createNavItem('Downloads', '/icons/download.svg'),
      ],
    });
  }

  function createNavItem(label: string, icon: string): HTMLElement {
    return api.ui.Button({
      label,
      variant: 'ghost',
      size: 'sm',
      onClick: () => navigateTo(label),
    });
  }

  function createMainPanel(files: any[]): HTMLElement {
    return api.ui.Stack({
      direction: 'vertical',
      gap: 'md',
      children: [
        // Toolbar
        api.ui.Stack({
          direction: 'horizontal',
          gap: 'sm',
          align: 'center',
          children: [
            api.ui.Button({ label: 'Back', variant: 'ghost', size: 'sm' }),
            api.ui.Button({ label: 'Forward', variant: 'ghost', size: 'sm' }),
            api.ui.Input({
              placeholder: 'Search files...',
              fullWidth: true,
              onChange: val => console.log('Search:', val),
            }),
          ],
        }),

        api.ui.Separator({ orientation: 'horizontal' }),

        // File grid
        api.ui.Stack({
          direction: 'horizontal',
          gap: 'md',
          wrap: true,
          children: files.map(file => createFileCard(file)),
        }),
      ],
    });
  }

  function createFileCard(file: any): HTMLElement {
    return api.ui.Card({
      padding: 'md',
      children: [
        api.ui.Stack({
          direction: 'vertical',
          gap: 'sm',
          align: 'center',
          children: [
            api.ui.Icon({ src: file.icon, size: 'xl' }),
            api.ui.Text({ children: file.name, size: 'sm' }),
          ],
        }),
      ],
    });
  }

  function navigateTo(path: string) {
    console.log('Navigate to:', path);
  }

  api.ui.updateWindowContent(fileManager);
}
```

---

## Dashboard Application

### Stats Cards Grid

```typescript
export function main(api: AppApi) {
  const stats = [
    { label: 'Total Files', value: '1,234', icon: '/icons/file.svg' },
    { label: 'Disk Usage', value: '45.2 GB', icon: '/icons/disk.svg' },
    { label: 'Applications', value: '18', icon: '/icons/app.svg' },
    { label: 'Uptime', value: '4h 32m', icon: '/icons/clock.svg' },
  ];

  const dashboard = api.ui.Container({
    size: 'lg',
    children: [
      api.ui.Stack({
        direction: 'vertical',
        gap: 'xl',
        children: [
          // Header
          api.ui.Stack({
            direction: 'horizontal',
            gap: 'md',
            align: 'center',
            children: [
              api.ui.Text({
                children: 'Dashboard',
                size: 'xl',
                weight: 'bold',
              }),
              api.ui.Button({
                label: 'Refresh',
                variant: 'ghost',
                size: 'sm',
                onClick: refreshData,
              }),
            ],
          }),

          // Stats grid
          api.ui.Stack({
            direction: 'horizontal',
            gap: 'md',
            wrap: true,
            children: stats.map(stat => createStatCard(stat)),
          }),

          // Recent activity
          api.ui.Stack({
            direction: 'vertical',
            gap: 'md',
            children: [
              api.ui.Text({
                children: 'Recent Activity',
                size: 'lg',
                weight: 'bold',
              }),
              api.ui.Card({
                padding: 'md',
                children: [
                  api.ui.Stack({
                    direction: 'vertical',
                    gap: 'sm',
                    children: [
                      createActivityItem('Calculator launched', '2 minutes ago'),
                      createActivityItem('file.txt edited', '15 minutes ago'),
                      createActivityItem('System updated', '1 hour ago'),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  function createStatCard(stat: any): HTMLElement {
    return api.ui.Card({
      padding: 'lg',
      variant: 'elevated',
      children: [
        api.ui.Stack({
          direction: 'horizontal',
          gap: 'md',
          align: 'center',
          children: [
            api.ui.Icon({ src: stat.icon, size: 'lg' }),
            api.ui.Stack({
              direction: 'vertical',
              gap: 'xs',
              children: [
                api.ui.Text({
                  children: stat.value,
                  size: 'xl',
                  weight: 'bold',
                }),
                api.ui.Text({
                  children: stat.label,
                  size: 'sm',
                  variant: 'muted',
                }),
              ],
            }),
          ],
        }),
      ],
    });
  }

  function createActivityItem(action: string, time: string): HTMLElement {
    return api.ui.Stack({
      direction: 'horizontal',
      gap: 'md',
      align: 'center',
      children: [
        api.ui.Text({ children: action }),
        api.ui.Text({ children: time, size: 'sm', variant: 'muted' }),
      ],
    });
  }

  function refreshData() {
    console.log('Refreshing dashboard data...');
  }

  api.ui.updateWindowContent(dashboard);
}
```

---

## Text Editor Application

### Editor with Toolbar

```typescript
export function main(api: AppApi) {
  let content = '';

  const editor = api.ui.Stack({
    direction: 'vertical',
    gap: 'md',
    children: [
      // Toolbar
      api.ui.Card({
        padding: 'sm',
        children: [
          api.ui.Stack({
            direction: 'horizontal',
            gap: 'sm',
            align: 'center',
            children: [
              api.ui.Button({
                label: 'New',
                variant: 'ghost',
                size: 'sm',
                onClick: newFile,
              }),
              api.ui.Button({
                label: 'Open',
                variant: 'ghost',
                size: 'sm',
                onClick: openFile,
              }),
              api.ui.Button({
                label: 'Save',
                variant: 'ghost',
                size: 'sm',
                onClick: saveFile,
              }),

              api.ui.Separator({ orientation: 'vertical' }),

              api.ui.Button({
                label: 'Undo',
                variant: 'ghost',
                size: 'sm',
                onClick: undo,
              }),
              api.ui.Button({
                label: 'Redo',
                variant: 'ghost',
                size: 'sm',
                onClick: redo,
              }),
            ],
          }),
        ],
      }),

      // Editor area (custom textarea)
      createEditorArea(),
    ],
  });

  function createEditorArea(): HTMLElement {
    const textarea = document.createElement('textarea');
    textarea.placeholder = 'Start typing...';
    textarea.style.width = '100%';
    textarea.style.height = '400px';
    textarea.style.padding = 'var(--spacing-md)';
    textarea.style.fontSize = 'var(--font-size-md)';
    textarea.style.fontFamily = 'monospace';
    textarea.style.color = 'var(--color-text-primary)';
    textarea.style.backgroundColor = 'var(--color-surface)';
    textarea.style.border = '1px solid var(--color-border)';
    textarea.style.borderRadius = 'var(--radius-md)';
    textarea.style.resize = 'vertical';

    textarea.addEventListener('input', e => {
      content = (e.target as HTMLTextAreaElement).value;
    });

    return textarea;
  }

  function newFile() {
    console.log('New file');
  }
  function openFile() {
    console.log('Open file');
  }
  function saveFile() {
    console.log('Save file:', content);
  }
  function undo() {
    console.log('Undo');
  }
  function redo() {
    console.log('Redo');
  }

  api.ui.updateWindowContent(editor);
}
```

---

## Common Patterns

### Modal Dialog Pattern

```typescript
function createModal(title: string, message: string, onConfirm: () => void): HTMLElement {
  return api.ui.Container({
    size: 'sm',
    centered: true,
    children: [
      api.ui.Card({
        padding: 'lg',
        variant: 'elevated',
        children: [
          api.ui.Stack({
            direction: 'vertical',
            gap: 'lg',
            children: [
              api.ui.Text({ children: title, size: 'lg', weight: 'bold' }),
              api.ui.Text({ children: message, variant: 'muted' }),
              api.ui.Stack({
                direction: 'horizontal',
                gap: 'sm',
                children: [
                  api.ui.Button({
                    label: 'Cancel',
                    variant: 'ghost',
                    onClick: closeModal,
                  }),
                  api.ui.Button({
                    label: 'Confirm',
                    variant: 'primary',
                    onClick: () => {
                      onConfirm();
                      closeModal();
                    },
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function closeModal() {
  // Implementation depends on window management
}
```

### Loading State Pattern

```typescript
function createLoadingState(message: string = 'Loading...'): HTMLElement {
  return api.ui.Stack({
    direction: 'vertical',
    gap: 'md',
    align: 'center',
    children: [
      api.ui.Text({ children: message, variant: 'muted' }),
      // Add spinner icon when available
    ],
  });
}
```

### Empty State Pattern

```typescript
function createEmptyState(title: string, description: string, action?: () => void): HTMLElement {
  const children = [
    api.ui.Text({ children: title, size: 'lg', weight: 'bold' }),
    api.ui.Text({ children: description, variant: 'muted' }),
  ];

  if (action) {
    children.push(
      api.ui.Button({
        label: 'Get Started',
        variant: 'primary',
        onClick: action,
      }),
    );
  }

  return api.ui.Stack({
    direction: 'vertical',
    gap: 'md',
    align: 'center',
    children,
  });
}
```

---

## Best Practices

### Component Composition

❌ **Don't create monolithic structures:**

```typescript
// Hard to read and maintain
const content = api.ui.Stack({
  direction: 'vertical',
  gap: 'md',
  children: [
    api.ui.Stack({
      direction: 'horizontal',
      gap: 'sm',
      children: [
        api.ui.Button({ label: 'A' }),
        api.ui.Stack({
          direction: 'vertical',
          gap: 'xs',
          children: [api.ui.Text({ children: 'B' }), api.ui.Text({ children: 'C' })],
        }),
      ],
    }),
  ],
});
```

✅ **Extract reusable functions:**

```typescript
function createHeader(title: string, actions: HTMLElement[]): HTMLElement {
  return api.ui.Stack({
    direction: 'horizontal',
    gap: 'md',
    align: 'center',
    children: [api.ui.Text({ children: title, size: 'lg', weight: 'bold' }), ...actions],
  });
}

const content = api.ui.Stack({
  direction: 'vertical',
  gap: 'md',
  children: [
    createHeader('Settings', [
      api.ui.Button({ label: 'Save' }),
      api.ui.Button({ label: 'Cancel' }),
    ]),
  ],
});
```

### State Management

Keep UI state in variables and rebuild on change:

```typescript
let currentTab = 'overview';

function render() {
  const content = api.ui.Stack({
    direction: 'vertical',
    gap: 'md',
    children: [createTabs(), createTabContent(currentTab)],
  });

  api.ui.updateWindowContent(content);
}

function createTabs(): HTMLElement {
  return api.ui.Stack({
    direction: 'horizontal',
    gap: 'sm',
    children: [
      api.ui.Button({
        label: 'Overview',
        variant: currentTab === 'overview' ? 'primary' : 'ghost',
        onClick: () => {
          currentTab = 'overview';
          render();
        },
      }),
      api.ui.Button({
        label: 'Details',
        variant: currentTab === 'details' ? 'primary' : 'ghost',
        onClick: () => {
          currentTab = 'details';
          render();
        },
      }),
    ],
  });
}

function createTabContent(tab: string): HTMLElement {
  if (tab === 'overview') {
    return api.ui.Text({ children: 'Overview content' });
  }
  return api.ui.Text({ children: 'Details content' });
}

render(); // Initial render
```

---

## Further Reading

- [Component Reference](./components.md) - Full API documentation
- [Styling Guide](./styling.md) - Theme and CSS details
- [Main Documentation](./README.md) - Framework overview
