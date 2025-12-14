# UI Components Reference

## Overview

This document provides complete API documentation for all UI Framework components.

## Layout Components

### Stack

Flexbox container for arranging child elements vertically or horizontally.

**Interface:**

```typescript
interface StackProps {
  direction?: 'vertical' | 'horizontal'; // default: 'vertical'
  gap?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; // spacing between children
  align?: 'start' | 'center' | 'end' | 'stretch';
  wrap?: boolean; // allow wrapping
  children?: HTMLElement[];
}
```

**Example:**

```javascript
const stack = api.ui.Stack({
  direction: 'vertical',
  gap: 'md',
  align: 'center',
  children: [
    api.ui.Text({ children: 'Item 1' }),
    api.ui.Text({ children: 'Item 2' }),
    api.ui.Text({ children: 'Item 3' }),
  ],
});
```

**CSS Classes:**

- `.ui-stack` - Base class
- `.ui-stack--vertical` - Vertical direction
- `.ui-stack--horizontal` - Horizontal direction
- `.ui-stack--gap-{size}` - Gap size (xs/sm/md/lg/xl)
- `.ui-stack--align-{align}` - Alignment (start/center/end/stretch)
- `.ui-stack--wrap` - Enable wrapping

---

### Box

Simple `<div>` wrapper component.

**Interface:**

```typescript
interface BoxProps {
  children?: HTMLElement | HTMLElement[];
}
```

**Example:**

```javascript
const box = api.ui.Box({
  children: api.ui.Text({ children: 'Content' }),
});
```

**CSS Classes:**

- `.ui-box` - Base class (display: block)

---

### Container

Centered container with max-width for content layout.

**Interface:**

```typescript
interface ContainerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'; // default: 'lg'
  centered?: boolean; // default: true
  children?: HTMLElement | HTMLElement[];
}
```

**Size Scale:**

- `sm` - 640px
- `md` - 768px
- `lg` - 1024px
- `xl` - 1280px
- `full` - 100%

**Example:**

```javascript
const container = api.ui.Container({
  size: 'md',
  centered: true,
  children: [api.ui.Text({ children: 'Content' })],
});
```

**CSS Classes:**

- `.ui-container` - Base class
- `.ui-container--{size}` - Max-width size
- `.ui-container--centered` - Auto margins for centering

---

### Separator

Horizontal or vertical divider line.

**Interface:**

```typescript
interface SeparatorProps {
  orientation?: 'horizontal' | 'vertical'; // default: 'horizontal'
}
```

**Example:**

```javascript
const separator = api.ui.Separator({
  orientation: 'horizontal',
});
```

**CSS Classes:**

- `.ui-separator` - Base class
- `.ui-separator--horizontal` - 100% width, 1px height
- `.ui-separator--vertical` - 1px width, 100% height

---

## Form Components

### Input

Text input field with various types.

**Interface:**

```typescript
interface InputProps {
  type?: 'text' | 'password' | 'email' | 'number' | 'search' | 'tel' | 'url';
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  fullWidth?: boolean;
  onChange?: (value: string) => void;
  onEnter?: (value: string) => void;
}
```

**Example:**

```javascript
let username = '';

const input = api.ui.Input({
  type: 'text',
  placeholder: 'Enter username...',
  fullWidth: true,
  onChange: value => {
    username = value;
    console.log('Username changed:', value);
  },
  onEnter: value => {
    console.log('Submitted:', value);
    // Handle form submission
  },
});
```

**CSS Classes:**

- `.ui-input` - Base class
- `.ui-input--full-width` - 100% width

**Focus State:**

- Border color changes to primary
- Box shadow appears

---

### Button

Button component with various styles and sizes.

**Interface:**

```typescript
interface ButtonProps {
  label?: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; // default: 'primary'
  size?: 'sm' | 'md' | 'lg'; // default: 'md'
  disabled?: boolean;
  fullWidth?: boolean;
  onClick?: () => void;
}
```

**Variants:**

- `primary` - Blue background, white text
- `secondary` - Gray background, border
- `ghost` - Transparent, visible on hover
- `danger` - Red background, white text

**Example:**

```javascript
const button = api.ui.Button({
  label: 'Save Changes',
  variant: 'primary',
  size: 'md',
  onClick: () => {
    console.log('Button clicked!');
    // Handle action
  },
});
```

**CSS Classes:**

- `.ui-button` - Base class
- `.ui-button--{variant}` - Variant style
- `.ui-button--{size}` - Size (sm/md/lg)
- `.ui-button--full-width` - 100% width

**States:**

- `:hover` - Opacity 0.9, translate up 1px
- `:active` - Translate back to 0
- `:disabled` - Opacity 0.5, not-allowed cursor

---

## Display Components

### Text

Text component with typography styles.

**Interface:**

```typescript
interface TextProps {
  children?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; // default: 'md'
  weight?: 'normal' | 'medium' | 'bold'; // default: 'normal'
  variant?: 'primary' | 'secondary' | 'muted'; // default: 'primary'
}
```

**Variants:**

- `primary` - Normal text color (#cccccc)
- `secondary` - Secondary text color (#858585)
- `muted` - Muted text color (#858585)

**Example:**

```javascript
const heading = api.ui.Text({
  children: 'Application Title',
  size: 'xl',
  weight: 'bold',
  variant: 'primary',
});

const description = api.ui.Text({
  children: 'This is a description',
  size: 'sm',
  variant: 'muted',
});
```

**CSS Classes:**

- `.ui-text` - Base class
- `.ui-text--{size}` - Font size
- `.ui-text--{weight}` - Font weight (400/500/700)
- `.ui-text--{variant}` - Text color

---

### Icon

Image icon component with preset sizes.

**Interface:**

```typescript
interface IconProps {
  src: string; // Image URL
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; // default: 'md'
  alt?: string;
}
```

**Size Scale:**

- `xs` - 12×12px
- `sm` - 16×16px
- `md` - 20×20px
- `lg` - 24×24px
- `xl` - 32×32px

**Example:**

```javascript
const icon = api.ui.Icon({
  src: '/icons/calculator.svg',
  size: 'lg',
  alt: 'Calculator icon',
});
```

**CSS Classes:**

- `.ui-icon` - Base class
- `.ui-icon--{size}` - Width and height

---

### Card

Card component with background, border, and padding.

**Interface:**

```typescript
interface CardProps {
  children?: HTMLElement | HTMLElement[];
  padding?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; // default: 'md'
  variant?: 'default' | 'bordered' | 'elevated'; // default: 'default'
}
```

**Variants:**

- `default` - Surface background, border
- `bordered` - Thicker border
- `elevated` - Box shadow

**Example:**

```javascript
const card = api.ui.Card({
  padding: 'lg',
  variant: 'elevated',
  children: [
    api.ui.Text({ children: 'Card Title', size: 'lg', weight: 'bold' }),
    api.ui.Text({ children: 'Card content goes here', variant: 'muted' }),
  ],
});
```

**CSS Classes:**

- `.ui-card` - Base class
- `.ui-card--{variant}` - Variant style
- `.ui-card--padding-{size}` - Padding size

---

## Common Patterns

### Form Layout

```javascript
const form = api.ui.Stack({
  direction: 'vertical',
  gap: 'md',
  children: [
    api.ui.Text({ children: 'Login Form', size: 'xl', weight: 'bold' }),

    api.ui.Input({
      placeholder: 'Username',
      fullWidth: true,
      onChange: val => (username = val),
    }),

    api.ui.Input({
      type: 'password',
      placeholder: 'Password',
      fullWidth: true,
      onChange: val => (password = val),
    }),

    api.ui.Button({
      label: 'Login',
      variant: 'primary',
      fullWidth: true,
      onClick: handleLogin,
    }),
  ],
});
```

### Card Grid

```javascript
const grid = api.ui.Stack({
  direction: 'horizontal',
  gap: 'md',
  wrap: true,
  children: apps.map(app =>
    api.ui.Card({
      padding: 'md',
      children: [
        api.ui.Icon({ src: app.icon, size: 'xl' }),
        api.ui.Text({ children: app.name, weight: 'bold' }),
        api.ui.Text({ children: app.description, size: 'sm', variant: 'muted' }),
      ],
    }),
  ),
});
```

### Header with Actions

```javascript
const header = api.ui.Stack({
  direction: 'horizontal',
  gap: 'md',
  align: 'center',
  children: [
    api.ui.Text({ children: 'Settings', size: 'lg', weight: 'bold' }),
    api.ui.Box({}), // Spacer
    api.ui.Button({ label: 'Save', variant: 'primary', size: 'sm' }),
    api.ui.Button({ label: 'Cancel', variant: 'secondary', size: 'sm' }),
  ],
});
```

---

## Best Practices

### Use Stack for Layout

❌ Don't create manual div structure:

```javascript
const div = document.createElement('div');
div.style.display = 'flex';
div.style.gap = '16px';
// ... more styles
```

✅ Use Stack component:

```javascript
const layout = api.ui.Stack({
  direction: 'vertical',
  gap: 'md',
  children: [
    /* ... */
  ],
});
```

### Use Semantic Sizes

❌ Don't hardcode pixel values:

```javascript
// Can't do this anyway!
text.style.fontSize = '18px';
```

✅ Use predefined sizes:

```javascript
api.ui.Text({ size: 'lg' }); // 16px from theme
```

### Compose Components

❌ Don't create complex components from scratch:

```javascript
const button = document.createElement('button');
button.textContent = 'Submit';
button.style.padding = '8px 16px';
// ... 20 more lines
```

✅ Use framework components:

```javascript
api.ui.Button({ label: 'Submit', variant: 'primary' });
```

---

## Type Definitions

All component interfaces are defined in `sdk/types/ui-api.ts`:

```typescript
export interface UIApi {
  // Layout
  Stack(props: StackProps): HTMLElement;
  Box(props: BoxProps): HTMLElement;
  Container(props: ContainerProps): HTMLElement;
  Separator(props: SeparatorProps): HTMLElement;

  // Form
  Input(props: InputProps): HTMLElement;
  Button(props: ButtonProps): HTMLElement;

  // Display
  Text(props: TextProps): HTMLElement;
  Icon(props: IconProps): HTMLElement;
  Card(props: CardProps): HTMLElement;
}
```
