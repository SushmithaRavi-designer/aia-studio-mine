# TerraPilot VS Code-Style Interface Redesign

## Overview

The TerraPilot application has been redesigned with a professional VS Code-inspired layout, featuring three main areas:

```
┌─────────────────────────────────────────────────────────────────┐
│ EXPLORER │                                      │ PROMPT PANEL  │
│ • Shapes │        MAIN WORKSPACE                │               │
│ • Library│        (Dynamic Content)             │ • Design      │
│ • Compare│                                      │ • Generate    │
│          │                                      │ • Edit        │
│          │                                      │               │
└─────────────────────────────────────────────────────────────────┘
```

## Layout Components

### LEFT SIDEBAR - Shape Explorer

The left sidebar contains three tabbed views for managing shapes and options:

#### 1. **Explorer Tab** (Default)
- **Shape Folders**: Expandable/collapsible folders for each shape type
  - L-Shape
  - H-Shape
  - I-Shape
  - U-Shape
  - Rectangle
  - Courtyard
  - Tower + Podium
  - Custom Shapes

- **Features for each shape folder**:
  - Toggle expand/collapse with arrow icon
  - Shows count of stored options
  - Lists all generated options for that shape type
  - Displays small preview thumbnail (80×60px) for each option
  - Shows option ID and optimization score
  - Shows constraint status (✓ Pass / ✗ Fail)
  - Click to select option
  - Double-click to open in viewer
  - Right-click context menu for more actions

#### 2. **Optimization Library Tab**
- View all generated options across all shape types
- Options are grouped by shape type and sorted by score (highest first)
- Filter controls:
  - **All**: Show all options
  - **Valid Only**: Show only options that passed constraints
  - **Top 10**: Show the 10 highest-scoring options
- Search box to find options by ID
- Same selection and interaction features as Explorer

#### 3. **Compare Tab**
- Dynamically populated when you select multiple options for comparison
- Shows empty state message until options are selected
- **Comparison view includes**:
  - Metrics table comparing key parameters across selected options
  - Comparison cards side-by-side (max ~4 visible depending on width)
  - Clear All button to reset comparison
  - Selection counter showing how many options are compared

- **Metrics displayed**:
  - Optimization Score
  - Height (m)
  - Floors
  - FAR (Floor Area Ratio)
  - Daylight %
  - Open Space %
  - Road Access
  - Tree Avoidance
  - Constraint Status

- **Card interactions**:
  - Geometry thumbnail for quick visual reference
  - Score and constraint status
  - "View in Editor" button to open option in main viewer
  - Remove button (×) to remove from comparison

### CENTER WORKSPACE

The center area is dynamic and changes based on the current application stage:

#### **Site Setup Stage**
- Location input and boundary drawing interface
- Map view for site visualization
- Boundary confirmation controls

#### **Design Requirements Stage**
- Requirements input form
- Building type, shape preferences
- Parametric controls (floors, height, FAR, density, green space)
- Design prompt input

#### **Shape Generation Stage**
- Real-time optimization visualization
- Animation showing candidate positions
- Best-4 options display
- Generation progress feedback

#### **Edit & Manipulation Stage**
- 3D geometry viewer with Two.js
- Edit toolbar with geometry manipulation tools
- Real-time geometry updates
- Constraint violation highlighting

#### **Compare Viewer Stage**
- Side-by-side comparison of selected options
- Synchronized 3D viewers
- Metric comparisons
- Design decision support

### RIGHT SIDEBAR - Prompt Panel

Fixed panel on the right side with three operating modes:

#### **Design Mode**
- **Building Type**: Dropdown selector
  - Mixed Use
  - Residential
  - Commercial
  - Office
- **Shape Type**: Preferred shape constraint
- **Parametric Controls**:
  - Floors (number input)
  - Height in meters (number input)
  - FAR - Floor Area Ratio (number input)
  - Density slider (0-1.0)
  - Green Space % (0-100%)

#### **Generate Mode**
- **Generation Prompt**: Text area for natural language generation instructions
- **Generate Options Button**: Triggers optimization with current settings
- **Generation History**: List of recent generation prompts (can be reused)

#### **Edit Mode**
- **Edit Prompt**: Text area for editing instructions
- **Apply Changes Button**: Applies manipulation to selected design
- **Edit History**: List of recent edits (can be reused)

## Architecture

### File Structure

```
frontend/
├── index.html                          # Main HTML (updated with new layout)
├── style-vscode.css                    # New VS Code-style theming
├── style.css                           # Legacy styles (kept for compatibility)
├── app.js                              # Main application logic
├── viewer.js                           # Three.js 3D viewer
├── components/
│   ├── VSCodeLayout.js                 # Main layout component
│   ├── ShapeExplorer.js                # Left sidebar - shapes & options
│   ├── PromptPanel.js                  # Right sidebar - prompts & controls
│   ├── app-layout.js                   # Layout initialization & management
│   └── [existing components...]
```

### Component Hierarchy

```
VSCodeLayout
├── Left Sidebar (vscode-sidebar-left)
│   ├── Sidebar Tabs
│   ├── Tab Panel: Explorer
│   │   └── ShapeExplorer
│   ├── Tab Panel: Library
│   │   └── OptimizationLibrary
│   └── Tab Panel: Compare
│       └── CompareTab
├── Main Workspace (vscode-main)
│   ├── Workspace Tabs
│   └── Workspace Content (dynamic)
└── Right Sidebar (vscode-sidebar-right)
    └── PromptPanel
        ├── Mode Tabs (Design/Generate/Edit)
        └── Mode-specific content
```

## Color Scheme (VS Code Dark)

| Element | Color | Usage |
|---------|-------|-------|
| Background Primary | `#1e1e1e` | Main background |
| Background Secondary | `#252526` | Sidebars, panels |
| Background Tertiary | `#2d2d30` | Input backgrounds |
| Border | `#3e3e42` | Lines, borders |
| Text Primary | `#cccccc` | Main text |
| Text Secondary | `#858585` | Muted text, labels |
| Accent | `#0e639c` | Active states |
| Accent Bright | `#007acc` | Highlights, buttons |
| Success | `#4ec9b0` | Valid/passed states |
| Warning | `#dcdcaa` | Warnings |
| Error | `#f48771` | Invalid/failed states |

## CSS Classes Reference

### Layout Classes
- `.vscode-layout` - Main container
- `.vscode-sidebar` - Sidebar container
- `.vscode-sidebar-left` - Left sidebar
- `.vscode-sidebar-right` - Right sidebar
- `.vscode-main` - Main workspace area
- `.workspace-tabs` - Workspace tab bar
- `.workspace-content` - Dynamic content area

### Explorer Classes
- `.shape-explorer` - Explorer container
- `.shape-folder` - Shape type folder
- `.shape-folder.expanded` - Expanded folder
- `.option-card` - Individual option card
- `.option-card.selected` - Selected option
- `.option-thumbnail` - Option preview SVG

### Prompt Panel Classes
- `.prompt-panel` - Panel container
- `.mode-tabs` - Tab switcher
- `.mode-panel` - Mode-specific content
- `.mode-panel.active` - Active mode
- `.form-group` - Form field group
- `.control-input` - Input element
- `.prompt-input` - Textarea input
- `.primary-btn` - Action button

## JavaScript API

### Initialization

```javascript
import { initializeVSCodeLayout } from "./components/app-layout.js";

// Initialize layout with app state
const layout = initializeVSCodeLayout(state);
```

### Adding Workspace Tabs

```javascript
import { addWorkspaceTab } from "./components/app-layout.js";

// Add a tab for a stage
addWorkspaceTab("site_setup", "Site Setup", false);
addWorkspaceTab("optimization_results", "Options", true); // Set active
```

### Updating Content

```javascript
import { updateWorkspaceContent } from "./components/VSCodeLayout.js";

// Update main workspace with new content
const viewer = createViewer(); // Your viewer element
updateWorkspaceContent(viewer);
```

### Refresh All Panels

```javascript
import { refreshLayout } from "./components/app-layout.js";

// Refresh explorer, library, and compare tabs with new state
refreshLayout(state);
```

### Update Compare Tab

```javascript
import { updateCompareTab } from "./components/app-layout.js";

// Update compare tab when selections change
updateCompareTab(state);
```

## Event System

The layout uses custom events for component communication:

### Dispatched Events

```javascript
// Option selected in explorer
window.dispatchEvent(new CustomEvent("option-selected", {
  detail: { optionId: "opt_001" }
}));

// Open option in viewer
window.dispatchEvent(new CustomEvent("option-open-viewer", {
  detail: { optionId: "opt_001" }
}));

// Add to compare
window.dispatchEvent(new CustomEvent("option-add-compare", {
  detail: { optionId: "opt_001" }
}));

// Remove from compare
window.dispatchEvent(new CustomEvent("compare-remove", {
  detail: { optionId: "opt_001" }
}));

// Generate options
window.dispatchEvent(new CustomEvent("generate-options", {
  detail: { prompt: "Create tall modern tower..." }
}));

// Apply edit
window.dispatchEvent(new CustomEvent("apply-edit", {
  detail: { prompt: "Reduce height by 10 meters..." }
}));

// Stage change
window.dispatchEvent(new CustomEvent("stage-changed", {
  detail: { stage: "optimization_results" }
}));
```

### Listening to Events

```javascript
window.addEventListener("option-selected", (e) => {
  const { optionId } = e.detail;
  console.log("Selected:", optionId);
});
```

## Integration with Existing Code

The new layout is designed to work alongside existing components:

1. **Backward Compatibility**: Old CSS variables and classes are preserved in `style.css`
2. **Event-Driven**: Components communicate via custom events
3. **State Management**: The existing state object works with the new layout
4. **Viewer Integration**: Three.js viewer (`viewer.js`) works unchanged

### Steps to Integrate

1. Update `app.js` to use `initializeVSCodeLayout()` instead of old layout
2. Replace stage rendering functions to use `updateWorkspaceContent()`
3. Connect stage transitions to `addWorkspaceTab()` and `setActiveWorkspaceTab()`
4. Listen to layout events and update app state accordingly
5. Call `refreshLayout()` when state changes significantly

## Responsive Design

The layout is responsive and adapts to different screen sizes:

- **Desktop** (>1400px): Full 3-column layout
- **Laptop** (1024-1400px): Optimized column widths
- **Tablet** (768-1024px): Responsive adjustments
- **Mobile** (<768px): Right sidebar hidden, left sidebar collapses

## Performance Considerations

- Lazy-load option cards when folders expand
- Virtual scrolling for large lists (optional enhancement)
- SVG thumbnails are generated on-demand
- Event delegation for option card interactions
- CSS Grid for efficient layout reflow

## Customization

### Changing Colors
Edit `style-vscode.css` `:root` CSS variables to customize the color scheme.

### Adjusting Sidebar Width
Modify the grid template columns in `.vscode-layout`:
```css
.vscode-layout {
  grid-template-columns: 350px 1fr 380px; /* Wider sidebars */
}
```

### Hiding Sidebars Programmatically
```javascript
import { toggleSidebar } from "./components/app-layout.js";

toggleSidebar("left", false);  // Hide left sidebar
toggleSidebar("right", false); // Hide right sidebar
toggleSidebar("left", true);   // Show left sidebar
```

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

Requires ES6 module support and CSS Grid.

## Future Enhancements

- [ ] Keyboard shortcuts for sidebar navigation
- [ ] Drag-and-drop reordering of comparison options
- [ ] Export comparison as PDF
- [ ] Dark/Light theme toggle
- [ ] Custom shape folder creation
- [ ] Option bookmarking/favorites
- [ ] Version history for prompts
- [ ] Collaborative comparison mode
