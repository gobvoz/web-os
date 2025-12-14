# UI Framework Styling Guide

## Overview

The UI Framework uses a pure CSS approach with predefined classes. Components cannot have arbitrary styles applied—all styling is controlled through CSS classes defined in `ui/styles/components.css`.

## Design Principles

### Convention over Configuration

The framework enforces consistent styling through:

1. **CSS Classes Only** - Components set `className`, never inline `style`
2. **Predefined Values** - Limited color/size palette ensures consistency
3. **No Customization** - Cannot pass arbitrary colors, sizes, or spacing
4. **Theme-Driven** - All values come from centralized theme

### Why This Approach?

**Consistency:**

- Visual harmony across all applications
- Users see familiar UI patterns
- Reduces decision paralysis

**Performance:**

- CSS classes are faster than inline styles
- Browser can cache and optimize styles
- Smaller JavaScript bundles

**Maintainability:**

- Single source of truth for styling
- Easy to update theme globally
- No style props scattered across codebase

---

## Theme System

### CSS Variables

All theme values are exposed as CSS custom properties in `:root`:

```css
:root {
  /* Colors */
  --color-background: #1e1e1e;
  --color-surface: #252526;
  --color-border: #3e3e42;

  --color-primary: #007acc;
  --color-primary-hover: #0098ff;
  --color-danger: #f14c4c;

  --color-text-primary: #cccccc;
  --color-text-secondary: #858585;
  --color-text-muted: #6a6a6a;

  /* Spacing */
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  --spacing-xl: 32px;

  /* Typography */
  --font-size-xs: 11px;
  --font-size-sm: 12px;
  --font-size-md: 13px;
  --font-size-lg: 16px;
  --font-size-xl: 20px;

  --font-weight-normal: 400;
  --font-weight-medium: 500;
  --font-weight-bold: 700;

  /* Radius */
  --radius-sm: 2px;
  --radius-md: 4px;
  --radius-lg: 6px;

  /* Shadows */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.3);
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 4px 16px rgba(0, 0, 0, 0.5);

  /* Transitions */
  --transition-fast: 150ms ease;
  --transition-base: 200ms ease;
  --transition-slow: 300ms ease;
}
```

### Theme Object

TypeScript theme definition in `ui/framework/theme.ts`:

```typescript
export interface Theme {
  colors: {
    background: string;
    surface: string;
    border: string;
    primary: string;
    primaryHover: string;
    danger: string;
    text: {
      primary: string;
      secondary: string;
      muted: string;
    };
  };
  spacing: {
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
  typography: {
    fontSize: {
      xs: string;
      sm: string;
      md: string;
      lg: string;
      xl: string;
    };
    fontWeight: {
      normal: number;
      medium: number;
      bold: number;
    };
  };
  radius: {
    sm: string;
    md: string;
    lg: string;
  };
  shadows: {
    sm: string;
    md: string;
    lg: string;
  };
  transitions: {
    fast: string;
    base: string;
    slow: string;
  };
}
```

---

## Component Styling

### Button Variants

**Primary:**

```css
.ui-button--primary {
  background-color: var(--color-primary);
  color: white;
  border: none;
}

.ui-button--primary:hover {
  background-color: var(--color-primary-hover);
}
```

**Secondary:**

```css
.ui-button--secondary {
  background-color: transparent;
  color: var(--color-text-primary);
  border: 1px solid var(--color-border);
}

.ui-button--secondary:hover {
  background-color: var(--color-surface);
}
```

**Ghost:**

```css
.ui-button--ghost {
  background-color: transparent;
  color: var(--color-text-primary);
  border: none;
}

.ui-button--ghost:hover {
  background-color: var(--color-surface);
}
```

**Danger:**

```css
.ui-button--danger {
  background-color: var(--color-danger);
  color: white;
  border: none;
}

.ui-button--danger:hover {
  opacity: 0.9;
}
```

### Button Sizes

**Small:**

```css
.ui-button--sm {
  padding: var(--spacing-xs) var(--spacing-sm);
  font-size: var(--font-size-sm);
}
```

**Medium:**

```css
.ui-button--md {
  padding: var(--spacing-sm) var(--spacing-md);
  font-size: var(--font-size-md);
}
```

**Large:**

```css
.ui-button--lg {
  padding: var(--spacing-md) var(--spacing-lg);
  font-size: var(--font-size-lg);
}
```

### Input Styling

```css
.ui-input {
  width: 200px;
  padding: var(--spacing-sm) var(--spacing-md);
  font-size: var(--font-size-md);
  color: var(--color-text-primary);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.ui-input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 2px rgba(0, 122, 204, 0.2);
}

.ui-input--full-width {
  width: 100%;
}
```

### Stack Layout

**Vertical:**

```css
.ui-stack--vertical {
  display: flex;
  flex-direction: column;
}
```

**Horizontal:**

```css
.ui-stack--horizontal {
  display: flex;
  flex-direction: row;
}
```

**Gap Sizes:**

```css
.ui-stack--gap-xs {
  gap: var(--spacing-xs);
}
.ui-stack--gap-sm {
  gap: var(--spacing-sm);
}
.ui-stack--gap-md {
  gap: var(--spacing-md);
}
.ui-stack--gap-lg {
  gap: var(--spacing-lg);
}
.ui-stack--gap-xl {
  gap: var(--spacing-xl);
}
```

**Alignment:**

```css
.ui-stack--align-start {
  align-items: flex-start;
}
.ui-stack--align-center {
  align-items: center;
}
.ui-stack--align-end {
  align-items: flex-end;
}
.ui-stack--align-stretch {
  align-items: stretch;
}
```

---

## Extending Styles

### Custom Application Styles

If you need application-specific styling, create a separate CSS file:

```css
/* apps/user/my-app/styles.css */

.my-app-header {
  border-bottom: 1px solid var(--color-border);
  padding: var(--spacing-md);
}

.my-app-sidebar {
  width: 200px;
  background-color: var(--color-surface);
}
```

Import in your application:

```typescript
// apps/user/my-app/main.ts
import './styles.css';

export function main(api: AppApi) {
  const content = document.createElement('div');
  content.className = 'my-app-header';

  // Use framework components inside custom container
  const button = api.ui.Button({ label: 'Click Me' });
  content.appendChild(button);

  api.ui.updateWindowContent(content);
}
```

### CSS Utilities

Create utility classes for common patterns:

```css
/* Flexbox helpers */
.flex {
  display: flex;
}
.flex-col {
  flex-direction: column;
}
.flex-row {
  flex-direction: row;
}
.items-center {
  align-items: center;
}
.justify-between {
  justify-content: space-between;
}

/* Spacing helpers */
.m-0 {
  margin: 0;
}
.mt-sm {
  margin-top: var(--spacing-sm);
}
.mb-md {
  margin-bottom: var(--spacing-md);
}
.p-md {
  padding: var(--spacing-md);
}

/* Text helpers */
.text-muted {
  color: var(--color-text-muted);
}
.text-bold {
  font-weight: var(--font-weight-bold);
}
```

---

## Theme Customization

### Changing the Theme

To modify the global theme, edit CSS variables in `ui/styles/components.css`:

```css
:root {
  /* Change primary color */
  --color-primary: #00ff00;
  --color-primary-hover: #00cc00;

  /* Increase spacing */
  --spacing-md: 20px;

  /* Adjust border radius */
  --radius-md: 8px;
}
```

All components will automatically use the new values.

### Dark/Light Theme Toggle

To support theme switching, use data attributes:

```css
:root[data-theme='light'] {
  --color-background: #ffffff;
  --color-surface: #f3f3f3;
  --color-border: #e0e0e0;
  --color-text-primary: #1e1e1e;
}

:root[data-theme='dark'] {
  --color-background: #1e1e1e;
  --color-surface: #252526;
  --color-border: #3e3e42;
  --color-text-primary: #cccccc;
}
```

Switch theme programmatically:

```typescript
document.documentElement.setAttribute('data-theme', 'light');
// or
document.documentElement.setAttribute('data-theme', 'dark');
```

---

## Component Anatomy

### Button Structure

```html
<button class="ui-button ui-button--primary ui-button--md">Click Me</button>
```

**Class Breakdown:**

- `.ui-button` - Base styles (cursor, transition, border-radius)
- `.ui-button--primary` - Variant styles (background, color)
- `.ui-button--md` - Size styles (padding, font-size)

### Stack Structure

```html
<div class="ui-stack ui-stack--vertical ui-stack--gap-md ui-stack--align-center">
  <div>Child 1</div>
  <div>Child 2</div>
  <div>Child 3</div>
</div>
```

**Class Breakdown:**

- `.ui-stack` - Base flexbox display
- `.ui-stack--vertical` - Flex direction column
- `.ui-stack--gap-md` - Gap between children (16px)
- `.ui-stack--align-center` - Align items center

### Card Structure

```html
<div class="ui-card ui-card--default ui-card--padding-md">
  <!-- Card content -->
</div>
```

**Class Breakdown:**

- `.ui-card` - Base styles (border-radius, transition)
- `.ui-card--default` - Variant styles (background, border)
- `.ui-card--padding-md` - Padding (16px)

---

## Limitations

### What You Can't Do

❌ **Custom Colors:**

```typescript
// Not possible!
api.ui.Button({ label: 'Test', color: '#ff0000' });
```

❌ **Arbitrary Spacing:**

```typescript
// Not possible!
api.ui.Stack({ gap: '25px' });
```

❌ **Inline Styles:**

```typescript
// Not possible!
const button = api.ui.Button({ label: 'Test' });
button.style.marginTop = '10px'; // Don't do this!
```

### What You Should Do Instead

✅ **Use Predefined Variants:**

```typescript
api.ui.Button({ label: 'Delete', variant: 'danger' });
```

✅ **Use Theme Spacing:**

```typescript
api.ui.Stack({ gap: 'lg' }); // 24px from theme
```

✅ **Use CSS Classes:**

```typescript
const button = api.ui.Button({ label: 'Test' });
button.classList.add('my-custom-button');
```

```css
/* Your CSS file */
.my-custom-button {
  margin-top: var(--spacing-md);
}
```

---

## Best Practices

### 1. Use Theme Variables

❌ **Hardcoded values:**

```css
.my-component {
  color: #cccccc;
  padding: 16px;
  border-radius: 4px;
}
```

✅ **Theme variables:**

```css
.my-component {
  color: var(--color-text-primary);
  padding: var(--spacing-md);
  border-radius: var(--radius-md);
}
```

### 2. Compose Framework Components

❌ **Manual DOM creation:**

```typescript
const form = document.createElement('div');
form.style.display = 'flex';
form.style.flexDirection = 'column';
form.style.gap = '16px';

const input = document.createElement('input');
input.style.padding = '8px 16px';
// ... etc
```

✅ **Use framework:**

```typescript
const form = api.ui.Stack({
  direction: 'vertical',
  gap: 'md',
  children: [api.ui.Input({ placeholder: 'Name' }), api.ui.Button({ label: 'Submit' })],
});
```

### 3. Keep Custom Styles Minimal

Only add custom CSS when absolutely necessary. Most layouts can be achieved with framework components.

### 4. Follow BEM Naming

If creating custom components, use BEM naming convention:

```css
/* Block */
.my-component {
}

/* Element */
.my-component__header {
}
.my-component__body {
}

/* Modifier */
.my-component--large {
}
.my-component--highlighted {
}
```

---

## Performance Considerations

### CSS Classes vs Inline Styles

**CSS Classes (Faster):**

- Parsed once, reused across elements
- Browser can optimize and cache
- Smaller memory footprint

**Inline Styles (Slower):**

- Parsed for each element
- Higher specificity causes conflicts
- Larger memory usage

### Component Reusability

Framework components create new DOM elements each time. If rendering large lists, consider:

```typescript
// ❌ Creates many intermediate arrays
const items = data.map(item =>
  api.ui.Card({
    children: [api.ui.Text({ children: item.title }), api.ui.Text({ children: item.description })],
  }),
);

// ✅ More efficient for large lists
const fragment = document.createDocumentFragment();
data.forEach(item => {
  const card = api.ui.Card({
    children: [api.ui.Text({ children: item.title }), api.ui.Text({ children: item.description })],
  });
  fragment.appendChild(card);
});
```

---

## Further Reading

- [Component Reference](./components.md) - Full API documentation
- [Examples](./examples.md) - Real-world usage patterns
- [Theme Definition](../../ui/framework/theme.ts) - TypeScript theme interface
- [Component Styles](../../ui/styles/components.css) - CSS implementation
