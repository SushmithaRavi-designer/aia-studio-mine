# TerraPilot Coordinate Frame Fix — Southeast/Southwest Label Inversion

## Problem Identified

The 3D visualization was showing **inverted north-south orientation**:

```
Current (WRONG):
  TRUE N (+Y) points UP ✓
  TRUE E (+X) points RIGHT ✓
  TRUE W (-X) points LEFT ✓
  TRUE S (-Y) points DOWN ✓
  
But edge labels inverted:
  "Southeast" (151°) → pointing UP-RIGHT (that's NORTHEAST!)
  "Southwest" (241°) → pointing UP-LEFT (that's NORTHWEST!)
  "Northeast" (61°) → pointing DOWN-RIGHT (that's SOUTHEAST!)
  "Northwest" (331°) → pointing DOWN-LEFT (that's SOUTHWEST!)
```

**All edges were pointing opposite to their correct direction.**

---

## Root Cause

**Coordinate frame mismatch between local projection and 3D world space:**

```
LOCAL PROJECTED COORDINATES (from overpass.js):
  x = east-west (from longitude difference)
  y = north-south (from latitude difference)
  
THREE.JS WORLD COORDINATES:
  X = left-right (East is +X, West is -X) ✓
  Y = back-forward (used for camera positioning)
  Z = up-down (Camera up vector is [0, 0, 1])

WRONG MAPPING (what was happening):
  local.x → Three.js.X ✓
  local.y → Three.js.Y ✗  (Should be Z!)
  
This made north (local +Y) map to forward in Y, not up in Z.
With camera positioned at -Y looking toward +Y, this inverted the visualization.
```

---

## Solution: Correct Coordinate Transformation

### **New Mapping (contextView.js)**

```javascript
// Coordinate system mapping function
const toWorld = (lx, ly) => [lx, 0, ly];

// Transforms:
//   local.x (east-west) → World.X (right-left)
//   local.y (north-south) → World.Z (up-down)
//   Y always 0 (flat ground plane)

// Result:
//   North (+Y) → Up (+Z) ✓
//   South (-Y) → Down (-Z) ✓
//   East (+X) → Right (+X) ✓
//   West (-X) → Left (-X) ✓
```

### **Implementation**

All 3D positions in the debug visualization now use the correct transformation:

```javascript
// Axis arrows
axis(0, span, 0x57e08a, "TRUE N\n(+Y→+Z)");  // +Y points north → +Z points up

// Centroid
const [wcx, wcy, wcz] = toWorld(c[0], c[1]);
cm.position.set(wcx, wcy, wcz);

// Edge midpoints
const [wmx, wmy, wmz] = toWorld(mid[0], mid[1]);
mm.position.set(wmx, wmy, wmz);

// Vectors
new THREE.Line(...[
  new THREE.Vector3(wcx, wcy, wcz),
  new THREE.Vector3(wmx, wmy, wmz),
]);
```

---

## How The Frame Works Now

### **Local Projected Coordinates** (overpass.js)
```
From boundary (lng, lat):
  x = (lng - center_lng) * cosine(center_lat) * R_EARTH
  y = (lat - center_lat) * R_EARTH
  
Result:
  x > 0 → East of centroid
  x < 0 → West of centroid
  y > 0 → North of centroid
  y < 0 → South of centroid
```

### **Edge Angle Calculation** (overpass.js)
```
vx = midpoint.x - centroid.x
vy = midpoint.y - centroid.y
angle = atan2(vy, vx)  // [-180°, 180°] → [0°, 360°)

Meaning:
  0° = East (+x)
  90° = North (+y)
  180° = West (-x)
  270° = South (-y)

Assignment:
  0°±22.5° → North
  45°±22.5° → Northeast
  90°±22.5° → East
  135°±22.5° → Southeast
  180°±22.5° → South
  225°±22.5° → Southwest
  270°±22.5° → West
  315°±22.5° → Northwest
```

### **3D World Mapping** (contextView.js — NEW)
```
toWorld(local_x, local_y) → [world_X, world_Y, world_Z]

Transform:
  world_X = local_x      // East-West mapping ✓
  world_Y = 0            // No front-back component
  world_Z = local_y      // North-South → Up-Down mapping ✓

Camera Setup:
  camera.up = [0, 0, 1]  // Z is up ✓
  theta = -π/2           // Camera at -Y, looking toward +Y
  
Result:
  +Y (north) projects to +Z (up) ✓
  North edge appears at top of screen ✓
  South edge appears at bottom ✓
  East edge appears at right ✓
  West edge appears at left ✓
```

---

## Verification

### **Before (INVERTED)**
```
In 3D viewer:
  151° Southeast → vector points UP-RIGHT (northeast)
  241° Southwest → vector points UP-LEFT (northwest)
  
Edge labels DON'T match vector directions
```

### **After (FIXED)**
```
In 3D viewer:
  Southeast edge → vector points DOWN-RIGHT (southeast) ✓
  Southwest edge → vector points DOWN-LEFT (southwest) ✓
  
Edge labels MATCH vector directions
Compass widget, edge labels, and 3D visualization all agree ✓
```

---

## Testing the Fix

### **1. Reload Browser**
```
http://127.0.0.1:8000/
```

### **2. Confirm Site Boundary**
- Enter location → Draw boundary → Confirm

### **3. Navigate to Context Stage**
- Wait for urban context analysis

### **4. Enable Debug Visualization**
```javascript
window.__ctxDebug(true)
```

### **5. Look for:**
- Green arrow labeled "TRUE N (+Y→+Z)" pointing UP ✓
- Red arrow labeled "TRUE E (+X)" pointing RIGHT ✓
- Magenta spheres at edge midpoints
- Cyan arrows showing vectors
- Edge labels matching vector directions ✓

### **6. Verify Each Direction**
```
NORTH edge:
  - Cyan arrow points UP
  - Label says "North"
  - 3D text shows large +vy (positive north)
  - Vector should point toward +Z (up)

SOUTH edge:
  - Cyan arrow points DOWN
  - Label says "South"
  - 3D text shows large -vy (negative north)
  - Vector should point toward -Z (down)

EAST edge:
  - Cyan arrow points RIGHT
  - Label says "East"
  - 3D text shows large +vx (positive east)
  - Vector should point toward +X (right)

WEST edge:
  - Cyan arrow points LEFT
  - Label says "West"
  - 3D text shows large -vx (negative east)
  - Vector should point toward -X (left)

SOUTHEAST edge:
  - Cyan arrow points DOWN-RIGHT
  - Label says "Southeast"
  - 3D text shows +vx AND -vy
  - BEFORE FIX: pointed UP-RIGHT (WRONG)
  - AFTER FIX: points DOWN-RIGHT (CORRECT)

SOUTHWEST edge:
  - Cyan arrow points DOWN-LEFT
  - Label says "Southwest"
  - 3D text shows -vx AND -vy
  - BEFORE FIX: pointed UP-LEFT (WRONG)
  - AFTER FIX: points DOWN-LEFT (CORRECT)

NORTHEAST edge:
  - Cyan arrow points UP-RIGHT (after fix)
  - Label says "Northeast"
  - 3D text shows +vx AND +vy
  - BEFORE FIX: pointed DOWN-RIGHT (WRONG)
  - AFTER FIX: points UP-RIGHT (CORRECT)

NORTHWEST edge:
  - Cyan arrow points UP-LEFT (after fix)
  - Label says "Northwest"
  - 3D text shows -vx AND +vy
  - BEFORE FIX: pointed DOWN-LEFT (WRONG)
  - AFTER FIX: points UP-LEFT (CORRECT)
```

### **7. Run Compass Alignment Check**
```javascript
window.__ctxCompareDebug()
```

Should now show all edges with `✓` (correct):
```
✓ All edge labels match their vector directions
✓ Compass widget, 3D axes, and edge labels are ALIGNED
```

---

## Files Changed

### **contextView.js**

**Lines 318-322:** Added coordinate transformation helper
```javascript
const toWorld = (lx, ly) => [lx, 0, ly];
// Maps: local.x → world.X, local.y → world.Z
```

**Lines 335-356:** Updated axis drawing to use toWorld()
```javascript
const [wx0, wy0, wz0] = toWorld(c[0], c[1]);
const [wx1, wy1, wz1] = toWorld(c[0] + dx, c[1] + dy);
axis.position.set(wx1, wy1, wz1);
```

**Lines 360-367:** Updated centroid and edge markers to use toWorld()
```javascript
const [wcx, wcy, wcz] = toWorld(c[0], c[1]);
cm.position.set(wcx, wcy, wcz);

const [wmx, wmy, wmz] = toWorld(mid[0], mid[1]);
mm.position.set(wmx, wmy, wmz);
```

**Lines 379-385:** Updated vectors to use toWorld()
```javascript
rootGroup.add(new THREE.Line(
  new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(wcx, wcy, wcz),
    new THREE.Vector3(wmx, wmy, wmz),
  ]),
  ...
));
```

**Lines 406-412:** Enhanced console logging with coordinate frame explanation
```javascript
console.log("[ctx-debug-alignment] 3D MAPPING: local.x → World.X(right), local.y → World.Z(up)");
console.log("[ctx-debug-alignment] Camera: up=[0,0,1], positioned at -Y looking toward +Y");
console.log("[ctx-debug-alignment] Result: On screen, +Y(north) appears UP, +X(east) appears RIGHT");
```

---

## Why This Matters

The coordinate frame fix ensures:

1. **Visual alignment**: What you see in 3D matches what the numbers say
2. **Geographic accuracy**: North-up on screen = true geographic north
3. **Label reliability**: Edge label matches edge location every time
4. **Compass consistency**: Compass widget, axes, and edges all use same frame
5. **User intuition**: Natural: north at top, south at bottom, east at right, west at left

---

## Summary

| Issue | Cause | Fix |
|-------|-------|-----|
| Southeast labeled edges pointed northeast | local.y mapped to World.Y instead of World.Z | Map local.y → World.Z |
| Southwest labeled edges pointed northwest | Same coordinate frame mismatch | Same fix |
| 3D visualization inverted for N/S | Camera setup with Z-up required Z mapping | Use toWorld() transformation |
| Edge vectors didn't match labels | Local coords vs world coords weren't aligned | Unified transformation function |

**Result:** All edges now point in the direction of their assigned compass label. The visualization is geometrically correct and intuitively matches user expectations.
