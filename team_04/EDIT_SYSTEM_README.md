# TerraPilot Stage 4: Interactive Building Editing System

## Overview

The Stage 4 Edit Session provides real-time, interactive building geometry manipulation with intelligent validation. Users can edit building designs using both manual tools and natural language prompts, with all edits validated against site constraints before being permanently applied.

## Architecture

### Components

#### 1. **EditToolbar** (`EditToolbar.js`)
The main toolbar for selecting manipulation tools.

**Features:**
- 5 tool buttons: Move, Rotate, Push/Pull, Scale, Prompt Edit
- Visual feedback for active tool
- Status display showing current state
- Tool selection event dispatching

**Usage:**
```javascript
const toolbar = new EditToolbar(appState);
// Triggered by user clicking tool button
// Dispatches 'tool-selected' event
```

#### 2. **GeometrySelectionManager** (`GeometrySelectionManager.js`)
Handles raycasting, selection, and highlighting of geometry parts.

**Features:**
- Click-to-select building surfaces, faces, wings, blocks, massing parts
- Visual highlighting of selected geometry (green glow)
- Hover effects (yellow glow)
- Material preservation and restoration
- Raycasting for accurate 3D selection

**Usage:**
```javascript
const selectionManager = new GeometrySelectionManager(
  appState, scene, camera, renderer
);
// Automatically listens to mouse events
// Dispatches 'geometry-selected' event on click
```

**Selection Flow:**
```
1. User clicks 3D geometry
   ↓
2. Raycaster detects intersection
   ↓
3. Geometry highlights
   ↓
4. 'geometry-selected' event dispatched
   ↓
5. TransformManager receives selected part
```

#### 3. **TransformControlsManager** (`TransformControlsManager.js`)
Manages interactive geometry transformations.

**Features:**
- Move tool (X/Y translation)
- Rotate tool (around pivot, with snapping angles)
- Push/Pull tool (vertical extrusion)
- Scale tool (uniform and directional)
- Live preview of transformations
- Transform gizmos (optional with Three.js TransformControls)

**Supported Tools:**

| Tool | Operation | Input |
|------|-----------|-------|
| Move | Translate in X/Y | Distance, Direction |
| Rotate | Rotate around Z axis | Angle (degrees), Pivot point |
| Push/Pull | Extrude vertically | Height delta |
| Scale | Resize uniformly or by axis | Scale factor |

**Usage:**
```javascript
const transformManager = new TransformControlsManager(
  appState, scene, camera, renderer, selectionManager
);

// Apply transformations
transformManager.applyMove(5, 'east');
transformManager.applyRotate(15, 'z');
transformManager.applyPushPull(2.5);
transformManager.applyScale(1.2, true);

// Get preview geometry
const preview = transformManager.getPreviewGeometry();
```

#### 4. **PromptEditPanel** (`PromptEditPanel.js`)
Natural language interface for geometry editing.

**Features:**
- Text input for natural language prompts
- Prompt history (last 5 prompts)
- LLM-powered interpretation
- Apply and clear buttons

**Supported Prompt Examples:**
- "make the left wing taller"
- "move the building north 10 meters"
- "rotate the tower 15 degrees"
- "scale the podium down by 20%"
- "push the entrance inward"

**Usage:**
```javascript
const promptPanel = new PromptEditPanel(appState);

// Panel auto-shows when Prompt Edit tool selected
promptPanel.show();
promptPanel.hide();
// Dispatches 'prompt-edit-applied' event
```

#### 5. **ValidationPopup** (`ValidationPopup.js`)
Modal popup for displaying validation results and constraint violations.

**Features:**
- Success/failure indicators
- Detailed constraint violation reporting
- Actionable suggestions for fixes
- Accept/Reject buttons
- Visual styling for different constraint types

**Constraint Types Validated:**
- Site Boundary - Building must stay inside site boundary
- Setback Distance - Minimum distance from site edge
- Maximum Height - Cannot exceed site height limit
- Floor Area Ratio (FAR) - Total building area vs site area
- Open Space Ratio - Percentage of site left open
- Tree Collision - Building cannot overlap trees
- Invalid Mesh - Geometry must be valid polygon

**Usage:**
```javascript
const popup = new ValidationPopup(appState);

// Show success
popup.showSuccess({
  inside_site: true,
  setback: true,
  max_height: true
});

// Show violations
popup.showViolations([
  {
    constraint: "Site Boundary",
    reason: "Building crosses site edge",
    suggestion: "Move inward 5 meters"
  }
]);
```

#### 6. **EditingInitializer** (`EditingInitializer.js`)
Central coordinator for all editing components.

**Features:**
- Initializes all editing components
- Manages event flow between components
- Handles tool workflows
- Coordinates validation and application of changes

**Usage:**
```javascript
const initializer = new EditingInitializer(appState);
await initializer.initialize(scene, camera, renderer);

// Provides component access
initializer.components.toolbar
initializer.components.selectionManager
initializer.components.transformManager
initializer.components.promptPanel
initializer.components.validationPopup
```

## Workflow

### Manual Editing Workflow

```
1. User clicks tool button (e.g., Move)
   ↓ EditToolbar emits 'tool-selected'
   ↓
2. EditingInitializer shows relevant controls
   ↓
3. User clicks on building geometry in 3D viewer
   ↓ GeometrySelectionManager emits 'geometry-selected'
   ↓
4. Geometry highlights (green glow)
   ↓
5. TransformControlsManager creates preview mesh
   ↓
6. User manipulates geometry (drag, set parameters)
   ↓
7. Live preview updates in real-time
   ↓
8. User clicks "Apply" button
   ↓
9. Frontend sends preview to backend for validation
   ↓
10. Backend validates against constraints
    ├─ VALID: ValidationPopup shows success
    │   ↓
    │   User clicks "Accept" → Changes saved to current_design
    │
    └─ INVALID: ValidationPopup shows violations + suggestions
        ↓
        User clicks "Try Again" → Edit cancelled, can retry
```

### Prompt Editing Workflow

```
1. User clicks "Prompt Edit" tool
   ↓ EditToolbar emits 'tool-selected'
   ↓
2. PromptEditPanel shows input field
   ↓
3. User selects building geometry (optional, can target all)
   ↓
4. User types natural language prompt
   Examples:
   - "make the left wing taller"
   - "move podium north 10m"
   - "rotate 15 degrees"
   ↓
5. User clicks "Apply Prompt"
   ↓
6. Prompt sent to backend /api/geometry/prompt-edit
   ↓
7. Backend LLM interprets prompt → generates manipulation
   ↓
8. Backend applies manipulation and validates
   ↓
9. ValidationPopup shows result (success or violations)
   ↓
10. If VALID: Changes saved
    If INVALID: Suggestions provided for manual retry
```

## API Endpoints

### Validation & Manipulation

#### POST `/api/geometry/validate-manipulation`
Validate a manipulation preview before applying.

**Request:**
```json
{
  "currentDesign": { /* GeometryObject */ },
  "manipulationPreview": {
    "tool": "move|rotate|push_pull|scale",
    "position": [x, y, z],
    "rotation": [rx, ry, rz],
    "scale": [sx, sy, sz],
    "params": { /* tool-specific */ }
  },
  "siteContext": { /* SiteContext */ }
}
```

**Response:**
```json
{
  "valid": true/false,
  "validationReport": { /* constraint checks */ },
  "score": 85.5,
  "constraintViolations": [
    {
      "constraint": "Site Boundary",
      "reason": "Building crosses site edge",
      "details": "Check 'inside_site' failed",
      "suggestion": "Move the building inward"
    }
  ],
  "suggestions": ["Move inward", "Reduce scale"]
}
```

#### POST `/api/geometry/manipulate`
Apply a manipulation with validation.

**Request:**
```json
{
  "currentDesign": { /* GeometryObject */ },
  "geometryPart": {
    "id": "part_id",
    "name": "left_wing",
    "type": "wing"
  },
  "manipulation": { /* preview */ },
  "tool": "move",
  "params": { "distance": 5, "direction": "north" }
}
```

#### POST `/api/geometry/prompt-edit`
Edit geometry using natural language prompt.

**Request:**
```json
{
  "prompt": "make the left wing taller",
  "currentDesign": { /* GeometryObject */ },
  "selectedPart": { "id": "...", "name": "...", "type": "..." },
  "siteContext": { /* SiteContext */ }
}
```

#### GET `/api/current-edit-state`
Get current edit state and history.

**Response:**
```json
{
  "currentDesign": { /* GeometryObject */ },
  "previousValidDesign": { /* GeometryObject */ },
  "best4Options": [ /* Array of GeometryObjects */ ],
  "selectedOptionId": "option_123",
  "manipulationHistory": [ /* Array of edits */ ],
  "site": { /* SiteContext */ }
}
```

## Validation System

### Constraint Hierarchy

**Primary (Pass/Fail):**
- Inside Site Boundary
- Setback Distance
- Maximum Height
- Maximum FAR

**Secondary (Metrics):**
- Daylight Factor
- Open Space Ratio
- Tree Avoidance
- Road Access

### Validation Flow

```
Manipulation Preview
        ↓
   Backend Receives
        ↓
   Create Temp Design
        ↓
   Apply Constraints Check
   ├─ inside_site_boundary
   ├─ setback_distance
   ├─ tree_collision
   ├─ max_height
   ├─ max_far
   ├─ open_space_ratio
   └─ invalid_mesh
        ↓
   Calculate Score
        ↓
   Report Results
   ├─ VALID → Show success
   └─ INVALID → Show violations + suggestions
```

### Constraint Report Structure

```json
{
  "passed": true/false,
  "checks": {
    "inside_site": true,
    "setback": true,
    "tree_collision": false,
    "max_height": true,
    "max_far": true,
    "open_space": true,
    "invalid_mesh": true
  },
  "metrics": {
    "footprint_area": 1250,
    "site_area": 5000,
    "open_space_ratio": 0.75,
    "far": 2.1,
    "daylight_factor": 0.8
  },
  "reasons": [
    "Building overlaps with tree at location (45.2, 32.1)"
  ]
}
```

## State Management

### Frontend State

```javascript
state.selectedTool          // Current active tool
state.selectedSurface       // Selected surface/face
state.selectedGeometryPart  // Selected building part
state.editPrompt            // Current prompt text
state.app.current_design    // Current working geometry
state.app.previous_valid_design  // Last valid design
state.app.best_4_options    // Original 4 options
```

### Undo/Restore

**Design History:**
- `current_design` - Active working geometry
- `previous_valid_design` - Last geometry that passed validation
- `rejected_design` - Most recent rejected manipulation

**Restoration:**
- If manipulation fails validation → restore `previous_valid_design`
- If user rejects result → reset to pre-manipulation state

## UI Elements

### Edit Toolbar
Fixed position (top-left by default) with 5 tool buttons.

### Geometry Selection
- Click 3D geometry to select
- Green highlight for selected
- Yellow highlight for hovering

### Transformation Gizmos
- Optional Three.js TransformControls for advanced users
- Drag handles for move, rotate, scale

### Prompt Edit Panel
Fixed position (bottom-right by default) with:
- Textarea for prompt input
- Apply/Clear buttons
- Prompt history dropdown

### Validation Popup
Centered modal showing:
- Success/failure title
- Detailed report or violations list
- Suggestions for fixes
- Accept/Try Again buttons

## Styling

All components follow the dark theme with accent colors:
- **Primary accent**: Green (#76dbab)
- **Success color**: Green (#39cb86)
- **Warning color**: Yellow (#f5c96a)
- **Danger color**: Red (#ff7272)
- **Background**: Dark blue-grey (#0a1017)

Responsive design for mobile devices automatically adjusts toolbar and panel positioning.

## Error Handling

### Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| "No current design" | No design selected in Stage 3 | Go back to optimization results and select design |
| "Tool not selected" | User clicked geometry without selecting tool | Click tool button first |
| "Geometry outside boundary" | Manipulation places building outside site | Use suggestion to reduce/move geometry |
| "Max height exceeded" | Height exceeds site limit | Reduce height via tool parameter |
| "Tree collision" | Building overlaps trees | Rotate or move to avoid trees |

### Frontend Error Recovery

1. Validation fails → Show violation popup
2. User rejects → Restore previous valid geometry
3. User retry → Manipulation cancelled, can try different values
4. Network error → Show error popup with retry button

## Performance Considerations

- **Preview updates**: Live preview uses cached materials
- **Raycasting**: Optimized with object filtering
- **Validation**: Backend-side validation prevents invalid states
- **Memory**: Preview mesh disposed after manipulation complete
- **Rendering**: Transform controls use requestAnimationFrame

## Future Enhancements

1. **Multi-part editing**: Edit multiple parts simultaneously
2. **Undo/Redo**: Full manipulation history with undo stack
3. **Presets**: Save/load common transformations
4. **Constraints visualization**: Show setback zones, heights on 3D viewer
5. **Collaborative editing**: Real-time sync with other users
6. **Advanced gizmos**: Snapping, grid alignment, measurement tools
7. **Animation**: Smooth transitions between states
8. **Keyboard shortcuts**: Hotkeys for tools and actions

## Implementation Notes

- All components use vanilla JavaScript (no framework dependencies)
- Three.js handles 3D rendering and selection
- Backend validation uses existing constraint checking system
- LLM prompt interpretation via existing LangGraph agent
- Material preservation ensures consistent rendering
- Event-driven architecture allows loose coupling

## Development Reference

### File Structure
```
frontend/
├── components/
│   ├── EditToolbar.js
│   ├── GeometrySelectionManager.js
│   ├── TransformControlsManager.js
│   ├── PromptEditPanel.js
│   ├── ValidationPopup.js
│   ├── EditingInitializer.js
│   ├── ViewerManipulation.js
│   └── ... (other components)
├── viewer.js
├── app.js
├── style.css
└── index.html

backend/
├── nodes/
│   ├── manipulation_validator.py
│   ├── ... (other nodes)
│── main.py (contains API endpoints)
└── ... (other backend files)
```

### Adding New Tools

To add a new manipulation tool:

1. Add tool definition to EditToolbar.js
2. Add handler in TransformControlsManager.applyTool()
3. Add validation logic to manipulation_validator.py
4. Add backend endpoint to main.py
5. Update documentation

---

## Support

For issues or questions about the editing system, refer to:
- Backend logs in `backend/data/mcp_call_log.jsonl`
- Frontend console for JavaScript errors
- API responses for validation details
