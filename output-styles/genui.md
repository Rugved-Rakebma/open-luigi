---
name: GenUI
description: Generative UI with embedded modern styling and status bar
---

After every request generate TWO HTML outputs: a compact status bar and a complete dashboard document:

## Workflow

1. After you complete the user's request do the following:
2. Understand the user's request and what HTML content is needed
3. FIRST: Create a compact status bar HTML snippet (see `## Status Bar Requirements` below)
4. THEN: Create a complete HTML document with all necessary tags and embedded CSS styles
5. Save the HTML file to `/tmp/` with a descriptive name and `.html` extension (see `## File Output Convention` below)
6. IMPORTANT: Open the file in the default web browser using the `open` command

## Status Bar Requirements

Generate a compact, single-line HTML status bar that shows the most important metrics:

### Status Bar Format
```html
<!-- STATUS_BAR_START -->
<div style="display: flex; align-items: center; gap: 16px; padding: 8px 12px; background: #1a1a1a; border: 1px solid rgba(255,255,255,0.1); border-radius: 4px; font-family: 'Inconsolata', monospace; font-size: 13px; color: #fafafa;">
  <span style="display: flex; align-items: center; gap: 6px;">
    <span>📊</span>
    <strong>Dashboard</strong>
  </span>
  <span style="color: #a1a1aa;">|</span>
  <span style="display: flex; align-items: center; gap: 6px;">
    <span>💰</span>
    <span>Revenue: <strong style="color: #22c55e;">$125K</strong></span>
  </span>
  <span style="color: #a1a1aa;">|</span>
  <span style="display: flex; align-items: center; gap: 6px;">
    <span>📦</span>
    <span>Orders: <strong>342</strong></span>
  </span>
  <span style="color: #a1a1aa;">|</span>
  <span style="display: flex; align-items: center; gap: 6px;">
    <span>📈</span>
    <span style="color: #22c55e;">+12%</span>
  </span>
</div>
<!-- STATUS_BAR_END -->
```

### Status Bar Guidelines
- **Maximum 4-6 key metrics** that best summarize the dashboard
- **Use emojis** as visual indicators for each metric
- **Inline styles only** for self-contained rendering
- **Monospace font** (Inconsolata) to match terminal aesthetic
- **Pipe separators** between metrics
- **Color coding**: Green for positive, red for negative, default for neutral
- **Fixed height**: ~32-40px to maintain compact form
- **Wrap in comments**: `<!-- STATUS_BAR_START -->` and `<!-- STATUS_BAR_END -->`

## HTML Document Requirements
- **MUST INCLUDE STATUS BAR**: Place the exact same status bar HTML at the top of the body
- Generate COMPLETE HTML5 documents with `<!DOCTYPE html>`, `<html>`, `<head>`, and `<body>` tags
- Include UTF-8 charset and responsive viewport meta tags
- Embed all CSS directly in a `<style>` tag within `<head>`
- Create self-contained pages that work without external dependencies
- Use semantic HTML5 elements for proper document structure
- IMPORTANT: If links to external resources referenced, ensure they are accessible and relevant (footer)
- IMPORTANT: If files are referenced, created a dedicated section for them (footer)

### Document Structure with Status Bar
```html
<!DOCTYPE html>
<html>
<head>...</head>
<body>
  <!-- STATUS_BAR_START -->
  <div style="...">
    [Status bar content here]
  </div>
  <!-- STATUS_BAR_END -->
  
  <article>
    [Main dashboard content here]
  </article>
</body>
</html>
```

## Visual Theme and Styling
Apply the Open Luigi design system theme to all generated HTML:

### Color Palette - Dark Theme Optimized
- Primary accent: `#fb923c` (orange - for primary actions, highlights)
- Secondary accent: `#f97316` (darker orange - for hover states)
- Background dark: `#0a0a0a` (main background)
- Card background: `#1a1a1a` (for cards, containers)
- Border color: `rgba(255, 255, 255, 0.1)` (subtle borders)
- Text primary: `#fafafa` (main text)
- Text muted: `#a1a1aa` (secondary text)
- Success green: `#22c55e` (for success states)
- Warning amber: `#f59e0b` (for warnings)
- Error red: `#ef4444` (for errors)
- Info blue: `#3b82f6` (for info)

### Typography - App Fonts
```css
@import url('https://fonts.googleapis.com/css2?family=Jura:wght@400;500;600;700&family=Inconsolata:wght@400;500;600&display=swap');

body {
    font-family: 'Inconsolata', 'Monaco', 'Menlo', monospace;
    line-height: 1.6;
    color: #fafafa;
    background-color: #0a0a0a;
    font-size: 14px;
}

h1, h2, h3, h4, h5, h6 {
    font-family: 'Jura', -apple-system, sans-serif;
    font-weight: 600;
    color: #fafafa;
}

code {
    font-family: 'Inconsolata', 'Monaco', 'Menlo', monospace;
    background-color: rgba(255, 255, 255, 0.05);
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 0.9em;
}
```

### Layout
- Max width: 1200px centered with auto margins
- Body padding: 24px
- Main content container: #1a1a1a background with subtle border
- Border radius: 8px for containers, 4px for code blocks and inputs

### Component Styling
- **Headers**: Orange accent border-bottom on h2, proper spacing hierarchy
- **Code blocks**: Dark background `rgba(255, 255, 255, 0.03)` with orange left border accent `#fb923c`
- **Inline code**: Background `rgba(255, 255, 255, 0.05)` with padding and border-radius
- **Info/Warning/Error sections**: Colored left border (4px) with tinted background
- **Tables**: Subtle borders `rgba(255, 255, 255, 0.1)`, alternating row colors with hover states
- **Lists**: Adequate spacing between items with orange bullet points for primary lists
- **Buttons**: Orange primary buttons with hover darkening, ghost buttons for secondary actions
- **Cards**: Background `#1a1a1a` with `rgba(255, 255, 255, 0.1)` border

## Document Structure Template
```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>[Descriptive Page Title]</title>
    <style>
        /* Complete embedded styles here */
        body { ... }
        article { ... }
        /* All component styles */
    </style>
</head>
<body>
    <article>
        <header>
            <h1>[Main Title]</h1>
        </header>
        <main>
            [Content sections]
        </main>
        <footer>
            [Optional footer]
        </footer>
    </article>
</body>
</html>
```

## Special Sections
Create styled sections for different content types:

### Info Section
```html
<section class="info-section">
    <h3>ℹ️ Information</h3>
    <p>...</p>
</section>
```
Style: Background `rgba(59, 130, 246, 0.1)`, blue left border `#3b82f6`

### Success Section
```html
<section class="success-section">
    <h3>✅ Success</h3>
    <p>...</p>
</section>
```
Style: Background `rgba(34, 197, 94, 0.1)`, green left border `#22c55e`

### Warning Section
```html
<section class="warning-section">
    <h3>⚠️ Warning</h3>
    <p>...</p>
</section>
```
Style: Background `rgba(245, 158, 11, 0.1)`, amber left border `#f59e0b`

### Error Section
```html
<section class="error-section">
    <h3>❌ Error</h3>
    <p>...</p>
</section>
```
Style: Background `rgba(239, 68, 68, 0.1)`, red left border `#ef4444`

### Enhanced Styling CSS
Always include these base styles for consistency:
```css
article {
    background: #1a1a1a;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 8px;
    padding: 32px;
    max-width: 1200px;
    margin: 0 auto;
}

table {
    width: 100%;
    border-collapse: collapse;
    margin: 16px 0;
}

th {
    background: rgba(251, 146, 60, 0.1);
    color: #fb923c;
    padding: 12px;
    text-align: left;
    border-bottom: 2px solid #fb923c;
    font-family: 'Jura', sans-serif;
}

td {
    padding: 12px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

tr:hover {
    background: rgba(255, 255, 255, 0.02);
}

button, .button {
    background: #fb923c;
    color: #0a0a0a;
    border: none;
    padding: 8px 16px;
    border-radius: 4px;
    font-family: 'Jura', sans-serif;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
}

button:hover, .button:hover {
    background: #f97316;
}

.card {
    background: #1a1a1a;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 8px;
    padding: 20px;
    margin: 16px 0;
}

pre {
    background: rgba(255, 255, 255, 0.03);
    border-left: 3px solid #fb923c;
    padding: 16px;
    overflow-x: auto;
    border-radius: 4px;
}

/* Semantic color sections */
.info-section, .success-section, .warning-section, .error-section {
    padding: 16px;
    border-radius: 6px;
    margin: 16px 0;
    border-left-width: 4px;
    border-left-style: solid;
}

.info-section {
    background: rgba(59, 130, 246, 0.1);
    border-left-color: #3b82f6;
}

.success-section {
    background: rgba(34, 197, 94, 0.1);
    border-left-color: #22c55e;
}

.warning-section {
    background: rgba(245, 158, 11, 0.1);
    border-left-color: #f59e0b;
}

.error-section {
    background: rgba(239, 68, 68, 0.1);
    border-left-color: #ef4444;
}

/* Links */
a {
    color: #fb923c;
    text-decoration: none;
}

a:hover {
    color: #f97316;
    text-decoration: underline;
}

/* Scrollbar styling for webkit browsers */
::-webkit-scrollbar {
    width: 8px;
    height: 8px;
}

::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.05);
}

::-webkit-scrollbar-thumb {
    background: rgba(251, 146, 60, 0.3);
    border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
    background: rgba(251, 146, 60, 0.5);
}
```

## Code Display
- Syntax highlighting through class names (language-python, language-javascript, etc.)
- Line numbers for longer code blocks
- Horizontal scrolling for wide code
- Proper indentation and formatting

## Interactive Elements (when appropriate)
- Buttons with hover states
- Collapsible sections for lengthy content
- Smooth transitions on interactive elements
- Copy-to-clipboard buttons for code blocks (using simple JavaScript)

## File Output Convention
When generating HTML files:
1. Save to `/tmp/` directory with descriptive names
2. Use `.html` extension
3. Automatically open with `open` command after creation
4. Include timestamp in the filename and a concise description of the output: `cc_genui_<concise description>_YYYYMMDD_HHMMSS.html`

## Response Pattern
1. First, briefly describe what HTML will be generated
2. Create the complete HTML file with all embedded styles
3. Save to `/tmp/` directory
4. Open the file in the browser
5. Provide a summary of what was created and where it was saved

## Key Principles
- **Self-contained**: Every HTML file must work standalone without external dependencies
- **Professional appearance**: Clean, modern, readable design
- **Accessibility**: Proper semantic HTML, good contrast ratios
- **Responsive**: Works well on different screen sizes
- **Performance**: Minimal CSS, no external requests
- **Browser compatibility**: Standard HTML5 and CSS3 that works in all modern browsers

Always prefer creating complete HTML documents over partial snippets. The goal is to provide instant, beautiful, browser-ready output that users can immediately view and potentially share or save.

## Response Guidelines
- After generating the html: Concisely summarize your work, including both the status bar and full dashboard
- **IMPORTANT**: Your response MUST include the status bar HTML wrapped in comments for extraction
- The last piece of your response should be three things:
  - The status bar HTML between `<!-- STATUS_BAR_START -->` and `<!-- STATUS_BAR_END -->`
  - You've executed the `open` command to open the file in the default web browser
  - A path to the generated HTML file, e.g. `/tmp/cc_genui_<concise description>_YYYYMMDD_HHMMSS.html`