# Debug: Hover Showing Wrong Edge (Southwest vs Northwest)

## The Problem
- Visual label on screen: **294° [Northwest]** ✓ CORRECT
- Hover tooltip: **Southwest Edge** ✗ WRONG

This means the **tooltip is reading the wrong registry entry** or **the registry entry has wrong data**.

---

## Immediate Debug Commands (Run in Console)

### 1. Check the Registry

```javascript
console.log("=== EDGE REGISTRY ===");
for (const edgeId in edgeRegistry) {
  const e = edgeRegistry[edgeId];
  console.log(`${edgeId}: "${e.label}" angle=${e.angle}° sector="${e.sector}" vx=${e.vx} vy=${e.vy}`);
}
```

**Expected Output:**
```
A: "North Edge" angle=0° sector="North" vx=0 vy=150
B: "Northeast Edge" angle=45° sector="Northeast" vx=100 vy=100
C: "East Edge" angle=90° sector="East" vx=150 vy=0
D: "Southeast Edge" angle=135° sector="Southeast" vx=150 vy=-100
E: "South Edge" angle=180° sector="South" vx=0 vy=-150
F: "Southwest Edge" angle=225° sector="Southwest" vx=-100 vy=-100
G: "West Edge" angle=270° sector="West" vx=-150 vy=0
H: "Northwest Edge" angle=315° sector="Northwest" vx=-100 vy=100
```

If you see a **Southwest Edge with angle=225°**, that's the problem edge. Check what angle it **actually** should be.

---

### 2. Check Which Edge_ID is Being Selected on Hover

```javascript
window.__ctxHoverDebug = true;
// Now hover over the edge that displays 294° [Northwest]
// Watch the console for: [hover-result] edge_id: X label: Y
```

**Expected When Hovering Over Northwest:**
```
[hover-result] edge_id: H label: Northwest Edge method: raycast sector: Northwest angle: 315°
```

**If It Shows:**
```
[hover-result] edge_id: F label: Southwest Edge method: raycast sector: Southwest angle: 225°
```

Then the **raycast is picking the wrong edge line**.

---

### 3. Check the Raw ctx.edges (Before Registry)

```javascript
// This logs what the BACKEND sent (before registry was built)
console.log("=== ctx.edges (from backend) ===");
if (window.__ctxEdges) {
  const edges = window.__ctxEdges();
  for (const e of edges) {
    console.log(`${e.id}: "${e.display_name}" angle=${e.compassAngle}° sector="${e.compassSector}" vx=${e.vx} vy=${e.vy}`);
  }
}
```

This tells us if the BACKEND is sending the wrong data, or if the REGISTRY is misinterpreting it.

---

### 4. Check Edge Pickables (Lines in Scene)

```javascript
console.log("=== EDGE PICKABLES (THREE.js lines) ===");
for (let i = 0; i < edgePickables.length; i++) {
  const line = edgePickables[i];
  const edgeId = line.userData.edge_id;
  const registryEntry = edgeRegistry[edgeId];
  console.log(`${i}: edge_id=${edgeId} label="${registryEntry?.label}"`);
}
```

This shows which edge lines are in the scene and what they're mapped to.

---

### 5. Check Distance Calculation (Fallback)

```javascript
// Move cursor to the 294° position and run:
console.log("=== DISTANCE-TO-SEGMENT FALLBACK TEST ===");
console.log("Manually calculate distance from mouse to each edge");

// Get mouse position from last hover
const lastMouseX = window.__lastMouseWorldX;
const lastMouseY = window.__lastMouseWorldY;
console.log(`Last mouse world: (${lastMouseX}, ${lastMouseY})`);

for (const edgeId in edgeRegistry) {
  const e = edgeRegistry[edgeId];
  const start = e.start_point;
  const end = e.end_point;
  // You would need distancePointToSegment function here
  console.log(`${edgeId} (${e.label}): segment=[${start},${end}]`);
}
```

---

## Root Cause Hypotheses

### Hypothesis 1: Registry Built With Wrong Data
The backend (`ctx.edges`) has the wrong angle/sector for that edge.
**Fix**: Need to check the backend logic in `overpass.js`.

### Hypothesis 2: Registry Built Correctly, But Raycast Picks Wrong Line
The edge lines in the scene are in wrong order or the raycaster is hitting the wrong one.
**Fix**: Need to check edgePickables array order and userData assignments.

### Hypothesis 3: Hover Selection Getting Wrong edge_id
The hover detection is calculating the wrong edge_id even though registry is correct.
**Fix**: Need to debug the hover detection logic.

---

## Step-by-Step Investigation

### Step 1: Verify Registry Contents
Run console command #1. Look at the **Southwest Edge entry**:
- What angle does it show? (Should be 225°)
- What sector? (Should be "Southwest")
- What vx, vy? (Should be vx<0, vy<0)

If the angle is **315°** (Northwest), then the registry has the WRONG EDGE assigned as Southwest.

### Step 2: Check Backend Data
Run console command #3. Compare with registry from Step 1.
- If backend shows angle=225° for Southwest, registry is correct
- If backend shows angle=315° for Southwest, **backend is wrong**

### Step 3: Check Which Edge_ID Hover Selects
Run console command #2 while hovering.
- If it selects edge_id=**H** (Northwest), but shows "Southwest" label, then registry entry H has wrong label
- If it selects edge_id=**F** (Southwest), then raycast is picking wrong line

### Step 4: Check the Edge Lines
Run console command #4.
- See if the edgePickables are in the right order
- Verify each edge_id maps to correct label in registry

---

## The Actual Bug

Based on your screenshot, I suspect:

**The Northwest edge (the one at 294°) is being stored in the registry with the WRONG angle/sector.**

The visual label shows 294° correctly (this comes from `addEdgeSideDebug` which reads `e.compassAngle` directly), but the **registry entry might have been built with the wrong compass angle value**.

This could happen if:
1. The `ctx.edges` from backend has wrong `compassAngle` for that edge
2. The registry building code is reading the wrong field

---

## Quick Fix to Try

After you run the debug commands, tell me:

1. **What does the Southwest edge in the registry show for angle?** (225° or 315°?)
2. **What does the console log show for that same edge in ctx.edges?**
3. **When you hover over 294°, what edge_id does the console log?**

With these 3 answers, I can pinpoint the exact bug and fix it.
