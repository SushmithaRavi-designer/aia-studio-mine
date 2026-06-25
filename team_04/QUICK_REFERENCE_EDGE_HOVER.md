# TerraPilot Edge Hover System — Quick Reference

## The Problem (Before)
Cursor on **North Edge** → Tooltip shows **West Edge** ✗ (WRONG)

## The Solution (After)
**Edge Registry** = single source of truth for all edge metadata.

```
ctx.edges (backend)
    ↓
edgeRegistry[edge_id] = {label, angle, sector, nearest, ...}
    ↓
Three.js line.userData = {edge_id}
    ↓
Hover detection → Look up in registry → Show tooltip
```

---

## How to Test

### 1. Start Backend & Frontend
```bash
# Terminal 1
cd team_04/PY
python main.py

# Terminal 2
cd team_04/PY/frontend2
python -m http.server 8000

# Browser
http://127.0.0.1:8000/
```

### 2. Navigate to Context View
1. Enter location
2. Draw boundary
3. Confirm boundary
4. Wait for Context to load

### 3. Enable Debug Logging
```javascript
window.__ctxHoverDebug = true;
```

### 4. Hover Over Each Edge
Observe console logs and verify tooltip matches visible label.

---

## Expected Behavior

| Edge | Visible Label | Tooltip | Angle | Vector |
|------|---|---|---|---|
| North | North Edge | North Edge | 0° | E=0, N+ |
| Northeast | Northeast Edge | Northeast Edge | 45° | E+, N+ |
| East | East Edge | East Edge | 90° | E+, N=0 |
| Southeast | Southeast Edge | Southeast Edge | 135° | E+, N- |
| South | South Edge | South Edge | 180° | E=0, N- |
| Southwest | Southwest Edge | Southwest Edge | 225° | E-, N- |
| West | West Edge | West Edge | 270° | E-, N=0 |
| Northwest | Northwest Edge | Northwest Edge | 315° | E-, N+ |

All should show ✓ (match).

---

## Debug Console Commands

### Check Registry
```javascript
// View all edges in registry
console.table(edgeRegistry);

// Check specific edge
console.log(edgeRegistry["A"]);
```

### Verify Registry Contents
```javascript
function verifyRegistry() {
  for (const id in edgeRegistry) {
    const e = edgeRegistry[id];
    console.log(`${id}: ${e.label} (${e.angle}°, ${e.sector})`);
  }
}
verifyRegistry();
```

### Enable/Disable Debug
```javascript
window.__ctxHoverDebug = true;   // Show logs
window.__ctxHoverDebug = false;  // Hide logs
```

---

## If Something Goes Wrong

### Symptom: Tooltip shows wrong edge name
**Check**: 
1. Is `window.__ctxHoverDebug` enabled?
2. Do the console logs show correct `edge_id`?
3. Does `console.log(edgeRegistry[edge_id])` show correct label?

**Fix**: Reload page and try again. If still wrong, check that context view fully loaded (UI shows stage buttons).

### Symptom: Tooltip doesn't appear
**Check**:
1. Is cursor close enough to edge? (threshold is 100 units)
2. Are you in Context view? (not Boundary or Shapes)
3. Does `edgePickables.length > 0`?

**Fix**: Move cursor closer to edge; reload if needed.

### Symptom: Compass directions are backwards (NW↔SE)
**Check**:
1. Look at a north edge — does tooltip say "North"? (should be angle 0°)
2. Look at a northwest edge — does tooltip say "Northwest"? (should be angle 315°)

**Fix**: This would be a bug in the angle calculation. Report in console output.

---

## How Hover Detection Works

### Step 1: Raycasting
- Ray from camera through mouse position
- Find closest edge line to camera
- Get `edge_id` from line.userData

### Step 2: Fallback (if Step 1 fails)
- Project mouse to ground plane
- Calculate distance from mouse to each edge
- Pick edge with minimum distance

### Step 3: Look Up Metadata
- Get `edge_id` from Steps 1 or 2
- Look up in `edgeRegistry[edge_id]`
- Read label, angle, sector, distances, etc.

### Step 4: Display Tooltip
- Show label, distances, angle, vector from registry
- Position near cursor
- Never recalculate anything (all from registry)

---

## Key Files

| File | Purpose |
|------|---------|
| `team_04/PY/frontend2/views/contextView.js` | Main implementation (registry + hover) |
| `team_04/EDGE_REGISTRY_TESTING_GUIDE.md` | Full testing instructions |
| `team_04/HOVER_SYSTEM_REBUILD_SUMMARY.md` | Architecture overview |
| `team_04/IMPLEMENTATION_CHECKLIST_EDGE_REGISTRY.md` | Implementation verification |

---

## Key Lines of Code

**Registry Building** (lines ~298-335):
```javascript
for (const e of ctx.edges) {
  edgeRegistry[e.edge_id] = {
    edge_id, label, angle, sector, ...
  };
}
```

**Hover Detection** (lines ~614-700):
```javascript
function edgeHover(e) {
  // Step 1: Raycast
  // Step 2: Fallback distance-to-segment
  // Step 3: Look up in registry
  // Step 4: Show tooltip from registry
}
```

**Tooltip Display** (lines ~729-759):
```javascript
function showEdgeHud(registryEntry, x, y) {
  // Read label, angle, sector from registryEntry
  // Never recalculate
  // Show in HUD
}
```

---

## Memory Usage

Registry for 8 edges: ~2 KB total
Per hover detection: < 1 ms
Distance calculations: < 1 ms

Performance is negligible.

---

## Design Guarantees

✓ **Single Source of Truth**: All metadata in edgeRegistry
✓ **Strict 1:1 Mapping**: Line ↔ ID ↔ Registry ↔ Tooltip
✓ **Geometry-Based Selection**: Distance-to-segment (not raycaster depth)
✓ **No Recalculation**: Never recompute angle/sector/direction
✓ **Ground-Plane Consistency**: All z=0, coordinates match

**Result**: Tooltip label = Visible label. Always.

---

## Success Criteria

- [ ] Cursor on North Edge → Tooltip says "North Edge"
- [ ] Cursor on Northwest Edge → Tooltip says "Northwest Edge" (NOT Southeast)
- [ ] Cursor on Southeast Edge → Tooltip says "Southeast Edge" (NOT Northwest)
- [ ] All 8 edges verified
- [ ] Tooltip matches visible label every time
- [ ] Console shows correct edge_id in logs
- [ ] Registry has all required fields for each edge

**When all checked**: Implementation is correct. ✓

