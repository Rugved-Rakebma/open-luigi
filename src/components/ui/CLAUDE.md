# UI Components

## Purpose
Complete UI component library built on shadcn/ui with Radix UI primitives, providing consistent design and accessibility across the application.

## Component Architecture

### Base Components

#### Button (`button.tsx`)
Primary action component with multiple variants and sizes for different use cases. Uses Class Variance Authority for type-safe variant management and semantic color tokens for theme integration.

#### Card (`card.tsx`)
Container component system including Card, CardHeader, CardContent, CardTitle, CardDescription, and CardFooter. Provides consistent borders and spacing for grouped content display.

#### Dialog (`dialog.tsx`)
Modal overlay system built on Radix UI primitives. Includes complete dialog composition with trigger, content, header, footer, and close components. Features backdrop management and focus trapping.

#### Confirmation Dialog (`confirmation-dialog.tsx`)
Specialized dialog component for user confirmation workflows. Provides consistent confirmation UI with configurable title, description, and action buttons. Used for destructive actions like server deletion.

### Form Controls

#### Input Components
- **Input** (`input.tsx`): Text input with focus states and validation support
- **Label** (`label.tsx`): Form labels with accessibility integration and variant system for different styling contexts
- **Textarea** (`textarea.tsx`): Multi-line text input with consistent styling

##### Label Component Variants
The Label component supports different visual presentations through a variant system:

**Variant Options**:
- **`default`**: Standard form label styling with medium font weight (`text-sm font-medium`)
- **`field`**: Form field styling with uppercase, lighter weight, and increased tracking (`text-xs font-normal text-muted-foreground/80 uppercase tracking-wider`)

**Usage**:
- Use `default` variant for primary form labels and dialog titles
- Use `field` variant for form field labels requiring subtle, uppercase styling
- Variant prop is optional and defaults to `default` when not specified

#### Selection Components
- **Select** (`select.tsx`): Complete dropdown system with trigger, content, items, values, groups, labels, separators, and scroll controls
- **Switch** (`switch.tsx`): Custom toggle component with size variants and accessibility attributes
- **Dropdown Menu** (`dropdown-menu.tsx`): Comprehensive menu system with items, separators, groups, sub-menus, radio groups, checkbox items, and keyboard shortcuts

### Layout Components

#### Navigation and Organization
- **Tabs** (`tabs.tsx`): Context-based tab management with proper state handling
- **ScrollArea** (`scroll-area.tsx`): Custom scrollable areas with styled scrollbars
- **Tooltip** (`tooltip.tsx`): Radix-based tooltip system with intelligent positioning
- **StandardModal** (`StandardModal.tsx`): Reusable modal template with consistent header, content, and footer sections. Supports predefined sizes (sm, md, lg, xl, full) and provides structured layout for complex modals

### Status and Feedback Components

#### Indicators
- **Badge** (`badge.tsx`): Status indicators with variant system for different states
- **Toast** (`toast.tsx`): Advanced notification system with animations and auto-dismiss functionality
- **Alert** (`alert.tsx`): Inline alert messages with Alert and AlertDescription components for contextual feedback

### Custom Application Components

#### Error Handling System
- **ChatErrorBanner** (`ChatErrorBanner.tsx`): Contextual error display for chat interface with action buttons and error type handling
- **InlineError** (`InlineError.tsx`): Form validation error display with consistent styling. Exports both InlineError and FieldError components for different validation contexts
- **ErrorToast** (`ErrorToast.tsx`): Specialized error notifications with severity levels and user actions

#### Interactive Components
- **EditableTitle** (`EditableTitle.tsx`): Inline editing component with multiple size options and save/cancel behavior
- **MagicButton** (`MagicButton.tsx`): AI operation trigger button with loading states and yellow accent color on hover/active. Shows sparkle icon by default, spinner when loading
- **AppLogo** (`app-logo.tsx`): SVG logo component with customizable dimensions and color. Provides brand identity across the application
- **InfoLink** (`InfoLink.tsx`): External link button with info icon. Opens URLs in external browser via Tauri command. Supports size variants (sm, md, lg) and hover states
- **LogoImage** (`LogoImage.tsx`): 2-tier fallback logo display with BrandFetch CDN integration. Falls back from BrandFetch domain → initials. Accepts brandFetch domain, server name, size (Tailwind units), and className props
- **LoadingScreen** (`LoadingScreen.tsx`): Generic loading placeholder with animated logo watermark at 50% opacity. Supports three variants (fullscreen, container, inline) with customizable logo size, opacity, and text display. Includes accessibility features with proper ARIA attributes and respects user motion preferences. Provides delayed text fade-in to prevent flash on quick loads

### Testing Coverage
- **Button.test.tsx**: Comprehensive component testing including user interactions, accessibility, and variant behavior

## Styling Architecture

### Design System
Components integrate with a unified design system using CSS custom properties for dynamic theming. The system supports light and dark themes with automatic adaptation based on user preferences and desk contexts.

### Theme Integration
- **Dynamic Colors**: Automatic adaptation to theme changes
- **Semantic Tokens**: Consistent color meaning across components
- **Desk-Aware Styling**: Background colors adapt to active desk context
- **Hover States**: Unified interaction feedback patterns

### Variant Management
All components use Class Variance Authority for type-safe variant handling, ensuring consistent component APIs and preventing style conflicts.

## Integration Patterns

### Accessibility Standards
- **Keyboard Navigation**: Full keyboard support with proper tab sequences
- **Screen Reader Support**: ARIA labels and semantic HTML structure
- **Focus Management**: Visible indicators and logical focus flow
- **Radix Primitives**: Built-in accessibility from underlying components

### Error Handling Integration
- **Field-Level Validation**: InlineError for immediate form feedback
- **Context-Level Errors**: ChatErrorBanner for conversation-specific issues
- **Application-Level Notifications**: ErrorToast for global error communication

### Component Composition
- **Proper TypeScript Interfaces**: Type safety for all component props
- **Ref Forwarding**: DOM access for parent components
- **Consistent Naming**: Predictable prop and component naming patterns

## Utility Integration

### Class Name Management
Components use the `cn()` utility for proper className merging and conflict resolution, ensuring styles compose correctly.

### Component Guidelines
- **Type Safety**: Full TypeScript coverage with proper interface definitions
- **Accessibility First**: WCAG compliance through Radix primitives and proper ARIA usage
- **Theme Consistency**: Automatic adaptation to application theme system
- **Performance**: Efficient rendering with proper React patterns

## Dependencies

### Core Framework
- **Radix UI**: Accessible primitive components
- **Class Variance Authority**: Type-safe variant management
- **Tailwind CSS**: Utility-first styling framework
- **Framer Motion**: Animation and micro-interactions

### Internal Integration
- **Utility Functions**: Custom utilities for styling and class management
- **Theme System**: CSS custom properties and design tokens
- **Error Context**: Integration with application error handling