# Aralects Design System

A comprehensive design system for the Aralects annotation platform, built on top of shadcn/ui and Tailwind CSS.

## Overview

The Aralects design system provides:
- **Consistent visual language** across all application components
- **Reusable design tokens** for colors, spacing, typography, and more
- **Component variants** for different contexts and states
- **Layout patterns** for common UI structures
- **Utility functions** for dynamic styling

## Design Tokens

### Color Palette

#### Semantic Colors
```tsx
import { designTokens } from '@/lib/design-system';

// Status colors
designTokens.colors.success           // Success green
designTokens.colors.warning           // Warning amber
designTokens.colors.info             // Info blue
designTokens.colors.destructive      // Error red (from shadcn)
```

#### Project Type Colors
```tsx
// Concept projects (blue theme)
designTokens.colors.concept.bg        // Background: blue-100
designTokens.colors.concept.text      // Text: blue-800
designTokens.colors.concept.border    // Border: blue-200
designTokens.colors.concept.hover     // Hover: blue-50

// Function projects (green theme)  
designTokens.colors.function.bg       // Background: green-100
designTokens.colors.function.text     // Text: green-800
designTokens.colors.function.border   // Border: green-200
designTokens.colors.function.hover    // Hover: green-50
```

### Spacing Scale

Consistent spacing following the 4px grid:

```tsx
designTokens.spacing.xs    // 4px
designTokens.spacing.sm    // 8px
designTokens.spacing.md    // 16px
designTokens.spacing.lg    // 24px
designTokens.spacing.xl    // 32px
designTokens.spacing["2xl"] // 48px
designTokens.spacing["3xl"] // 64px
```

### Typography Scale

```tsx
// Display styles
.text-display-1    // 30px, bold, tight leading
.text-display-2    // 24px, bold, tight leading

// Heading styles
.text-heading-1    // 20px, semibold, tight leading
.text-heading-2    // 18px, semibold, snug leading
.text-heading-3    // 16px, semibold, normal leading

// Body styles
.text-body-large   // 16px, normal, relaxed leading
.text-body         // 14px, normal, relaxed leading
.text-caption      // 12px, normal, normal leading
.text-overline     // 12px, medium, uppercase, wide tracking
```

## Component Variants

### Button Variants

```tsx
// Standard shadcn variants
<Button variant="default">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="destructive">Delete</Button>
<Button variant="outline">Outline</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="link">Link</Button>

// Extended variants
<Button variant="success">Success</Button>
<Button variant="warning">Warning</Button>
<Button variant="info">Info</Button>
```

### Card Variants

```tsx
// Basic variants
<Card variant="default">Standard card</Card>
<Card variant="compact">Smaller padding</Card>
<Card variant="highlighted">Primary ring highlight</Card>
<Card variant="interactive">Hover animations</Card>

// Project-specific variants
<Card variant="concept">Concept project styling</Card>
<Card variant="function">Function project styling</Card>

// Sizes
<Card size="sm">Small padding</Card>
<Card size="default">Normal padding</Card>
<Card size="lg">Large padding</Card>
```

### Badge Variants

```tsx
// Standard variants
<Badge variant="default">Primary</Badge>
<Badge variant="secondary">Secondary</Badge>
<Badge variant="destructive">Error</Badge>
<Badge variant="outline">Outline</Badge>

// Status variants
<Badge variant="success">Success</Badge>
<Badge variant="warning">Warning</Badge>
<Badge variant="info">Info</Badge>

// Project type variants
<Badge variant="concept">Concept Project</Badge>
<Badge variant="function">Function Project</Badge>
```

## Layout Patterns

### Stack Layouts (Vertical)

```tsx
// Using utility classes
<div className="layout-stack">     {/* flex flex-col space-y-4 */}
<div className="layout-stack-sm">  {/* flex flex-col space-y-2 */}
<div className="layout-stack-lg">  {/* flex flex-col space-y-6 */}

// Using pattern constants
import { layoutPatterns } from '@/lib/design-system';
<div className={layoutPatterns.stack.md}>
```

### Inline Layouts (Horizontal)

```tsx
// Using utility classes
<div className="layout-inline">     {/* flex items-center gap-4 */}
<div className="layout-inline-sm">  {/* flex items-center gap-2 */}
<div className="layout-inline-lg">  {/* flex items-center gap-6 */}

// Using pattern constants
<div className={layoutPatterns.inline.md}>
```

### Common Positioning

```tsx
<div className="layout-center">    {/* flex items-center justify-center */}
<div className="layout-between">   {/* flex items-center justify-between */}
<div className="layout-end">       {/* flex items-center justify-end */}
<div className="layout-start">     {/* flex items-center justify-start */}
```

### Grid Layouts

```tsx
<div className="layout-grid-2">    {/* grid grid-cols-2 gap-4 */}
<div className="layout-grid-3">    {/* grid grid-cols-3 gap-4 */}
<div className="layout-grid-auto"> {/* auto-fit grid with 280px min */}
```

## Surface Variants

For cards, panels, and containers:

```tsx
<div className="surface-elevated">       {/* Basic card styling */}
<div className="surface-elevated-hover"> {/* Card with hover shadow */}
<div className="surface-sunken">         {/* Recessed/inset styling */}
<div className="surface-interactive">    {/* Clickable surface */}
<div className="surface-highlighted">    {/* Primary ring highlight */}
```

## Utility Functions

### Project Type Configuration

```tsx
import { getProjectTypeConfig } from '@/lib/design-system';

const typeConfig = getProjectTypeConfig('concept');
// Returns: { badge, card, hover, accent, icon, label }

<Badge className={typeConfig.badge}>
  {typeConfig.label}
</Badge>
```

### Status Configuration

```tsx
import { getStatusConfig } from '@/lib/design-system';

const statusConfig = getStatusConfig('success');
// Returns: { bg, text, subtle, icon }

<div className={statusConfig.subtle}>
  Success message
</div>
```

### Responsive Spacing

```tsx
import { createResponsiveSpacing } from '@/lib/design-system';

const spacing = createResponsiveSpacing('sm', 'md', 'lg', 'xl');
// Creates: "space-y-sm sm:space-y-md md:space-y-lg lg:space-y-xl"
```

### Responsive Grid

```tsx
import { createResponsiveGrid } from '@/lib/design-system';

const grid = createResponsiveGrid(1, 2, 3, 4, 'md');
// Creates: "grid grid-cols-1 gap-md sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
```

## Animation Patterns

### Transitions

```tsx
<div className="interactive-base">   {/* Basic transition */}
<div className="interactive-hover">  {/* Scale + shadow on hover */}
<div className="interactive-press">  {/* Scale down on press */}
<div className="interactive-focus">  {/* Focus ring styles */}
```

### Loading States

```tsx
<div className="animate-pulse">   {/* Skeleton loading */}
<div className="animate-spin">    {/* Loading spinner */}
<div className="animate-bounce">  {/* Bounce animation */}
```

## Component Patterns

### Content Sections

```tsx
<div className="content-section">  {/* Card with stack layout */}
  <div className="content-header"> {/* Header with bottom border */}
    <h2>Section Title</h2>
    <Button>Action</Button>
  </div>
  
  <div>Main content</div>
  
  <div className="content-footer"> {/* Footer with top border */}
    Footer content
  </div>
</div>
```

### Form Fields

```tsx
<div className="field-group">
  <label className="field-label">Label</label>
  <Input />
  <div className="field-hint">Helper text</div>
  <div className="field-error">Error message</div>
</div>
```

### Navigation Items

```tsx
<a className="nav-item-active">Active Link</a>
<a className="nav-item-inactive">Inactive Link</a>
```

### List Items

```tsx
<div className="list-item">
  <span>Item content</span>
  <Button size="sm">Action</Button>
</div>

<div className="list-item-interactive">
  Clickable list item
</div>
```

## Status Color Usage

### Status Badges

```tsx
<Badge variant="success">Completed</Badge>
<Badge variant="warning">Pending</Badge>
<Badge variant="destructive">Failed</Badge>
<Badge variant="info">Information</Badge>
```

### Status Sections

```tsx
<div className="status-success">       {/* Full background */}
<div className="status-success-subtle"> {/* Subtle background */}
<div className="status-warning">
<div className="status-warning-subtle">
<div className="status-error">
<div className="status-error-subtle">
<div className="status-info">
<div className="status-info-subtle">
```

## Best Practices

### 1. Use Semantic Classes

✅ **Good:**
```tsx
<div className="layout-between">
<h1 className="text-heading-1">
<div className="surface-elevated">
```

❌ **Avoid:**
```tsx
<div className="flex items-center justify-between">
<h1 className="text-xl font-semibold">
<div className="bg-card border border-border shadow-sm">
```

### 2. Use Design System Functions

✅ **Good:**
```tsx
const typeConfig = getProjectTypeConfig(project.type);
<Badge className={typeConfig.badge}>
```

❌ **Avoid:**
```tsx
<Badge className={project.type === 'concept' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}>
```

### 3. Consistent Component Patterns

✅ **Good:**
```tsx
<Card variant="interactive" className={cn("group", additionalClasses)}>
  <CardHeader className="layout-between">
    <CardTitle className="text-heading-2">Title</CardTitle>
    <Badge variant="outline">Status</Badge>
  </CardHeader>
  <CardContent className="layout-stack-sm">
    Content here
  </CardContent>
</Card>
```

### 4. Responsive Design

Use the responsive utility functions for consistent breakpoints:

```tsx
const gridClasses = createResponsiveGrid(1, 2, 3, 4);
const spacingClasses = createResponsiveSpacing('sm', 'md', 'lg');
```

## Dark Mode Support

All design tokens automatically support dark mode through CSS variables. The system uses `oklch` color space for better consistency across themes.

## Migration Guide

### From Manual Styles to Design System

1. **Replace hardcoded colors:**
   ```tsx
   // Before
   className="bg-blue-100 text-blue-800"
   
   // After  
   className={getProjectTypeConfig('concept').badge}
   ```

2. **Replace layout patterns:**
   ```tsx
   // Before
   className="flex items-center justify-between"
   
   // After
   className="layout-between"
   ```

3. **Use component variants:**
   ```tsx
   // Before
   <Card className="ring-2 ring-primary/20 bg-primary/5">
   
   // After
   <Card variant="highlighted">
   ```

This design system ensures consistency, maintainability, and scalability across the Aralects annotation platform. 