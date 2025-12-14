/**
 * Web OS UI Theme
 * Default dark theme for all applications
 */

export interface Theme {
  colors: {
    // Primary colors
    primary: string;
    primaryHover: string;
    primaryActive: string;

    // Background colors
    background: string;
    surface: string;
    surfaceHover: string;

    // Text colors
    text: string;
    textSecondary: string;
    textDisabled: string;

    // Border colors
    border: string;
    borderFocus: string;

    // State colors
    error: string;
    warning: string;
    success: string;
    info: string;
  };

  spacing: {
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };

  typography: {
    fontFamily: string;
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
    lineHeight: {
      tight: number;
      normal: number;
      relaxed: number;
    };
  };

  radius: {
    sm: string;
    md: string;
    lg: string;
    full: string;
  };

  shadows: {
    sm: string;
    md: string;
    lg: string;
  };

  transitions: {
    fast: string;
    normal: string;
    slow: string;
  };
}

/**
 * Default dark theme
 */
export const defaultTheme: Theme = {
  colors: {
    // VS Code inspired colors
    primary: '#007acc',
    primaryHover: '#1e8dd6',
    primaryActive: '#0062a3',

    background: '#1e1e1e',
    surface: '#252526',
    surfaceHover: '#2a2d2e',

    text: '#cccccc',
    textSecondary: '#858585',
    textDisabled: '#5a5a5a',

    border: '#404040',
    borderFocus: '#007acc',

    error: '#f48771',
    warning: '#cca700',
    success: '#89d185',
    info: '#75beff',
  },

  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
  },

  typography: {
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: {
      xs: '11px',
      sm: '13px',
      md: '14px',
      lg: '16px',
      xl: '20px',
    },
    fontWeight: {
      normal: 400,
      medium: 500,
      bold: 600,
    },
    lineHeight: {
      tight: 1.2,
      normal: 1.5,
      relaxed: 1.8,
    },
  },

  radius: {
    sm: '2px',
    md: '4px',
    lg: '8px',
    full: '9999px',
  },

  shadows: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.2)',
    md: '0 2px 8px rgba(0, 0, 0, 0.3)',
    lg: '0 8px 16px rgba(0, 0, 0, 0.4)',
  },

  transitions: {
    fast: '100ms ease-in-out',
    normal: '200ms ease-in-out',
    slow: '300ms ease-in-out',
  },
};

/**
 * Get current theme (for now, always default)
 * In future, this could be user-configurable
 */
export function getTheme(): Theme {
  return defaultTheme;
}
