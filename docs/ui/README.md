# UI Framework Documentation

## Overview

The UI Framework provides a set of pre-styled components for building consistent user interfaces in Web OS applications. All components use CSS classes instead of inline styles, ensuring visual consistency and easy theming.

## Quick Start

```javascript
// apps/user/my-app/main.js
export default function (api) {
  const content = api.ui.Stack({
    direction: 'vertical',
    gap: 'md',
    children: [
      api.ui.Text({
        children: 'Hello World!',
        size: 'xl',
        weight: 'bold',
      }),
      api.ui.Button({
        label: 'Click me',
        variant: 'primary',
        onClick: () => alert('Hello!'),
      }),
    ],
  });

  api.ui.openWindow({
    title: 'My App',
    content: content,
  });
}
```

## Design Principles

The UI Framework follows the **"Convention over Configuration"** principle:

- **Consistency** - All applications look like part of the same system
- **Simplicity** - Minimal code, maximum results
- **CSS Classes** - No inline styles, only predefined CSS classes
- **Semantic Props** - Only meaningful parameters (variant, size, direction)

### What You Can't Do

❌ Set arbitrary styles (padding, margin, width, color, etc.)
❌ Use custom CSS classes on components
❌ Override component styles inline

### What You Can Do

✅ Use predefined variants (`primary`, `secondary`, `danger`)
✅ Use predefined sizes (`xs`, `sm`, `md`, `lg`, `xl`)
✅ Use spacing scale (`xs`, `sm`, `md`, `lg`, `xl`)
✅ Compose components to build complex UIs

**Why these restrictions?**

- Ensures all apps look consistent
- Easier to maintain and update globally
- Better performance (CSS classes vs inline styles)
- Simpler API for developers

## Available Components

### Layout Components

- **Stack** - Flexbox container for arranging elements
- **Box** - Simple `<div>` wrapper
- **Container** - Centered container with max-width
- **Separator** - Horizontal or vertical divider line

### Form Components

- **Input** - Text input field
- **Button** - Button with various styles

### Display Components

- **Text** - Text with typography styles
- **Icon** - Image icon component
- **Card** - Card with background and border

See [Components Reference](components.md) for detailed documentation.

## Theme

```css
/* Primary Colors */
--color-bg: #1e1e1e /* Main background */ --color-surface: #252526 /* Surface elements */
  --color-primary: #007acc /* Primary actions */ --color-text: #cccccc /* Text */
  --color-border: #3e3e42 /* Borders */ /* Spacing Scale */ --spacing-xs: 4px --spacing-sm: 8px
  --spacing-md: 16px --spacing-lg: 24px --spacing-xl: 32px /* Typography */ --font-size-xs: 11px
  --font-size-sm: 13px --font-size-md: 14px --font-size-lg: 16px --font-size-xl: 20px;
```

All theme variables are defined in `ui/styles/components.css`.

## Documentation Structure

- [Components Reference](components.md) - Complete component API reference
- [Styling Guide](styling.md) - Theme, CSS variables, and classes
- [Examples](examples.md) - Real-world application examples
- [App API](../app-api.md) - Complete AppAPI documentation

## Limitations

### No Custom Styling

You cannot set arbitrary styles on components. If you need custom styling:

1. **Add a new variant** - Extend the component with a new CSS class
2. **Compose components** - Combine existing components to achieve the desired result
3. **Wrap in Box** - Use `Box` as a wrapper and style it via custom CSS file

### Verbose Syntax

Without JSX, the syntax can be verbose:

```javascript
// Current syntax (verbose but works)
api.ui.Stack({
  direction: 'vertical',
  gap: 'md',
  children: [api.ui.Text({ children: 'Hello' }), api.ui.Button({ label: 'Click' })],
});
```

## Documentation Structure

The UI Framework documentation is organized into:

1. **[README.md](./README.md)** (This file) - Overview, quick start, and design principles
2. **[components.md](./components.md)** - Complete API reference for all 9 components
3. **[styling.md](./styling.md)** - Theme system, CSS architecture, and customization
4. **[examples.md](./examples.md)** - Real-world application examples and patterns

## Additional Resources

- [Architecture Overview](../architecture/README.md)
- [App Development Guide](../sdk/README.md)
- [Testing Guide](../testing.md)
