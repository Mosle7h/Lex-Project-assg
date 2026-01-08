/**
 * Design System Configuration
 *
 * Centralized design tokens, variants, and utilities for consistent styling
 * across the Aralects annotation platform.
 */

// import { type VariantProps } from "class-variance-authority";

// ===== DESIGN TOKENS =====

export const designTokens = {
  // Color Palette
  colors: {
    // Status colors
    success: "hsl(var(--success))",
    successForeground: "hsl(var(--success-foreground))",
    warning: "hsl(var(--warning))",
    warningForeground: "hsl(var(--warning-foreground))",
    info: "hsl(var(--info))",
    infoForeground: "hsl(var(--info-foreground))",

    // Extended semantic colors
    concept: {
      bg: "rgb(219 234 254)", // blue-100
      text: "rgb(30 64 175)", // blue-800
      border: "rgb(191 219 254)", // blue-200
      hover: "rgb(239 246 255)", // blue-50
    },
    function: {
      bg: "rgb(220 252 231)", // green-100
      text: "rgb(22 101 52)", // green-800
      border: "rgb(187 247 208)", // green-200
      hover: "rgb(240 253 244)", // green-50
    },
  },

  // Spacing Scale
  spacing: {
    xs: "0.25rem", // 4px
    sm: "0.5rem", // 8px
    md: "1rem", // 16px
    lg: "1.5rem", // 24px
    xl: "2rem", // 32px
    "2xl": "3rem", // 48px
    "3xl": "4rem", // 64px
  },

  // Typography Scale
  typography: {
    display1: {
      fontSize: "1.875rem", // 30px
      fontWeight: "700",
      lineHeight: "1.2",
      letterSpacing: "-0.025em",
    },
    display2: {
      fontSize: "1.5rem", // 24px
      fontWeight: "700",
      lineHeight: "1.25",
    },
    heading1: {
      fontSize: "1.25rem", // 20px
      fontWeight: "600",
      lineHeight: "1.25",
    },
    heading2: {
      fontSize: "1.125rem", // 18px
      fontWeight: "600",
      lineHeight: "1.375",
    },
    heading3: {
      fontSize: "1rem", // 16px
      fontWeight: "600",
      lineHeight: "1.5",
    },
    bodyLarge: {
      fontSize: "1rem", // 16px
      fontWeight: "400",
      lineHeight: "1.625",
    },
    body: {
      fontSize: "0.875rem", // 14px
      fontWeight: "400",
      lineHeight: "1.625",
    },
    caption: {
      fontSize: "0.75rem", // 12px
      fontWeight: "400",
      lineHeight: "1.5",
    },
    overline: {
      fontSize: "0.75rem", // 12px
      fontWeight: "500",
      lineHeight: "1.5",
      textTransform: "uppercase" as const,
      letterSpacing: "0.05em",
    },
  },

  // Shadow Scale
  shadows: {
    sm: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
    md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
    lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
    xl: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
  },

  // Border Radius Scale
  radius: {
    sm: "calc(var(--radius) - 4px)",
    md: "calc(var(--radius) - 2px)",
    lg: "var(--radius)",
    xl: "calc(var(--radius) + 4px)",
  },
} as const;

// ===== COMPONENT VARIANTS =====

export const componentVariants = {
  // Button variants (extending shadcn/ui)
  button: {
    variant: {
      primary: "bg-primary text-primary-foreground hover:bg-primary/90",
      secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
      destructive:
        "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      outline:
        "border bg-background hover:bg-accent hover:text-accent-foreground",
      ghost: "hover:bg-accent hover:text-accent-foreground",
      link: "text-primary underline-offset-4 hover:underline",
      success: "bg-success text-success-foreground hover:bg-success/90",
      warning: "bg-warning text-warning-foreground hover:bg-warning/90",
      info: "bg-info text-info-foreground hover:bg-info/90",
    },
    size: {
      sm: "h-8 px-3 text-xs",
      md: "h-9 px-4 text-sm",
      lg: "h-10 px-6 text-base",
      icon: "h-9 w-9",
    },
  },

  // Card variants
  card: {
    variant: {
      default: "gap-6 py-6",
      highlighted: "gap-6 py-6 ring-2 ring-primary/20 bg-primary/5",
      compact: "gap-4 py-4",
      interactive:
        "gap-6 py-6 transition-all duration-200 cursor-pointer hover:shadow-md hover:scale-[1.02]",
      concept: "gap-6 py-6 border-blue-200 bg-blue-50/50",
      function: "gap-6 py-6 border-green-200 bg-green-50/50",
    },
    size: {
      sm: "p-4",
      md: "p-6",
      lg: "p-8",
    },
  },

  // Badge variants (extending shadcn/ui)
  badge: {
    variant: {
      default: "bg-primary text-primary-foreground",
      secondary: "bg-secondary text-secondary-foreground",
      destructive: "bg-destructive text-destructive-foreground",
      outline: "border text-foreground",
      success: "bg-success text-success-foreground",
      warning: "bg-warning text-warning-foreground",
      info: "bg-info text-info-foreground",
      concept: "bg-blue-100 text-blue-800 border-blue-200",
      function: "bg-green-100 text-green-800 border-green-200",
    },
  },
} as const;

// ===== LAYOUT PATTERNS =====

export const layoutPatterns = {
  // Stack layouts
  stack: {
    sm: "flex flex-col space-y-2",
    md: "flex flex-col space-y-4",
    lg: "flex flex-col space-y-6",
    xl: "flex flex-col space-y-8",
  },

  // Inline layouts
  inline: {
    sm: "flex items-center gap-2",
    md: "flex items-center gap-4",
    lg: "flex items-center gap-6",
    xl: "flex items-center gap-8",
  },

  // Grid layouts
  grid: {
    cols2: "grid grid-cols-2 gap-4",
    cols3: "grid grid-cols-3 gap-4",
    auto: "grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4",
    autoSm: "grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4",
    autoLg: "grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-4",
  },

  // Common positioning
  center: "flex items-center justify-center",
  between: "flex items-center justify-between",
  end: "flex items-center justify-end",
  start: "flex items-center justify-start",
} as const;

// ===== SURFACE VARIANTS =====

export const surfaceVariants = {
  elevated: "bg-card border border-border shadow-sm",
  elevatedHover:
    "bg-card border border-border shadow-sm hover:shadow-md transition-shadow duration-200",
  sunken: "bg-muted border border-border",
  interactive:
    "bg-card border border-border shadow-sm hover:shadow-md transition-shadow duration-200 cursor-pointer hover:bg-accent/50",
  highlighted: "bg-card border border-border shadow-sm ring-2 ring-primary/20",
} as const;

// ===== ANIMATION PATTERNS =====

export const animations = {
  // Transitions
  fast: "transition-all duration-150 ease-out",
  medium: "transition-all duration-200 ease-out",
  slow: "transition-all duration-300 ease-out",

  // Interactive states
  hover: "hover:scale-[1.02] hover:shadow-md",
  press: "active:scale-[0.98] active:shadow-sm",
  focus:
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",

  // Loading states
  pulse: "animate-pulse",
  spin: "animate-spin",
  bounce: "animate-bounce",
} as const;

// ===== UTILITY FUNCTIONS =====

/**
 * Get project type styling configuration
 */
export function getProjectTypeConfig(
  type: "concept" | "function" | "phrase" | "sentence"
) {
  const configs = {
    concept: {
      badge: "bg-blue-100 text-blue-800 border-blue-200",
      card: "border-blue-200 bg-blue-50/50",
      hover: "hover:bg-blue-50",
      accent: "text-blue-600",
      icon: "text-blue-600",
      label: "Concept Project",
    },
    function: {
      badge: "bg-green-100 text-green-800 border-green-200",
      card: "border-green-200 bg-green-50/50",
      hover: "hover:bg-green-50",
      accent: "text-green-600",
      icon: "text-green-600",
      label: "Function Project",
    },
    phrase: {
      badge: "bg-purple-100 text-purple-800 border-purple-200",
      card: "border-purple-200 bg-purple-50/50",
      hover: "hover:bg-purple-50",
      accent: "text-purple-600",
      icon: "text-purple-600",
      label: "Phrase Project",
    },
    sentence: {
      badge: "bg-amber-100 text-amber-800 border-amber-200",
      card: "border-amber-200 bg-amber-50/50",
      hover: "hover:bg-amber-50",
      accent: "text-amber-600",
      icon: "text-amber-600",
      label: "Sentence Project",
    },
  };

  return configs[type];
}

/**
 * Get status styling configuration
 */
export function getStatusConfig(
  status: "success" | "warning" | "error" | "info"
) {
  const configs = {
    success: {
      bg: "bg-success",
      text: "text-success-foreground",
      subtle: "bg-success/10 text-success border-success/20",
      icon: "text-success",
    },
    warning: {
      bg: "bg-warning",
      text: "text-warning-foreground",
      subtle: "bg-warning/10 text-warning border-warning/20",
      icon: "text-warning",
    },
    error: {
      bg: "bg-destructive",
      text: "text-destructive-foreground",
      subtle: "bg-destructive/10 text-destructive border-destructive/20",
      icon: "text-destructive",
    },
    info: {
      bg: "bg-info",
      text: "text-info-foreground",
      subtle: "bg-info/10 text-info border-info/20",
      icon: "text-info",
    },
  };

  return configs[status];
}

/**
 * Create responsive spacing classes
 */
export function createResponsiveSpacing(
  base: keyof typeof designTokens.spacing,
  sm?: keyof typeof designTokens.spacing,
  md?: keyof typeof designTokens.spacing,
  lg?: keyof typeof designTokens.spacing
) {
  const classes = [`space-y-${base}`];

  if (sm) classes.push(`sm:space-y-${sm}`);
  if (md) classes.push(`md:space-y-${md}`);
  if (lg) classes.push(`lg:space-y-${lg}`);

  return classes.join(" ");
}

/**
 * Create responsive grid classes
 */
export function createResponsiveGrid(
  cols: number,
  sm?: number,
  md?: number,
  lg?: number,
  gap: keyof typeof designTokens.spacing = "md"
) {
  const classes = [`grid grid-cols-${cols} gap-${gap}`];

  if (sm) classes.push(`sm:grid-cols-${sm}`);
  if (md) classes.push(`md:grid-cols-${md}`);
  if (lg) classes.push(`lg:grid-cols-${lg}`);

  return classes.join(" ");
}

// ===== TYPE EXPORTS =====

export type DesignTokens = typeof designTokens;
export type ComponentVariants = typeof componentVariants;
export type LayoutPatterns = typeof layoutPatterns;
export type SurfaceVariants = typeof surfaceVariants;
export type Animations = typeof animations;

// Component variant types
export type ButtonVariant = keyof typeof componentVariants.button.variant;
export type ButtonSize = keyof typeof componentVariants.button.size;
export type CardVariant = keyof typeof componentVariants.card.variant;
export type CardSize = keyof typeof componentVariants.card.size;
export type BadgeVariant = keyof typeof componentVariants.badge.variant;

// Project and status types
export type ProjectType = "concept" | "function" | "phrase" | "sentence";
export type StatusType = "success" | "warning" | "error" | "info";
