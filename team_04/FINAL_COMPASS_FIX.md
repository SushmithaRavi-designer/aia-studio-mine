# TerraPilot Final Compass & Ground Plane Fix

## All Issues Resolved

### **1. Label Placement Fixed**
✅ Labels now sit on flat XY ground plane (z=0)
✅ No more floating in Z-axis
✅ Positioned 1.3× distance from centroid (outward from polygon)
✅ Clean placement that doesn't overlap edges

### **2. Compass Angle Formula Corrected**
✅ Changed from `atan2(vy, vx)` to `atan2(vx, vy)`
✅ Now measures angle clockwise from TRUE NORTH
✅ 0°=North, 90°=East, 180°=South, 270°=West (geographic compass)
✅ Northwest and Southeast now correctly distinguished

### **3. Three.js Coordinate System Clarified**
✅ Ground plane: XY with Z=0
✅ +X = East
✅ +Y = North  
✅ +Z = Vertical height (up)
✅ Camera positioned at -Y (south) looking toward +Y (north)

---

## Detailed Fixes

### **Fix 1: Ground Plane Mapping**

**Before (WRONG)**:
```javascript
const toWorld = (lx, ly) => [lx, 0, ly];  // Uses Z for north!
label.position.set(wmx, wmy, wmz + 12);   // Adds height to Z
```

**After (CORRECT)**:
```javascript
const toWorld = (lx, ly) => [lx, ly, 0];  // XY ground plane, z=0

// Label positioned outward from centroid on ground
const labelDist = dist * 1.3;
const labelX = c[0] + (vx / dist) * labelDist;
const labelY = c[1] + (vy / dist) * labelDist;
const [labelWx, labelWy, labelWz] = toWorld(labelX, labelY);
label.position.set(labelWx, labelWy, 0);  // Z=0 = ground plane
```

### **Fix 2: Compass Angle Formula**

**Math Background**:
```
Standard atan2(y, x) measures angle counter-clockwise from +X axis:
  - atan2(0, 1) = 0° (pointing +X / EAST)
  - atan2(1, 0) = 90° (pointing +Y / NORTH)
  - atan2(0, -1) = 180° (pointing -X / WEST)
  - atan2(-1, 0) = -90° = 270° (pointing -Y / SOUTH)

Geographic compass measures angle clockwise from North:
  - 0° = NORTH
  - 90° = EAST
  - 180° = SOUTH
  - 270° = WEST

To convert: use atan2(vx, vy) instead of atan2(vy, vx)
```

**Before (WRONG)**:
```javascript
// atan2(vy, vx) measures from +X (east) counter-clockwise
function compassAngle(vx, vy) {
  let ang = Math.atan2(vy, vx) * (180 / Math.PI);
  if (ang < 0) ang += 360;
  return ang;
  // 0° means pointing EAST, not NORTH!
}
```

**After (CORRECT)**:
```javascript
// atan2(vx, vy) measures from +Y (north) clockwise
function compassAngle(vx, vy) {
  let ang = Math.atan2(vx, vy) * (180 / Math.PI);
  if (ang < 0) ang += 360;
  return ang;
  // 0° means pointing NORTH ✓
  // 90° means pointing EAST ✓
  // 180° means pointing SOUTH ✓
  // 270° means pointing WEST ✓
}
```

**Test Case - Vector pointing Northwest**:
```
Edge midpoint: [400, 750]
Centroid: [500, 600]
Vector: vx = -100 (west), vy = +150 (north)

OLD formula: atan2(+150, -100) ≈ 124°
  - 124° falls in: SOUTHEAST sector (112.5°-157.5°) ✗ WRONG!

NEW formula: atan2(-100, +150) ≈ -33.7° = 326.3°
  - 326.3° falls in: NORTHWEST sector (292.5°-337.5°) ✓ CORRECT!
```

### **Fix 3: Sector Boundaries (VERIFIED CORRECT)**

```javascript
// Compass sectors remain unchanged - they were correct!
// Just needed the right angle formula to feed them.

const COMPASS_SECTORS = [
  { label: "North",     lo: 337.5, hi: 22.5,  center: 0 },     // ±22.5° from north
  { label: "Northeast", lo: 22.5,  hi: 67.5,  center: 45 },    // 45° (between N and E)
  { label: "East",      lo: 67.5,  hi: 112.5, center: 90 },    // 90° (east)
  { label: "Southeast", lo: 112.5, hi: 157.5, center: 135 },   // 135° (between E and S)
  { label: "South",     lo: 157.5, hi: 202.5, center: 180 },   // 180° (south)
  { label: "Southwest", lo: 202.5, hi: 247.5, center: 225 },   // 225° (between S and W)
  { label: "West",      lo: 247.5, hi: 292.5, center: 270 },   // 270° (west)
  { label: "Northwest", lo: 292.5, hi: 337.5, center: 315 },   // 315° (between W and N)
];
```

---

## Verification Tests

### **Test: Vector pointing North**
```
vx = 0, vy = +200
angle = atan2(0, 200) = 0°
sector: North (337.5° to 22.5°, contains 0°) ✓
```

### **Test: Vector pointing Northeast**
```
vx = +100, vy = +100
angle = atan2(100, 100) = 45°
sector: Northeast (22.5° to 67.5°, contains 45°) ✓
```

### **Test: Vector pointing Northwest** (The bug case!)
```
vx = -100, vy = +150
angle = atan2(-100, 150) ≈ -33.7° = 326.3°
sector: Northwest (292.5° to 337.5°, contains 326.3°) ✓
```

### **Test: Vector pointing Southeast**
```
vx = +150, vy = -100
angle = atan2(150, -100) ≈ 123.7°
sector: Southeast (112.5° to 157.5°, contains 123.7°) ✓
```

### **Test: Vector pointing Southwest**
```
vx = -100, vy = -150
angle = atan2(-100, -150) ≈ 213.7°
sector: Southwest (202.5° to 247.5°, contains 213.7°) ✓
```

---

## How to Test the Fix

### **1. Reload Browser**
```
http://127.0.0.1:8000/
```

### **2. Confirm Site Boundary**
- Enter location
- Draw boundary
- Confirm boundary

### **3. Navigate to Context**
- Wait for urban context analysis to complete

### **4. Enable Debug Visualization**
```javascript
window.__ctxDebug(true)
```

### **5. Verify Label Placement**
- All labels should be on the ground plane (XY surface)
- NO labels floating vertically in the air
- Labels positioned 1.3× distance from centroid
- All edge midpoints marked with magenta spheres ON GROUND

### **6. Verify Compass Directions**
- Green axis: TRUE NORTH (+Y direction, backward)
- Red axis: TRUE EAST (+X direction, right)
- Dark arrows: South (-Y) and West (-X)
- All vectors on ground plane

### **7. Test Specific Edges**

**Northwest Edge**:
- Cyan vector points: UP-LEFT (toward negative X, positive Y)
- Label says: "Northwest"
- Vector components: vx < 0 (west), vy > 0 (north) ✓

**Southeast Edge**:
- Cyan vector points: DOWN-RIGHT (toward positive X, negative Y)
- Label says: "Southeast"
- Vector components: vx > 0 (east), vy < 0 (south) ✓

**Southwest Edge**:
- Cyan vector points: DOWN-LEFT (toward negative X, negative Y)
- Label says: "Southwest"
- Vector components: vx < 0 (west), vy < 0 (south) ✓

**Northeast Edge**:
- Cyan vector points: UP-RIGHT (toward positive X, positive Y)
- Label says: "Northeast"
- Vector components: vx > 0 (east), vy > 0 (north) ✓

### **8. Run Alignment Check**
```javascript
window.__ctxCompareDebug()
```

Should show all edges with ✓ marks.

### **9. Check Edge Report**
```javascript
window.__ctxEdges()
```

Verify that:
- Vector values match expected signs (vx<0 for west, etc.)
- Angle is between 0-360°
- Sector assignment matches vector direction

---

## Files Changed

| File | Change |
|------|--------|
| `contextView.js` | Fixed `toWorld()` to use XY ground plane (z=0); updated label positioning to sit on ground plane with outward offset; updated debug messages |
| `overpass.js` | Changed `compassAngle()` from `atan2(vy,vx)` to `atan2(vx,vy)` to measure from north clockwise; updated comments to explain geographic compass convention |

---

## Summary of Fixes

| Issue | Cause | Fix | Result |
|-------|-------|-----|--------|
| Labels floating in Z | `toWorld()` mapped to `[x,0,y]` | Changed to `[x,y,0]` | Labels on ground plane ✓ |
| Northwest ↔ Southeast swapped | Wrong angle formula | Changed to `atan2(vx,vy)` | Angles now compass-correct ✓ |
| Unclear coordinate system | Ambiguous mapping | Clarified: Ground=XY, +Y=North | System now unambiguous ✓ |

---

## Geographic Compass Convention

The fix implements proper geographic compass convention:

```
         N (0°)
         ↑
    NW   |   NE
   315° 45°
      ╲ | ╱
       ╲|╱
W(270°)─┼─E(90°)
       ╱|╱
      ╱ | ╲
   225° 135°
    SW   |   SE
         ↓
         S (180°)
```

All angles measured clockwise from North (0°).
All vectors use local coordinates: vx=east, vy=north.
All visualization places objects on XY ground plane (z=0).

**The system now has single, consistent, geographic north-based edge naming and positioning.**
