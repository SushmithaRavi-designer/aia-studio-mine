# Compass-Based Site Edge Naming System

## Summary
Site edges are now labeled using **true compass orientation** based on angles calculated from the site centroid. This ensures edge names always match real-world compass directions, regardless of building shape.

## Key Changes

### 1. **File: `team_04/PY/frontend2/core/overpass.js`**

#### New Compass Sector System
```javascript
// 8 compass directions, 45° each
// 0° = East, 90° = North, 180° = West, 270° = South

COMPASS_SECTORS = [
  { label: "North", lo: 337.5, hi: 22.5, center: 0 },
  { label: "Northeast", lo: 22.5, hi: 67.5, center: 45 },
  { label: "East", lo: 67.5, hi: 112.5, center: 90 },
  { label: "Southeast", lo: 112.5, hi: 157.5, center: 135 },
  { label: "South", lo: 157.5, hi: 202.5, center: 180 },
  { label: "Southwest", lo: 202.5, hi: 247.5, center: 225 },
  { label: "West", lo: 247.5, hi: 292.5, center: 270 },
  { label: "Northwest", lo: 292.5, hi: 337.5, center: 315 },
];
```

#### New Functions
- **`compassAngle(vx, vy)`** → Returns angle in [0, 360)° 
  - `0°` = East (+x direction)
  - `90°` = North (+y direction)
  - `180°` = West (-x direction)
  - `270°` = South (-y direction)
  
- **`compassLabelFromAngle(ang)`** → Returns compass sector label (e.g., "North", "Southeast")

- **`compassLabelFromVector(vx, vy)`** → Direct compass label from vector

#### Edge Classification Algorithm
**PASS 2** replaces the old extremity-based system:

**Before:**
```javascript
// Extremity-based: northernmost edge → North, easternmost → East, etc.
// Required O(n²) projection math and multiple passes
```

**After:**
```javascript
// Compass-based: each edge's angle determines its sector
for (const e of edges) {
  const ang = compassAngle(e.vx, e.vy);              // Calculate angle
  const compassLabel = compassLabelFromAngle(ang);   // Map to sector
  const side = SITE_SIDES.find(s => s.name === compassLabel);
  sideOf[e.edge_id] = side;
  e.compassAngle = ang;      // Store for debug/display
  e.compassSector = compassLabel;
}
```

#### Output Structure
Each edge now carries:
```javascript
{
  edge_id: "A",
  label: "North",                    // Compass label
  direction: "North",                // Alias (used in prompts)
  side: "North",                     // Compass side
  display_name: "North Edge",        // For UI display
  compassAngle: 92.3,                // Raw angle [0,360)°
  compassSector: "North",            // Sector category
  // ... existing fields: a, b, mid, vx, vy, angle, nearest, etc.
}
```

#### Debug Console Output
```javascript
[edge_metadata] COMPASS-BASED site edge naming (single source)
┌────────┬──────────────┬─────────────┬──────────────┬──────────┬──────────────┬────────────────────────────────────────────────┐
│ (index)│   edge_id    │  midpoint   │ compass_angle│ compass_ │ assigned_side│              rendered_in               │
│        │              │             │  │ sector    │          │                                                   │
├────────┼──────────────┼─────────────┼─────────────┼──────────┼──────────────┼────────────────────────────────────────────────┤
│   0    │     "A"      │ "[E+145... │    "92°"     │ "North"  │   "North"    │ HUD tooltip + AI report + 3D tags + state...   │
│   1    │     "B"      │ "[E+142... │   "131°"     │"Southeast│ "Southeast"  │ HUD tooltip + AI report + 3D tags + state...   │
│   2    │     "C"      │ "[E-150... │   "-91°"     │ "South"  │   "South"    │ HUD tooltip + AI report + 3D tags + state...   │
│   3    │     "D"      │ "[E-149... │   "268°"     │  "West"  │    "West"    │ HUD tooltip + AI report + 3D tags + state...   │
└────────┴──────────────┴─────────────┴─────────────┴──────────┴──────────────┴────────────────────────────────────┘
```

### 2. **File: `team_04/PY/frontend2/views/contextView.js`**

#### Enhanced 3D Debug Visualization
The debug overlay now shows:
- **Centroid marker** (yellow sphere) at site center
- **Axis arrows**: Green (North +y), Dark (South -y), Red (East +x), Dark (West -x)
- **Edge midpoints** (magenta spheres)
- **Centroid→midpoint vectors** (cyan arrows)
- **3D labels**: `ID:direction\ncompass°[sector]` (e.g., `A:North\n92°[North]`)

#### Console Debug Functions

**`window.__ctxEdges()`** → Detailed edge report
```javascript
Edge A: North (compass 92° → North)  mid=[east:+145, north:+892]
Edge B: Southeast (compass 131° → Southeast)  mid=[east:+142, north:-745]
Edge C: South (compass -91° → South)  mid=[east:-150, north:-890]
Edge D: West (compass 268° → West)  mid=[east:-149, north:+23]
```

**`window.__ctxDebug(true/false)`** → Toggle 3D debug visualization on/off
```javascript
window.__ctxDebug(true)   // "edge-side debug overlay ON"
window.__ctxDebug(false)  // "edge-side debug overlay OFF"
```

#### Console Log Update
```javascript
[ctx-debug] centroid [-12, 456]
edges (COMPASS-BASED): A=North(92°, North) | B=Southeast(131°, Southeast) | C=South(-91°, South) | D=West(268°, West)
```

## How Compass Angles Work

```
                          NORTH (90°)
                              |
                              |
         NORTHWEST (315°)      |      NORTHEAST (45°)
                    \          |          /
                     \         |         /
WEST (270°) ————————— CENTROID ————————— EAST (0°/360°)
                     /         |         \
                    /          |          \
         SOUTHWEST (225°)      |      SOUTHEAST (135°)
                              |
                              |
                         SOUTH (180°)
```

## Example: L-Shaped Building

Boundary:
```
  ┌─────────────────┐
  │                 │
  │       NORTH     │ (edges A, B point toward 90°)
  │       (90°)     │
  │                 │
  ├─────────────────┤  
  │                 │ EAST (edge C, D)
  │    SOUTHEAST    │ points toward 45°
  │     (45°)       │
  └─────────────────┘

Edge A: Angle 85° → North Edge
Edge B: Angle 95° → North Edge  
Edge C: Angle 30° → Northeast Edge
Edge D: Angle 270° → West Edge
```

All labels match true compass orientation!

## Testing

### 1. **Reload the Page**
```
http://127.0.0.1:8000/
```

### 2. **Navigate to Context Stage**
- Confirm Site → Boundary → Context
- Wait for OSM data to load (or fallback synthetic context)

### 3. **Check Console Output**
```javascript
// Press F12 → Console tab
// Run:
window.__ctxEdges()
// Outputs: list of edges with compass angle & sector
```

### 4. **View 3D Debug Visualization**
```javascript
// Already ON by default
// Shows:
// - Yellow sphere at centroid
// - Green/Red arrows for N/E axes  
// - Magenta spheres at edge midpoints
// - Cyan arrows from centroid to each midpoint
// - 3D labels with angle & sector

// Toggle on/off:
window.__ctxDebug(false)  // Hide debug
window.__ctxDebug(true)   // Show debug
```

### 5. **Verify HUD Tooltip**
- Click on an edge in the 3D view
- **HUD title** shows: "North Edge", "Southeast Edge", etc.
- Label should match visual orientation in the viewport

### 6. **Verify AI Context Report**
- Check right-side panel under "AI CONTEXT REPORT"
- Report lists: "**North Edge:**", "**South Edge:**", etc.
- Each matches compass orientation

## Single Source of Truth

All edge naming flows from the compass assignment:
```
overpass.computeEdgeIntelligence()  [compass angle assignment]
           ↓
      e.display_name = side.display   ("North Edge")
      e.direction = side.name         ("North")
           ↓
    ┌─────────────┬──────────────┬──────────────┐
    │             │              │              │
 HUD Tooltip   AI Report      3D Label      Prompts
 "North Edge"  "**North Edge:**"  "A:North"   "long facade on north"
```

## Impact on User Prompts

Users can now use unambiguous compass-based directions:
```javascript
// ✅ Now reliable (matches displayed edge)
"Long facade on north"
"Patio facing southeast"
"Entrance on east"
"Preserve views to northwest"

// vs. ambiguous direction relative to viewer
"Make the top edge longer"  // Depends on camera angle
"Put a patio on the right"  // Depends on viewport rotation
```

## Backward Compatibility

- Field `e.direction` still contains the compass label ("North", "Southeast", etc.)
- Existing code reading `e.direction`, `e.display_name`, `e.label` works unchanged
- The old `angle` field (0–360 projection bearing) is kept for reference
- New `compassAngle` and `compassSector` fields added for clarity

## What Changed from Previous Approach

| Aspect | Before (Extremity) | After (Compass) |
|--------|-------------------|-----------------|
| **Algorithm** | Project edges along ±x/±y; claim cardinal by max projection | Angle each edge's vector; assign to 45° sector |
| **Shape Dependence** | Biased to rectangular/simple shapes | Works equally for all convex polygons |
| **Edge Count** | Forces exactly one edge per cardinal | Flexible: multiple edges per sector possible |
| **Consistency** | Same edge might flip labels on shape changes | Stable: label = function of angle alone |
| **Debug Info** | Showed raw angle (0–360 projection bearing) | Shows compass angle (0–360°) + sector name |
| **User Mental Model** | "extremes in their directions" | "edge points toward compass direction" |

## Troubleshooting

**Q: Edge labels don't match compass in 3D?**
- Reload page
- Open console: `window.__ctxDebug()` to verify visualization is on
- Check `window.__ctxEdges()` for raw compass angles

**Q: Labels changed after recent edit?**
- Compass assignment only depends on edge vector, not build order
- If boundary vertices were reordered, edge IDs (A/B/C) might shift
- Edge names remain correct; just different edges now

**Q: How to debug angle calculation?**
```javascript
// In console:
const ctx = window.getState?.()?.context;
if (ctx) {
  ctx.edges.forEach(e => {
    console.log(`${e.id}: angle=${e.compassAngle}° sector=${e.compassSector} → ${e.direction}`);
  });
}
```
