# Hover System Troubleshooting — Action Plan

## Your Problem
Visible label shows **294° [Northwest]** but tooltip shows **Southwest Edge**.

---

## Root Cause Unknown — Let's Find It

You now have debug functions in the console. Run them in this order:

### Action 1: Check Backend Data (ctx.edges)

```javascript
window.__ctxEdges()
```

Look at the output. Find the edge that should be at 294° Northwest.

**What to look for**:
- Does it show angle = 294° (or 315°)?
- Does it show sector = "Northwest"?
- Does it show direction = "Northwest"?

**If angle is WRONG (like 225°)**: The BACKEND is calculating the wrong angle. Go to Fix 1.
**If angle is CORRECT (294°)**: Go to Action 2.

---

### Action 2: Check Registry vs Backend

```javascript
window.__ctxVerifyRegistry()
```

This compares what the backend sent vs what's in the registry.

**If it shows mismatches**: Something went wrong when building the registry. Go to Fix 2.
**If all match**: Go to Action 3.

---

### Action 3: Check Hover State

```javascript
window.__ctxHoverState()
```

This shows:
- How many edge lines are in the scene
- What edge_id each line is mapped to

**If numbers don't match**: Some edges are missing. Go to Fix 3.
**If all correct**: Go to Action 4.

---

### Action 4: Test Hover Detection Directly

1. Enable debug logging:
```javascript
window.__ctxHoverDebug = true;
```

2. Move cursor over the **294° [Northwest]** edge

3. Check console for: `[hover-result]`

**What you should see**:
```
[hover-result] edge_id: [some_id] label: Northwest Edge method: raycast sector: Northwest angle: 315°
```

**If label is "Southwest Edge"**: The **registry entry has wrong label**. Go to Fix 2.
**If edge_id is wrong**: The **raycast is picking wrong line**. Go to Fix 3.
**If label is correct**: Congratulations! Bug is fixed! ✓

---

## Fixes Based on Root Cause

### Fix 1: Backend Compass Angle Wrong

**Location**: `team_04/PY/frontend2/core/overpass.js`

**What to check**:
1. Line 441: Is `compassAngle()` function using `atan2(vx, vy)`?
2. Line 521-522: Are vx and vy calculated correctly? `vx = mid[0] - cx`, `vy = mid[1] - cy`
3. The COMPASS_SECTORS (line 419): Are the boundaries correct?

**Diagnosis**: Run a test in Node.js:
```javascript
// Test: Vector pointing Northwest should give ~315°
const vx = -100;
const vy = 150;
const ang = Math.atan2(vx, vy) * (180 / Math.PI);
const normalized = ang < 0 ? ang + 360 : ang;
console.log(normalized);  // Should be ~326°
```

If this gives a different number, the formula is wrong.

**Common Mistakes**:
- Using `atan2(vy, vx)` instead of `atan2(vx, vy)` ← WRONG
- Using `atan2(vx, vy)` ← CORRECT
- Not normalizing to [0, 360)

---

### Fix 2: Registry Built With Wrong Data

**Location**: `team_04/PY/frontend2/views/contextView.js` lines 304-318

**The issue**: When building registry, we're reading from `ctx.edges`. If `ctx.edges` has the right data but registry has wrong data, the problem is in these lines:

```javascript
const registryEntry = {
  label: e.display_name || e.label || "Unknown",      // ← Check this
  sector: e.compassSector || e.direction,               // ← Check this
  angle: e.compassAngle || e.angle,                     // ← Check this
  // ...
};
```

**Diagnosis**:
1. Run `window.__ctxEdges()` and note the angle/sector for the 294° edge
2. Run `window.__ctxRegistry()` and find the same edge_id
3. Compare the values

**If they're different**: The registry is reading the wrong field. Check the fallback values (the `||` parts).

**Fix**: Make sure we're reading the RIGHT field from `e`:
- `e.display_name` (not `e.label`)
- `e.compassSector` (not `e.direction`)
- `e.compassAngle` (not `e.angle`)

---

### Fix 3: Edge Lines Missing or Wrong Order

**Location**: `team_04/PY/frontend2/views/contextView.js` lines 320-335

**The issue**: The edge lines are created and added to `edgePickables`. If they're in wrong order or missing userData.edge_id, hover will pick the wrong one.

**Diagnosis**:
1. Run `window.__ctxHoverState()`
2. Count how many pickables there are
3. Check if each one has the right edge_id

**If pickables count doesn't match edges count**: Some edges aren't being added.

**If edge_id is missing**: Check line 330 - is it setting `userData.edge_id`?

**Fix**: Verify the loop is:
```javascript
for (const e of ctx.edges) {
  const edgeId = e.edge_id || e.id;  // ← Get the ID
  // ... build registry ...
  line.userData = { edge_id: edgeId };  // ← Store it
  edgePickables.push(line);  // ← Add to array
}
```

---

## Quick Verification Checklist

After each fix, run these to verify:

```javascript
// 1. Check backend data
console.table(window.__ctxEdges());

// 2. Check registry consistency
window.__ctxVerifyRegistry();

// 3. Check hover state
window.__ctxHoverState();

// 4. Test hover detection
window.__ctxHoverDebug = true;
// Hover over 294° edge and check console
```

---

## If You Get Stuck

Create a screenshot showing:
1. The visible label (should show "294° [Northwest]")
2. The console output from `window.__ctxRegistry()`
3. The console output from `window.__ctxEdges()`
4. The console log when hovering (with `__ctxHoverDebug = true`)

With those 4 things, I can instantly identify where the bug is.

---

## Expected Final State

When everything is working:

```javascript
window.__ctxEdges()
// Output should show: Northwest edge with angle=315° sector="Northwest"

window.__ctxRegistry()
// Output should show: Northwest entry with angle=315° sector="Northwest" label="Northwest Edge"

window.__ctxHoverDebug = true;
// Hover over the 294° edge
// Console shows: [hover-result] edge_id=[ID] label: Northwest Edge sector: Northwest angle: 315°
// Tooltip displays: "Northwest Edge" ✓
```

---

## Prevention

The root cause will fall into one of these categories:

| Category | Cause | Prevention |
|----------|-------|-----------|
| Backend angle wrong | `compassAngle()` formula inverted | Use `atan2(vx, vy)` NOT `atan2(vy, vx)` |
| Registry wrong | Reading wrong field from ctx.edges | Use fallback fields: `display_name`, `compassSector`, `compassAngle` |
| Missing edge line | Loop doesn't iterate all edges | Check `for (const e of ctx.edges)` runs N times |
| Wrong edge_id stored | userData not set correctly | Verify `line.userData = { edge_id: edgeId }` |

Once identified, the fix is usually 1-2 lines.

---

## TL;DR

1. Run `window.__ctxEdges()` → Note the angle/sector for the 294° edge
2. Run `window.__ctxRegistry()` → Compare with step 1
3. If different: **Fix 2** (registry reading wrong field)
4. If same: Run `window.__ctxHoverState()` → Check edge_id mapping
5. If wrong: **Fix 3** (edge lines not added correctly)
6. If right: Enable `window.__ctxHoverDebug=true` and hover → Check console
7. If tooltip still wrong: **Fix 1** (backend angle calculation wrong)

This process will identify the bug in under 5 minutes.
