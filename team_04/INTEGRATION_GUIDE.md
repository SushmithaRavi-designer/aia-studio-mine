# Integration Guide: Updating app.js for VS Code Layout

This guide shows how to update the existing `app.js` to use the new VS Code-style layout.

## Key Changes Overview

1. Replace wizard-style UI with VS Code layout
2. Initialize layout on app start
3. Update stage rendering to use workspace content area
4. Connect layout events to state updates
5. Refresh sidebar panels on state changes

## Step-by-Step Integration

### Step 1: Import New Layout Components

At the top of your `app.js`, add:

```javascript
import { initializeVSCodeLayout, addWorkspaceTab, updateCompareTab, refreshLayout } from "./components/app-layout.js";
import { updateWorkspaceContent, setActiveWorkspaceTab } from "./components/VSCodeLayout.js";
```

### Step 2: Initialize Layout on App Start

In your app initialization function (typically at the end of the file), replace the old render call:

**Before:**
```javascript
function render() {
  root.innerHTML = "";
  // Old wizard UI rendering
  renderProgressStepper();
  // ... etc
}

render();
```

**After:**
```javascript
function initApp() {
  // Initialize the new VS Code layout
  const layout = initializeVSCodeLayout(state);
  
  // Set up workspace tabs for each stage
  addWorkspaceTab("site_setup", "Site Setup", state.currentStage === "site_setup");
  addWorkspaceTab("design_requirements", "Design Requirements", state.currentStage === "design_requirements");
  addWorkspaceTab("optimization_results", "Options", state.currentStage === "optimization_results");
  addWorkspaceTab("viewer_manipulation", "Editor", state.currentStage === "viewer_manipulation");
  
  // Render initial stage
  renderCurrentStage();
}

initApp();
```

### Step 3: Update Stage Rendering

Replace individual stage renderers with a unified function:

**Before:**
```javascript
function render() {
  if (state.currentStage === "site_setup") {
    root.innerHTML = "";
    renderProgressStepper();
    renderSiteSetup(); // Full page render
  } else if (state.currentStage === "design_requirements") {
    root.innerHTML = "";
    renderProgressStepper();
    renderDesignRequirements(); // Full page render
  }
  // ... etc
}
```

**After:**
```javascript
function renderCurrentStage() {
  let stageContent;
  
  switch (state.currentStage) {
    case "site_setup":
      stageContent = renderSiteSetup(); // Returns element
      break;
    case "design_requirements":
      stageContent = renderDesignRequirements(); // Returns element
      break;
    case "optimization_results":
      stageContent = renderOptimizationResults(); // Returns element
      break;
    case "viewer_manipulation":
      stageContent = renderViewerManipulation(); // Returns element
      break;
    default:
      stageContent = document.createElement("div");
      stageContent.textContent = "Unknown stage";
  }
  
  // Update workspace with new content
  updateWorkspaceContent(stageContent);
  
  // Set active tab
  setActiveWorkspaceTab(state.currentStage);
}
```

### Step 4: Update Stage Transition Function

Modify your `setStage` function to work with the new layout:

**Before:**
```javascript
function setStage(nextStage, fromUser = false) {
  // ... validation ...
  state.currentStage = nextStage;
  render(); // Full page re-render
}
```

**After:**
```javascript
function setStage(nextStage, fromUser = false) {
  // ... validation ...
  
  if (state.currentStage === nextStage) return;
  
  state.currentStage = nextStage;
  renderCurrentStage(); // Only update workspace content
}
```

### Step 5: Update Generate Options Handler

When the user generates options, refresh the sidebar:

**Before:**
```javascript
async function generateOptimizations(prompt) {
  // ... API call ...
  state.app.best_4_options = response.options;
  render(); // Full re-render
}
```

**After:**
```javascript
async function generateOptimizations(prompt) {
  // ... API call ...
  state.app.best_4_options = response.options;
  
  // Just refresh sidebar panels, not entire UI
  refreshLayout(state);
  
  // Show success message
  showNotification("success", "Options Generated", "Generated " + state.app.best_4_options.length + " options");
}
```

### Step 6: Handle Layout Events

Add event listeners that were dispatched from the new layout:

```javascript
// Listen to layout events
window.addEventListener("generate-options", async (e) => {
  const { prompt } = e.detail;
  state.requirements.prompt = prompt;
  
  // Validate requirements
  if (!requirementsFilled()) {
    showNotification("error", "Incomplete", "Fill all design requirements first");
    return;
  }
  
  // Generate options
  await generateOptimizations(prompt);
});

window.addEventListener("apply-edit", async (e) => {
  const { prompt } = e.detail;
  if (!state.selectedOptionId) {
    showNotification("error", "No Selection", "Select an option to edit first");
    return;
  }
  
  // Apply manipulation
  await manipulateDesign(prompt);
});

window.addEventListener("stage-changed", (e) => {
  const { stage } = e.detail;
  setStage(stage, true);
});

window.addEventListener("option-selected", (e) => {
  const { optionId } = e.detail;
  state.selectedOptionId = optionId;
  // Update any visualizations
});
```

### Step 7: Update Form Submissions

If you have forms in your stage renderers, update them to work with the prompt panel:

**Before:**
```javascript
function renderDesignRequirements() {
  // ... form with submit button ...
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const prompt = form.prompt.value;
    await generateOptimizations(prompt);
  });
}
```

**After:**
```javascript
function renderDesignRequirements() {
  // Just render the form with controls
  // The prompt input is now in the right sidebar PromptPanel
  // The Generate button is also there
  // Just show validation and status messages
  
  const container = document.createElement("div");
  container.innerHTML = `
    <div class="requirements-display">
      <h2>Design Requirements</h2>
      <p>Building Type: ${state.requirements.buildingType}</p>
      <p>Floors: ${state.requirements.floorCount}</p>
      <p>Height: ${state.requirements.height}m</p>
      <p style="color: #4ec9b0;">Check the right panel to enter your generation prompt</p>
    </div>
  `;
  
  return container;
}
```

### Step 8: Update Notification Display

Keep notifications but adjust positioning for new layout:

```javascript
function showNotification(type, title, detail) {
  // Your existing notification logic
  // Should still work, but may need position adjustment
  showPopup(type, title, detail);
}
```

### Step 9: Handle Window Resize

Ensure layout adjusts properly:

```javascript
window.addEventListener("resize", () => {
  // Reflow workspace content if needed
  // Most CSS will handle automatically with Grid
});
```

### Step 10: Update State Sync

When state changes from API responses, refresh relevant panels:

```javascript
function updateStateFromResponse(response) {
  state.app.best_4_options = response.options || [];
  state.app.current_design = response.design || null;
  
  // Refresh sidebar to show new options
  refreshLayout(state);
  
  // If on optimization results, update visualization
  if (state.currentStage === "optimization_results") {
    renderCurrentStage();
  }
}
```

## Minimal Integration Example

Here's a minimal example showing the essential changes:

```javascript
import { initializeVSCodeLayout, addWorkspaceTab, refreshLayout } from "./components/app-layout.js";
import { updateWorkspaceContent, setActiveWorkspaceTab } from "./components/VSCodeLayout.js";

const state = { /* ... existing state ... */ };

function renderCurrentStage() {
  let content;
  
  switch (state.currentStage) {
    case "site_setup":
      content = renderSiteSetup();
      break;
    case "design_requirements":
      content = renderDesignRequirements();
      break;
    case "optimization_results":
      content = renderOptimizationResults();
      break;
    case "viewer_manipulation":
      content = renderViewerManipulation();
      break;
    default:
      content = document.createElement("div");
  }
  
  updateWorkspaceContent(content);
  setActiveWorkspaceTab(state.currentStage);
}

function setStage(nextStage) {
  // Validate access
  if (!canAccessStage(nextStage)) return;
  
  state.currentStage = nextStage;
  renderCurrentStage();
}

// Initialize
const layout = initializeVSCodeLayout(state);
addWorkspaceTab("site_setup", "Site Setup", true);
addWorkspaceTab("design_requirements", "Design", false);
addWorkspaceTab("optimization_results", "Options", false);
addWorkspaceTab("viewer_manipulation", "Editor", false);
renderCurrentStage();

// Listen to layout events
window.addEventListener("generate-options", async (e) => {
  const { prompt } = e.detail;
  state.requirements.prompt = prompt;
  await generateOptions(prompt);
  refreshLayout(state);
});

window.addEventListener("stage-changed", (e) => {
  setStage(e.detail.stage);
});
```

## Testing the Integration

1. **Check console** for any errors with imports
2. **Verify layout renders** - you should see 3-column layout
3. **Test tab switching** - click workspace tabs
4. **Test sidebar tabs** - click Explorer/Library/Compare
5. **Test option selection** - click options in explorer
6. **Test compare** - add multiple options and check Compare tab
7. **Test prompts** - enter text in right panel and click buttons
8. **Test stage transitions** - navigate between stages using workspace tabs

## Troubleshooting

**Layout not showing:**
- Check browser console for import errors
- Verify `style-vscode.css` is loaded
- Check that `#appRoot` div exists in HTML

**Sidebar not updating:**
- Call `refreshLayout(state)` after state changes
- Verify state.app.best_4_options has data

**Events not firing:**
- Check event listener is registered before dispatching
- Use browser dev tools to monitor custom events
- Verify event detail structure matches listener

**Styles not applying:**
- Check CSS file cache (hard refresh: Ctrl+Shift+R)
- Verify CSS classes match HTML structure
- Check for conflicting styles in old CSS

## Migration Timeline

1. **Phase 1**: Add layout components without removing old code
2. **Phase 2**: Update stage renderers to return elements
3. **Phase 3**: Connect layout events to state updates
4. **Phase 4**: Remove old wizard UI code
5. **Phase 5**: Test and optimize

## Backward Compatibility Notes

- Old CSS variables are preserved in `style.css`
- Old button/form classes still work
- Component event names are new (no conflicts)
- No breaking changes to API endpoints
- State structure remains the same
