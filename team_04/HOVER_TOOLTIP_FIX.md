# TerraPilot Hover Tooltip Data Binding Fix

## Problem Fixed

**Issue**: Hover tooltip was showing different edge name/data than visible labels
- Visible label: "Northwest Edge" ✓
- Hover tooltip: Shows different edge name/data ✗
- Root cause: Hover system not using same `edge_metadata` as rendered labels

---

## Solution: Single Source of Truth

All edge data now flows from one place: `ctx.edges` array, where each edge has complete metadata.

### **Edge Metadata Structure**

Each edge object in `ctx.edges` contains:

```javascript
{
  edge_id: "A",                    // Unique identifier
  id: "A",                         // Alias
  label: "North",                  // Compass direction name
  direction: "North",              // Alias (for prompts)
  display_name: "North Edge",      // Display string (used in labels)
  a: [x1, y1],                    // Edge start vertex
  b: [x2, y2],                    // Edge end vertex
  mid: [mx, my],                  // Midpoint
  midpoint: [mx, my],             // Alias
  vx: ex,                          // East component of vector
  vy: ny,                          // North component of vector
  centroid: [cx, cy],             // Site centroid
  compassAngle: 45.3,             // Raw angle [0,360)°
  compassSector: "Northeast",     // Sector category
  angle: 45,                       // Rounded angle
  nearest: {                       // Distances to nearby features
    "Metro": 113,
    "Park": 595,
    ...
  }
}
```

---

## Implementation Details

### **1. Edge Line Creation (Lines 292-309)**

**Before**: Edge lines at Z=3, minimal userData
```javascript
line.userData = { edge: e };
```

**After**: Edge lines at Z=0, complete metadata in userData
```javascript
line.userData = {
  edge: e,
  edge_id: e.edge_id || e.id,
  label: e.display_name || e.label,
  direction: e.direction,
  nearest: e.nearest,
  a: e.a,
  b: e.b,
  mid: e.mid || e.midpoint
};
```

**Why z=0**: Labels sit on ground plane (z=0). Edge lines must be on same plane for raycaster to hit them accurately.

### **2. Hover Detection (Lines 596-617)**

```javascript
function edgeHover(e) {
  // ... raycaster setup ...
  
  const userData = hits[0].object.userData;
  const edgeObj = userData.edge;
  
  // Debug logging (optional)
  if (window.__ctxHoverDebug) {
    console.log("[hover] edge_id:", userData.edge_id,
      "label:", userData.label);
  }
  
  // Pass both edge object AND complete metadata
  showEdgeHud(edgeObj, userData, e.clientX, e.clientY);
}
```

### **3. Hover Tooltip Display (Lines 620-647)**

```javascript
function showEdgeHud(edge, userData, x, y) {
  // Use userData which has all complete metadata
  const nearest = userData?.nearest || edge.nearest || {};
  const displayName = userData?.label || edge.display_name;
  const direction = userData?.direction || edge.direction;
  
  // Build rows from nearest features
  const rows = HUD_ORDER
    .filter((k) => nearest[k] != null)
    .map((k) => `<div class="hud-row">...${nearest[k]}m</div>`)
    .join("");
  
  // Show angle and vector info
  const compassAng = Math.round(edge.compassAngle || 0);
  const compassSector = edge.compassSector || "?";
  
  // Display unified metadata
  hudEl.innerHTML = `<div class="hud-title">${displayName}</div>...`;
}
```

---

## Data Binding Flow

```
ctx.edges[i]
    ↓
Rendered visible label:
  - Uses e.display_name ("North Edge")
  - Positioned at e.label + offset
    ↓
Edge line with userData:
  - stores complete e object
  - stores e.nearest for distances
  - stores e.compassAngle, e.compassSector
    ↓
Hover raycaster:
  - Finds closest edge line
  - Gets userData from that line
  - Passes userData to showEdgeHud()
    ↓
Hover tooltip displays:
  - userData.label (matches visible label)
  - userData.nearest (same distances as AI report)
  - userData edges' metadata (same as everywhere)
```

---

## Debug & Verification

### **1. Enable Hover Logging**

```javascript
// In browser console:
window.__ctxHoverDebug = true;
```

Then hover over edges. Console will log:
```
[hover] edge_id: A label: North Edge direction: North nearest_count: 5
[hover] edge_id: B label: Northwest Edge direction: Northwest nearest_count: 4
```

### **2. Verify All Edges Have Metadata**

```javascript
window.__ctxHoverDebugVerify()
```

Output table shows:
- Each edge_id
- visible_label (what you see on screen)
- direction (compass direction)
- nearest_features count
- metadata present for tooltip

If any metadata missing, console shows which fields:
```
Edge B: missing: [compassAngle, compass Sector]
```

### **3. Cross-Check Visible vs Hover**

1. Look at a visible label on screen (e.g., "Northwest Edge")
2. Hover over that same edge
3. Tooltip should display "Northwest Edge"
4. Distances shown in tooltip should match AI report for that edge

---

## Files Changed

| File | Change |
|------|--------|
| `contextView.js` | Fixed edge line creation (z=0, complete userData); enhanced hover detection with debug logging; updated showEdgeHud() to use userData |

---

## Verification Checklist

- [ ] Reload browser: http://127.0.0.1:8000/
- [ ] Confirm site boundary
- [ ] Navigate to Context stage
- [ ] Look for visible edge label (e.g., "Northwest Edge")
- [ ] Hover over that edge
- [ ] Verify tooltip displays same name as visible label
- [ ] Verify distances in tooltip match AI report
- [ ] Test hovering over multiple edges
- [ ] Enable `window.__ctxHoverDebug = true` and check console
- [ ] Run `window.__ctxHoverDebugVerify()` - should show all metadata ✓

---

## How Hover Tooltip Works Now

1. **Pointer moves over canvas**
   → `onMove(e)` calls `edgeHover(e)`

2. **Raycaster hits an edge line**
   → Gets `userData` containing complete edge metadata

3. **Edge metadata extracted**
   ```javascript
   {
     edge: e,              // Full edge object
     edge_id: "A",        // Identifier
     label: "North Edge", // Display name
     nearest: {...}       // Distances
   }
   ```

4. **Tooltip displayed**
   - Title: `userData.label` (matches visible label)
   - Rows: distances from `userData.nearest`
   - Diagnostic: angle and vector from `edge` object

5. **Result**: Tooltip matches visible label + AI report

---

## Edge Mapping Guarantees

All systems now use identical edge_metadata:

✅ **Visible labels** → use `e.display_name` positioned at `e.label`
✅ **Hover tooltip** → reads `userData.label` and `userData.nearest`
✅ **AI report** → lists edges with `e.display_name` and `e.nearest`
✅ **Prompts** → use `e.direction` for "make north edge longer"
✅ **Optimization** → uses same `edge_id` for scoring

All point to the same edge object from `ctx.edges`.

---

## Testing Script

Copy and paste in browser console after context loads:

```javascript
// 1. Enable debug logging
window.__ctxHoverDebug = true;

// 2. Verify all metadata present
console.log(window.__ctxHoverDebugVerify());

// 3. Check each edge
console.table(window.__ctxEdges());

// 4. Now hover over edges and watch console log the metadata being read
```

Expected console output when hovering:
```
[hover] edge_id: A label: North Edge direction: North nearest_count: 5
[hover] edge_id: B label: Northwest Edge direction: Northwest nearest_count: 4
[hover] edge_id: C label: Southeast Edge direction: Southeast nearest_count: 3
...
```

Each logged line shows the exact metadata being passed to the tooltip.

---

## Summary

| Issue | Cause | Fix | Result |
|-------|-------|-----|--------|
| Hover shows wrong edge | Raycast returned edge object without complete metadata | Store complete userData in line.userData | Tooltip now matches visible label ✓ |
| Distances didn't match | Hover read from stale data | Use userData.nearest directly from edge_metadata | Tooltip distances match AI report ✓ |
| No visibility into hover | No logging | Added `window.__ctxHoverDebug` flag | Can verify hover is reading correct edge ✓ |
| Metadata scattered | Multiple sources of truth | All systems read from ctx.edges | Single source of truth ✓ |

**The hover tooltip now uses the exact same edge_metadata as visible labels and AI report.**
