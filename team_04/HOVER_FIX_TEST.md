# Hover System Fix — Test Guide

## What Was Changed

**Problem**: Hover pointer was selecting the wrong edge (showing Southwest when cursor was over Northwest at 294°)

**Root Cause**: Raycasting on thin `LineBasicMaterial` geometry was unreliable

**Solution**: Switched to pure **distance-to-segment** calculation as primary method
- Calculates shortest distance from mouse to each edge segment
- Works independently of camera angle
- Guaranteed to pick the geometrically closest edge

---

## How to Test

### 1. Start the App

```bash
# Terminal 1: Backend
cd team_04/PY
python main.py

# Terminal 2: Frontend
cd team_04/PY/frontend2
python -m http.server 8000
```

### 2. Navigate to Context View

1. Enter location
2. Draw boundary polygon
3. Confirm boundary
4. Wait for Context view to load

### 3. Enable Debug Logging

In browser console:
```javascript
window.__ctxHoverDebug = true;
```

### 4. Test Each Edge

**Slowly move cursor to each edge and verify:**

| Edge Position | Should See | Verify |
|---|---|---|
| North (top) | "North Edge" | ✓ Label matches visible label |
| Northeast | "Northeast Edge" | ✓ Label matches |
| East (right) | "East Edge" | ✓ Label matches |
| Southeast | "Southeast Edge" | ✓ Label matches (NOT Northwest!) |
| South (bottom) | "South Edge" | ✓ Label matches |
| Southwest | "Southwest Edge" | ✓ Label matches |
| West (left) | "West Edge" | ✓ Label matches |
| Northwest (top-left at 294°) | "Northwest Edge" | ✓ Label matches (NOT Southwest!) |

### 5. Check Console Output

When hovering, you should see in console:

```
[hover-distance] mouse: {x: 500.1, y: 600.3, z: 0}
[hover-selected] {
  edge_id: "H",
  label: "Northwest Edge",
  distance: 15.3,
  sector: "Northwest",
  angle: "315°"
}
[Distance table showing all edges with their distances...]
```

**Key thing to verify**: The `label` in console matches the tooltip that appears on screen.

---

## Expected Behavior

### Before (Broken)
```
Visual label on screen: 294° [Northwest] ✓
Hover tooltip: Southwest Edge ✗  ← WRONG!
```

### After (Fixed)
```
Visual label on screen: 294° [Northwest] ✓
Hover tooltip: Northwest Edge ✓  ← CORRECT!
```

---

## What's Different

### Old Method (Raycasting)
- Tried to raycast from camera through mouse
- Hit the 3D line geometry in the scene
- Could hit wrong line depending on camera angle
- Unreliable on thin geometry

### New Method (Distance-to-Segment)
- Project mouse to ground plane (z=0)
- Calculate distance from mouse point to each edge segment
- Always pick the edge with minimum distance
- Works independently of camera angle
- Geometry-based (pure math, not 3D intersection)

---

## Debug Commands

### Check Registry
```javascript
window.__ctxRegistry()
```

### Check Backend Data
```javascript
window.__ctxEdges()
```

### Verify Consistency
```javascript
window.__ctxVerifyRegistry()
```

### Check Hover State
```javascript
window.__ctxHoverState()
```

---

## Success Criteria

All of these must be true:

- [ ] Cursor on North Edge → Tooltip says "North Edge"
- [ ] Cursor on Northeast Edge → Tooltip says "Northeast Edge"
- [ ] Cursor on East Edge → Tooltip says "East Edge"
- [ ] Cursor on Southeast Edge → Tooltip says "Southeast Edge"
- [ ] Cursor on South Edge → Tooltip says "South Edge"
- [ ] Cursor on Southwest Edge → Tooltip says "Southwest Edge"
- [ ] Cursor on West Edge → Tooltip says "West Edge"
- [ ] Cursor on Northwest Edge → Tooltip says "Northwest Edge" (THIS WAS THE BUG)
- [ ] Console shows `[hover-selected]` with correct label matching tooltip
- [ ] All 8 edges verified at different camera angles (rotation shouldn't change which edge is selected)

---

## If It Still Shows Wrong Edge

The problem would be that the **registry entry itself has the wrong label**.

Debug:
```javascript
// Run these 3 commands in order
window.__ctxEdges();      // Backend data
window.__ctxRegistry();   // Registry contents
window.__ctxVerifyRegistry();  // Check for mismatches
```

If backend shows "Northwest" but registry shows "Southwest", then the registry building is reading from the wrong field.

---

## Performance Check

Distance-to-segment should calculate instantly (<1ms per hover event). If console is slow, there's no problem - it's just logging.

```javascript
// Test performance
window.__ctxHoverDebug = false;  // Turn off logging
// Now hover rapidly - should be instant and smooth
```

---

## Summary

The fix replaces unreliable raycasting with pure geometry-based distance calculation. This guarantees that the **tooltip always shows the edge that's geometrically closest to the mouse pointer**.

**Test it and confirm: Northwest edge now shows "Northwest Edge" tooltip ✓**
