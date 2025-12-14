# UI Framework Documentation Index

## Quick Navigation

### Getting Started

- [Overview & Quick Start](./README.md#overview) - Introduction and first example
- [Design Principles](./README.md#design-principles) - Philosophy and trade-offs
- [Installation](./README.md#quick-start) - How to use in your application

### Component Reference

- [Layout Components](./components.md#layout-components) - Stack, Box, Container, Separator
- [Form Components](./components.md#form-components) - Input, Button
- [Display Components](./components.md#display-components) - Text, Icon, Card

### Styling & Theming

- [CSS Variables](./styling.md#css-variables) - Complete theme token reference
- [Component Anatomy](./styling.md#component-anatomy) - How CSS classes work
- [Theme Customization](./styling.md#theme-customization) - Modifying colors and spacing
- [Dark/Light Mode](./styling.md#darklight-theme-toggle) - Theme switching

### Examples & Patterns

- [Simple Application](./examples.md#simple-application) - Hello World
- [Form Application](./examples.md#form-application) - Login form with validation
- [Settings Panel](./examples.md#settings-application) - Complex layout with sections
- [File Manager](./examples.md#file-manager-application) - Two-pane layout
- [Dashboard](./examples.md#dashboard-application) - Stats cards and recent activity
- [Text Editor](./examples.md#text-editor-application) - Toolbar with textarea

## Component Quick Reference

| Component     | Purpose               | Key Props                                    |
| ------------- | --------------------- | -------------------------------------------- |
| **Stack**     | Flexbox layout        | `direction`, `gap`, `align`, `wrap`          |
| **Box**       | Simple container      | `children`                                   |
| **Container** | Max-width wrapper     | `size`, `centered`                           |
| **Separator** | Divider line          | `orientation`                                |
| **Input**     | Text field            | `type`, `placeholder`, `onChange`, `onEnter` |
| **Button**    | Clickable button      | `label`, `variant`, `size`, `onClick`        |
| **Text**      | Typography            | `children`, `size`, `weight`, `variant`      |
| **Icon**      | Image icon            | `src`, `size`, `alt`                         |
| **Card**      | Panel with background | `padding`, `variant`                         |

## Common Tasks

### Create a Form

```typescript
const form = api.ui.Stack({
  direction: 'vertical',
  gap: 'md',
  children: [
    api.ui.Input({ placeholder: 'Name', fullWidth: true }),
    api.ui.Button({ label: 'Submit', variant: 'primary' }),
  ],
});
```

### Create a Header

```typescript
const header = api.ui.Stack({
  direction: 'horizontal',
  gap: 'md',
  align: 'center',
  children: [
    api.ui.Text({ children: 'Title', size: 'xl', weight: 'bold' }),
    api.ui.Button({ label: 'Action' }),
  ],
});
```

### Create a Card Grid

```typescript
const grid = api.ui.Stack({
  direction: 'horizontal',
  gap: 'md',
  wrap: true,
  children: items.map(item =>
    api.ui.Card({
      padding: 'md',
      children: [api.ui.Text({ children: item.title })],
    }),
  ),
});
```

## Style Reference

### Spacing Scale

- `xs` - 4px
- `sm` - 8px
- `md` - 16px (default)
- `lg` - 24px
- `xl` - 32px

### Typography Scale

- `xs` - 11px
- `sm` - 12px
- `md` - 13px (default)
- `lg` - 16px
- `xl` - 20px

### Button Variants

- `primary` - Blue background (#007acc)
- `secondary` - Gray border
- `ghost` - Transparent, visible on hover
- `danger` - Red background (#f14c4c)

### Text Variants

- `primary` - Normal color (#cccccc)
- `secondary` - Dimmed (#858585)
- `muted` - More dimmed (#6a6a6a)

## Best Practices

✅ **Do:**

- Use Stack for all layout needs
- Compose small reusable functions
- Use theme spacing (`gap: 'md'`)
- Extract repeated patterns
- Keep state in variables

❌ **Don't:**

- Create manual div structures
- Use inline styles (`element.style.x = '...'`)
- Hardcode pixel values
- Build monolithic components
- Mutate DOM directly after creation

## Limitations

- No arbitrary style props (no `color`, `padding`, `margin`)
- Verbose object syntax without JSX
- Must rebuild UI on state changes (no reactivity)
- Limited component set (no Modal, Menu, Tabs yet)

## File Locations

- **Components**: `ui/toolkit/`
- **Types**: `sdk/types/ui-api.ts`
- **Styles**: `ui/styles/components.css`
- **Theme**: `ui/framework/theme.ts`
- **Factory**: `ui/framework/create-ui-api.ts`

## Related Documentation

- [App Manifest Format](../app-manifest.md)
- [Testing Guide](../testing.md)
- [System Architecture](../architecture/)

---

**Last Updated:** Step 37 completion
**Version:** 1.0.0
