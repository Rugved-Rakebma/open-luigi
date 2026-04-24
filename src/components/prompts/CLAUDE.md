# Prompts Components

This directory contains components for prompt management and dashboard preview functionality.

## Components

### WorkflowComponentsModal (`WorkflowComponentsModal.tsx`)

**Purpose**: Modal for managing extracted workflow components from conversations.

**Features**:
- Display extracted prompt with workflow metadata in enhanced card layout
- Show detected resources from tool executions
- Save prompt with variable definitions using integrated Save button
- Direct file path references without complex resource lifecycle
- Refined visual hierarchy with improved spacing and badge styling

**Props**:
- `isOpen: boolean` - Controls modal visibility
- `onClose: () => void` - Close handler
- `generatedPrompt: GeneratedPrompt | null` - Extracted workflow data
- `deskId: string` - Current desk context
- `conversationId?: number` - Source conversation
- `onSavePrompt: (prompt) => Promise<void>` - Save prompt handler

### PromptEditorModal (`PromptEditorModal.tsx`)

**Purpose**: Modal component for creating and editing prompt templates.

**Features**:
- Automatic {variable} detection from prompt content (single-brace syntax)
- Variable parameter editing (name, description, defaultValue, required)
- Real-time variable updates as user types
- Support for create, edit, and preview modes

**Props**:
- `isOpen: boolean` - Controls modal visibility
- `onClose: () => void` - Called when modal should close
- `onSave: (prompt) => Promise<void>` - Called when user saves the prompt
- `initialData?: object` - Initial form data for edit/preview modes
- `mode?: 'create' | 'edit' | 'preview'` - Modal behavior mode
- `title?: string` - Custom modal title
- `saveButtonText?: string` - Custom save button text
- `conversationId?: number` - Source conversation for workflow extraction
