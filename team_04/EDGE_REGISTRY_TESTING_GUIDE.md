# TerraPilot Edge Registry & Hover System Testing Guide

## System Architecture Overview

The hover system now uses a **single source of truth** with the following architecture:

```
ctx.edges (backend)
    ↓
    ├─→ edgeRegistry[edge_id] = {complete edge metadata}
    │   (built when site boundary finalized)
    │
    ├─→ Three.js line.userData = { edge_id } (reference only)
    │   (stored on edge line mesh for hover picking)
    │
    └─→ Hover detection:
        1. Raycasting finds closest edge line
        2. Gets edge_id from line.userData
        3. Looks up metadata in edgeRegistry[edge_id]
        4. Falls back to distance-to-segment if raycast misses
        5. Displays tooltip from registry entry
```

---

## Quick Test Checklist

### 1. **Setup and Launch**

```bash
# Start the backend
python team_04/PY/main.py

# In another terminal, start the dev server
cd team_04/PY/frontend2
python -m http.server 8000

# Open in browser
http://127.0.0.1:8000/
```

### 2. **Enable Debug Logging**

In the browser console:

```javascript
window.__ctxHoverDebug = true;
window.__ctxHoverOverlay = true;
```

### 3. **Navigate to Context View**

1. Enter a location (e.g., "San Francisco")
2. Draw a boundary polygon
3. Confirm boundary
4. Wait for urban context analysis to complete
5. Navigate to Context stage

### 4. **Test Each Edge**

For each of the 8 edges, test the following:

**North Edge**
- [ ] Visible label on screen shows "North Edge"
- [ ] Hover over North edge
- [ ] Tooltip displays "North Edge" (matches visible label)
- [ ] Console logs: `[hover-result] edge_id: [X] label: North Edge sector: North angle: 0°`
- [ ] Distance from mouse to edge decreases as pointer moves closer

**Northeast Edge**
- [ ] Visible label shows "Northeast Edge"
- [ ] Hover over Northeast edge
- [ ] Tooltip displays "Northeast Edge"
- [ ] Console logs: sector: Northeast angle: 45°
- [ ] Vector shows: E+[value] N+[value] (both components positive)

**East Edge**
- [ ] Visible label shows "East Edge"
- [ ] Tooltip displays "East Edge"
- [ ] Console logs: sector: East angle: 90°
- [ ] Vector shows: E+[value] N~0

**Southeast Edge**
- [ ] Visible label shows "Southeast Edge"
- [ ] Tooltip displays "Southeast Edge"
- [ ] Console logs: sector: Southeast angle: 135°
- [ ] Vector shows: E+[value] N-[value]

**South Edge**
- [ ] Visible label shows "South Edge"
- [ ] Tooltip displays "South Edge"
- [ ] Console logs: sector: South angle: 180°
- [ ] Vector shows: E~0 N-[value]

**Southwest Edge**
- [ ] Visible label shows "Southwest Edge"
- [ ] Tooltip displays "Southwest Edge"
- [ ] Console logs: sector: Southwest angle: 225°
- [ ] Vector shows: E-[value] N-[value]

**West Edge**
- [ ] Visible label shows "West Edge"
- [ ] Tooltip displays "West Edge"
- [ ] Console logs: sector: West angle: 270°
- [ ] Vector shows: E-[value] N~0

**Northwest Edge**
- [ ] Visible label shows "Northwest Edge"
- [ ] Tooltip displays "Northwest Edge"
- [ ] Console logs: sector: Northwest angle: 315°
- [ ] Vector shows: E-[value] N+[value]

---

## Debug Console Commands

### **Check Edge Registry**

```javascript
// View entire registry
console.table(window.__edgeRegistry || edgeRegistry);

// Check specific edge
console.log(edgeRegistry["A"]);  // or whatever the edge_id is
```

### **Check Hover Detection State**

```javascript
// Enable hover debug (will log every hover detection)
window.__ctxHoverDebug = true;

// Now move mouse over edges and watch console
// You should see logs like:
// [hover-result] edge_id: B label: Northwest Edge method: raycast sector: Northwest angle: 315°
```

### **Verify All Edges in Registry**

```javascript
function verifyRegistry() {
  const issues = [];
  for (const edgeId in edgeRegistry) {
    const entry = edgeRegistry[edgeId];
    if (!entry.label) issues.push(`Edge ${edgeId}: missing label`);
    if (entry.angle === undefined) issues.push(`Edge ${edgeId}: missing angle`);
    if (!entry.sector) issues.push(`Edge ${edgeId}: missing sector`);
    if (!entry.start_point) issues.push(`Edge ${edgeId}: missing start_point`);
  }
  if (issues.length === 0) {
    console.log("✓ All edges in registry have required fields");
    return true;
  } else {
    console.table(issues);
    return false;
  }
}

verifyRegistry();
```

### **Check Edge Pickables**

```javascript
// View all edges that can be hovered
console.log("Edge pickables count:", edgePickables.length);

// Check userData on each line
for (let i = 0; i < edgePickables.length; i++) {
  const line = edgePickables[i];
  console.log(`Pickable ${i}: edge_id=${line.userData.edge_id}`);
}
```

---

## Expected Behavior

### **Hover Detection Flow**

1. Mouse moves over canvas
2. `edgeHover()` is called
3. Raycaster attempts to find edge line close to camera
   - If hit: Gets `edge_id` from `line.userData.edge_id`
   - If miss: Falls back to distance-to-segment calculation across all edges
4. Uses `edge_id` to look up metadata in `edgeRegistry[edge_id]`
5. Extracts tooltip data from registry entry:
   - `label`: Display name (e.g., "North Edge")
   - `sector`: Compass direction (e.g., "North")
   - `angle`: Compass angle in degrees (e.g., 0)
   - `nearest`: Object with distances to nearby features
   - `vx`, `vy`: Vector components
6. Displays tooltip with this metadata

### **Critical Validation**

If you see a tooltip showing:
- **"North Edge"** when hovering Northwest → WRONG (registry mismatch)
- **"West Edge"** when hovering East → WRONG (wrong edge_id selected)
- **Different angle** than the compass angle shown → WRONG (stale calculation)

These indicate a failure in the 1:1 mapping.

---

## Troubleshooting

### **Symptom: Tooltip shows wrong edge name**

**Diagnosis**:
1. Check console output: `[hover-result] edge_id: ?`
2. Verify that edge_id in log matches the edge you're hovering
3. Check registry: `console.log(edgeRegistry["[edge_id]"])`
4. Verify `label` field matches tooltip

**Fix candidates**:
- Raycast is hitting wrong geometry (camera angle issue)
- Registry not built (check if boundary finalized)
- Wrong edge_id stored in line.userData

### **Symptom: Tooltip doesn't appear**

**Diagnosis**:
1. Is mouse close enough? (threshold is 100 units from edge)
2. Check console for errors in `edgeHover()`
3. Verify `edgePickables` has entries: `console.log(edgePickables.length)`

**Fix candidates**:
- Edge lines not added to scene
- Edge distance threshold too small
- Registry not initialized

### **Symptom: Compass directions are wrong (NW ↔ SE)**

**Diagnosis**:
1. Check angle formula in `overpass.js`
2. Verify `compassAngle()` uses `atan2(vx, vy)` not `atan2(vy, vx)`
3. Check sector boundaries are correct

**Fix candidates**:
- Angle calculation formula is inverted
- COMPASS_SECTORS boundaries are swapped
- Vector component signs are reversed

### **Symptom: Registry is empty**

**Diagnosis**:
1. Check if context view is loaded: `console.log(scene)` should not be null
2. Verify site boundary was confirmed (should trigger edge generation)
3. Check `edgeRegistry` in console: `console.log(Object.keys(edgeRegistry))`

**Fix candidates**:
- Context view not initialized
- Edge loop in `addSite()` not executing
- Registry reset during cleanup

---

## Performance Check

### **Expected Memory Usage**

```javascript
// Check registry size
const edgeCount = Object.keys(edgeRegistry).length;
const avgEntrySize = JSON.stringify(edgeRegistry).length / edgeCount;
console.log(`Edges: ${edgeCount}, Avg size: ${avgEntrySize.toFixed(0)} bytes`);

// For 8 edges: ~1-2 KB total
// For N edges: ~N × 250 bytes
```

### **Hover Detection Performance**

```javascript
// Measure hover detection time
window.__hoverPerfTest = true;

// Move mouse over edges and check console
// Should be < 1ms per hover event (imperceptible)
```

---

## Validation Checklist

- [ ] Edge registry contains all 8 edges (or however many exist)
- [ ] Each registry entry has: `edge_id`, `label`, `direction`, `angle`, `sector`, `start_point`, `end_point`, `nearest`
- [ ] All edge lines have `userData.edge_id` set
- [ ] Hover over North edge shows "North Edge" tooltip ✓
- [ ] Hover over Northwest edge shows "Northwest Edge" (not "Southeast") ✓
- [ ] Hover over Southeast edge shows "Southeast Edge" (not "Northwest") ✓
- [ ] Compass angles increase clockwise: N(0°) → NE(45°) → E(90°) → SE(135°) → S(180°) → SW(225°) → W(270°) → NW(315°)
- [ ] Vector components have correct signs: NW(E-,N+), SE(E+,N-), etc.
- [ ] Tooltip distances match AI context report
- [ ] Rotating camera doesn't change which edge is selected for same pointer position
- [ ] Debug logging shows `[hover-result] label:` matches visible label on screen

---

## Advanced Testing

### **Test 1: Camera Independence**

Verify hover selection is independent of camera angle:

```javascript
// 1. Point to East edge, note tooltip shows "East Edge"
// 2. Rotate camera 90° (mouse drag)
// 3. Keep pointer in same world position
// 4. Tooltip should STILL show "East Edge"
// This tests that distance-to-segment works, not just raycasting
```

### **Test 2: Fallback Activation**

Verify fallback to distance-to-segment works:

```javascript
// 1. Point to an edge at steep angle (hard to raycast)
// 2. If tooltip appears, hover detection is working
// 3. Check console: "method: fallback-distance" means fallback was used
```

### **Test 3: Edge Metadata Consistency**

Verify all metadata sources match:

```javascript
// 1. Look at visible label on screen
// 2. Hover and check tooltip title
// 3. Check registry: console.log(edgeRegistry[selectedEdgeId])
// 4. Check AI report panel: should match visible label name
// All four sources should show same edge name
```

---

## Summary

The new hover system:

✅ Builds a permanent `edgeRegistry` when site boundary is finalized
✅ Stores only `edge_id` in Three.js geometry (no duplicate metadata)
✅ Uses raycasting with distance-to-segment fallback for robust detection
✅ Looks up all metadata from registry (single source of truth)
✅ Never recalculates direction, sector, or compass angle
✅ Enforces strict 1:1 mapping: Rendered Edge ↔ Edge ID ↔ Registry Entry ↔ Tooltip
✅ Works independently of camera angle (geometry-based selection)

**Result: Hover tooltip always matches the visible edge label under the cursor.**
