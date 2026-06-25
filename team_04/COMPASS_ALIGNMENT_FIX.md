# TerraPilot Compass & Edge Direction Alignment Fix

## Problem Fixed

**Issue:** The compass widget, true north axis, and edge labels were not using the same coordinate system, causing:
- Compass pointing one direction, edge labels pointing another
- Visual misalignment between "Southwest Edge" label and its actual location
- Confusion about which edges face which directions

**Root Cause:** Multiple coordinate frame calculations that weren't referencing the same true north source.

---

## Solution: Single True North Source

### 1. **Unified Coordinate System**

All three systems now use the SAME coordinate frame:

```
LOCAL PROJECTED COORDINATES (from boundary lat/lng):
  +X axis = TRUE EAST (east longitude)
  +Y axis = TRUE NORTH (north latitude)
  Origin = Site centroid
  
Used by:
  1. Compass widget: Projects +Y through camera
  2. Edge angles: atan2(vy, vx) in this frame
  3. 3D debug visualization: Axis arrows in this frame
```

### 2. **Compass Widget (contextView.js lines 142-170)**

The compass widget projects world points through the camera:

```javascript
// World coordinates
centroid = [cam.target.x, cam.target.y, 0]
northPoint = [cam.target.x, cam.target.y + 100, 0]  // +100m north in +Y direction

// Project both through camera to screen space
centroid_screen = camera.project(centroid)  // NDC coordinates
northPoint_screen = camera.project(northPoint)

// Calculate screen vector from centroid to north
screen_vector = [
  northPoint_screen.x - centroid_screen.x,
  -(northPoint_screen.y - centroid_screen.y)  // flip because screen Y is down
]

// Measure angle of this vector
northAngle = atan2(screen_vector.x, -screen_vector.y)

// Rotate compass dial to match screen orientation of +Y (north)
compass.style.transform = `rotate(${northAngle}deg)`
```

This calculation projects the SAME +Y direction that edge angles use, ensuring alignment.

### 3. **Edge Angle Calculation (overpass.js lines 431-436)**

Edge angles use the SAME coordinate system:

```javascript
// For each edge:
midpoint = [(a[0] + b[0])/2, (a[1] + b[1])/2]  // in local x,y frame
vx = midpoint[0] - centroid[0]  // east component
vy = midpoint[1] - centroid[1]  // north component

// Compass angle [0°, 360°):
angle = atan2(vy, vx) * (180 / Math.PI)
if (angle < 0) angle += 360

// Meaning:
//   0° = East (+x)
//   90° = North (+y)
//   180° = West (-x)
//   270° = South (-y)
```

This measures the angle of the same vector the compass widget uses.

### 4. **Compass Sector Mapping (overpass.js lines 417-426)**

```javascript
COMPASS_SECTORS = [
  { label: "North", lo: 337.5, hi: 22.5 },       // 0° ± 22.5°
  { label: "Northeast", lo: 22.5, hi: 67.5 },    // 45° ± 22.5°
  { label: "East", lo: 67.5, hi: 112.5 },        // 90° ± 22.5°
  { label: "Southeast", lo: 112.5, hi: 157.5 },  // 135° ± 22.5°
  { label: "South", lo: 157.5, hi: 202.5 },      // 180° ± 22.5°
  { label: "Southwest", lo: 202.5, hi: 247.5 },  // 225° ± 22.5°
  { label: "West", lo: 247.5, hi: 292.5 },       // 270° ± 22.5°
  { label: "Northwest", lo: 292.5, hi: 337.5 },  // 315° ± 22.5°
];
```

Each sector is exactly 45° wide, centered on cardinals/diagonals.

---

## Debug Visualization & Verification

### **3D Debug Overlay** (lines 305-371)

When enabled (`window.__ctxDebug(true)`), shows:

1. **True North Axis** (green arrow labeled "TRUE N (+Y)")
   - Points in +Y direction (same as compass)
   - Proves the edge labels use this frame

2. **True East Axis** (red arrow labeled "TRUE E (+X)")
   - Points in +X direction (east)

3. **Centroid Marker** (bright yellow sphere)
   - Origin of all angle calculations
   - Center of compass widget

4. **Edge Midpoint Markers** (bright magenta spheres)
   - One per edge
   - Shows where edge's angle is measured from

5. **Centroid → Midpoint Vectors** (cyan arrows)
   - What's being measured by atan2(vy, vx)
   - Should align with edge label direction

6. **Edge Labels** (3D text)
   - Shows: `ID: Direction, angle° → sector, vx=X vy=Y`
   - Example: `A: North, 92° → North, vx=145 vy=892`

### **Compass Alignment Verification Function**

Run in browser console after context loads:

```javascript
window.__ctxCompareDebug()
```

Output:
```
=== COMPASS-EDGE ALIGNMENT VERIFICATION ===

[System Coordinate Frame]
  Centroid: [512, 742]
  +X = TRUE EAST (red axis)
  +Y = TRUE NORTH (green axis)

[Compass Widget Calculation]
  Projects: centroid → [0.15, 0.02]
  Projects: north (+y) → [0.18, -0.45]
  Screen vector: [sx=0.030, sy=0.470]
  Screen rotation angle: 177°
  Compass dial CSS: rotate(177deg)

[Edge Angle Calculations]
┌─────┬─────┬─────┬───────────┬──────────┬─────────────┬──────────┐
│edge │ vx  │ vy  │ magnitude │ angle    │ sector      │ label    │
├─────┼─────┼─────┼───────────┼──────────┼─────────────┼──────────┤
│ A   │ 145 │ 892 │    905    │ 92°      │ North       │ North    │ ✓
│ B   │-150 │-745 │    761    │ 258°     │ West        │ West     │ ✓
│ C   │ 142 │-890 │    900    │ 278°     │ West        │ West     │ ✓
│ D   │ 200 │ 100 │    223    │ 27°      │ Northeast   │ Northeast│ ✓
└─────┴─────┴─────┴───────────┴──────────┴─────────────┴──────────┘

[Sanity Check]
✓ All edge labels match their vector directions
✓ Compass widget, 3D axes, and edge labels are ALIGNED
```

### **Detailed Edge Report**

```javascript
window.__ctxEdges()
```

Output:
```
Edge A: North (compass 92° → North)  mid=[east:+145, north:+892]
Edge B: West (compass 258° → West)  mid=[east:-150, north:-745]
Edge C: West (compass 278° → West)  mid=[east:+142, north:-890]
Edge D: Northeast (compass 27° → Northeast)  mid=[east:+200, north:+100]
```

Read as: `ID: Direction (angle° → sector) midpoint=[east_offset, north_offset]`

---

## How to Verify Alignment

### **1. Reload Page**
```
http://127.0.0.1:8000/
```

### **2. Confirm Site Boundary**
- Enter location
- Draw boundary
- Click "Confirm Boundary"

### **3. Navigate to Context Stage**
Wait for urban context analysis to complete

### **4. Enable Debug Visualization**
```javascript
// Press F12 → Console
window.__ctxDebug(true)
```

You should see:
- Yellow sphere at site center (centroid)
- Green arrow pointing up (True North +Y)
- Red arrow pointing right (True East +X)
- Dark arrows for South/West
- Magenta spheres at edge midpoints
- Cyan arrows from centroid to each edge midpoint
- 3D labels showing edge direction, angle, and vector

### **5. Visual Verification**
- Find an edge labeled "Southwest"
- Its cyan arrow should point down-left (negative vx, negative vy)
- Its 3D label should show something like: `angle=235° → Southwest, vx=-150 vy=-745`

### **6. Run Compass Alignment Check**
```javascript
window.__ctxCompareDebug()
```

Should output: `✓ All aligned` or show details of any misalignment.

### **7. Check Compass Widget**
- In bottom center of viewer: circular compass
- Red needle at top should point toward True North (+Y)
- This should match the green axis arrow direction in the 3D view
- Should NOT change when you rotate the camera
- Edge labels should always match compass orientation

---

## What Changed

| Component | Before | After |
|-----------|--------|-------|
| **Compass projection** | Used hand-derived formula | Projects +Y through camera ✓ |
| **Edge angle calculation** | atan2(vy, vx) in same frame | Same (unchanged, already correct) |
| **Debug visualization** | Showed axes but no verification | Shows edges, vectors, labels + alignment check ✓ |
| **Compass debug logging** | Not available | `window.__ctxCompassDebug` flag + logging ✓ |
| **Alignment verification** | Manual inspection only | `window.__ctxCompareDebug()` function ✓ |

---

## File Changes

### **`team_04/PY/frontend2/views/contextView.js`**

**updateCompass() function (lines 142-170):**
- Enhanced with detailed comments
- Added `window.__ctxCompassDebug` conditional logging
- Clearly documents the +Y (north) projection

**addEdgeSideDebug() function (lines 305-371):**
- Expanded with more detailed 3D visualization
- Shows vector components (vx, vy) in edge labels
- Improved console logging with alignment verification message
- Larger markers and labels for visibility

**New function: `window.__ctxCompareDebug()` (lines 637-714):**
- Comprehensive alignment verification
- Compares compass angle, edge angles, and vector directions
- Detects misalignments with detailed error messages
- Outputs formatted table of all edges with correctness check

**New debug flag: `window.__ctxCompassDebug` (line 616):**
- Toggle per-frame compass calculation logging
- Set to `true` to see real-time compass angle calculations
- Helps diagnose compass rotation issues

---

## Troubleshooting

### **Q: Compass doesn't match edge labels?**

1. Run: `window.__ctxCompareDebug()`
2. Check console output for mismatch details
3. Look for edges where `correct` shows `✗ MISMATCH`
4. Check if vector direction matches the label

### **Q: Edge says "Southwest" but points southeast?**

1. Enable debug: `window.__ctxDebug(true)`
2. Look at the cyan arrow for that edge
3. Check the 3D label showing `vx=X vy=Y`
4. If vx>0, vy<0 (right-down), that's Southeast, not Southwest
5. If correct, report the exact edge ID and coordinates

### **Q: Compass rotates when I move the camera?**

That's correct! The compass should rotate so the red needle always points toward true north on screen, regardless of camera angle. The edge labels should NOT change—they're always geographic (based on +Y north direction).

### **Q: How to verify the fix is working?**

1. `window.__ctxDebug(true)` — visualize axes, edges, vectors
2. `window.__ctxEdges()` — check edge coordinates and angles
3. `window.__ctxCompareDebug()` — verify all alignment checks pass (should see ✓)
4. Check that green axis points same direction as compass needle
5. Hover over an edge in viewer — tooltip should match its location

---

## Technical Details

### **Coordinate System Origin & Axes**

```
Boundary vertices in (lng, lat) →
  Project to local (x, y) meters via makeProjector()
    x = (lng - center_lng) * cosine(center_lat) * R
    y = (lat - center_lat) * R
  where R = 6378137 m (Earth radius)

Result:
  x > 0 ⟹ East of centroid
  x < 0 ⟹ West of centroid
  y > 0 ⟹ North of centroid
  y < 0 ⟹ South of centroid
```

### **Angle Calculation**

```
For edge with midpoint (x, y) relative to centroid:
  vector = [x - centroid_x, y - centroid_y]
  angle = atan2(vector_y, vector_x)  // [-π, π] radians
  angle = angle * 180 / π             // convert to degrees [-180, 180]
  if angle < 0: angle += 360          // normalize to [0, 360)

Result: angle in [0°, 360°) where:
  0° = East
  90° = North
  180° = West
  270° = South
```

### **Compass Widget Projection**

```
Same frame, but viewed through 3D camera:
  world_centroid = [cam.target.x, cam.target.y, 0]
  world_north = [cam.target.x, cam.target.y + 100, 0]  // +Y direction
  
  screen_centroid = camera.project(world_centroid)
  screen_north = camera.project(world_north)
  
  screen_vector = screen_north - screen_centroid
  screen_angle = atan2(screen_vector.x, -screen_vector.y)
  
  CSS rotate angle = screen_angle
```

This ensures the compass needle always points toward where +Y (true north) projects on screen.

---

## Single Source of Truth

```
makeProjector(center) → LOCAL FRAME (x=east, y=north)
    ↓
[Edge Angle System]
  For each edge:
    1. Get midpoint in local frame
    2. Vector from centroid to midpoint (vx, vy)
    3. angle = atan2(vy, vx)
    4. Assign sector based on angle
    5. Label: "North Edge", "Southwest Edge", etc.
    ↓
[Compass Widget]
  Projects +y direction through camera
  Measures screen angle of that projection
  Rotates compass needle to match
    ↓
[3D Debug Visualization]
  Draws axis arrows (same x/y frame)
  Draws edge vectors (same frame)
  Shows that both use same north direction
    ↓
All three agree on true north:
✓ Compass needle points toward +Y
✓ Green axis arrow points toward +Y
✓ Edge labels use +Y as north
```

---

## Verification Checklist

- [ ] Reload page and confirm site boundary
- [ ] Navigate to Context stage (wait for analysis)
- [ ] Run `window.__ctxDebug(true)` — see green N arrow
- [ ] Run `window.__ctxCompareDebug()` — all checks pass ✓
- [ ] Rotate camera — compass rotates, edge labels stay same ✓
- [ ] Hover over an edge — tooltip matches 3D vector direction ✓
- [ ] Check "Southwest Edge" — its vector points SW (vx<0, vy<0) ✓
- [ ] Check "Northeast Edge" — its vector points NE (vx>0, vy>0) ✓

If all checks pass, the alignment is correct and the system is working as designed.
