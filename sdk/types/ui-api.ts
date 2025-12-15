/**
 * UI API Types
 * These types are used both in OS runtime and in @web-os/sdk package
 */

// ==================== Common Types ====================

export type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type Spacing = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

// ==================== Component Props ====================

export interface StackProps {
  direction?: 'vertical' | 'horizontal';
  gap?: Spacing;
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'space-between' | 'space-around';
  wrap?: boolean;
  children?: HTMLElement[];
}

export interface BoxProps {
  children?: HTMLElement | HTMLElement[];
}

export interface ContainerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  centered?: boolean;
  children?: HTMLElement | HTMLElement[];
}

export interface InputProps {
  type?: 'text' | 'password' | 'email' | 'number' | 'search' | 'tel' | 'url';
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  fullWidth?: boolean;
  onChange?: (value: string) => void;
  onEnter?: (value: string) => void;
}

export interface ButtonProps {
  label?: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: Size;
  disabled?: boolean;
  fullWidth?: boolean;
  onClick?: () => void;
}

export interface TextProps {
  children?: string;
  size?: Size;
  align?: 'left' | 'center' | 'right' | 'justify';
  weight?: 'normal' | 'medium' | 'bold';
  variant?: 'primary' | 'secondary' | 'muted';
}

export interface IconProps {
  src: string;
  size?: Size;
  alt?: string;
}

export interface CardProps {
  children?: HTMLElement | HTMLElement[];
  padding?: Spacing;
  variant?: 'default' | 'bordered' | 'elevated';
  width?: number | string;
  height?: number | string;
}

export interface SeparatorProps {
  orientation?: 'horizontal' | 'vertical';
}

// ==================== UI API Interface ====================

export interface UIApi {
  // Layout
  Stack(props: StackProps): HTMLElement;
  Box(props: BoxProps): HTMLElement;
  Container(props: ContainerProps): HTMLElement;

  // Form
  Input(props: InputProps): HTMLElement;
  Button(props: ButtonProps): HTMLElement;

  // Display
  Text(props: TextProps): HTMLElement;
  Icon(props: IconProps): HTMLElement;
  Card(props: CardProps): HTMLElement;

  // Other
  Separator(props?: SeparatorProps): HTMLElement;
}
