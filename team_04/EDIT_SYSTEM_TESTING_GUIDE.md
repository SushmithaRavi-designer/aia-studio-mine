# Quick Start Testing - Stage 4 Edit System

## 30-Second Smoke Test

Follow these steps to verify the fix works:

### Step 1: Open Stage 4 (30 seconds)
```
1. Open browser to: http://localhost:8000/stage4
2. Wait for 3D viewer to load
3. Verify: Building appears in 3D view
```

### Step 2: Test Selection Mode (30 seconds)
```
1. Look at TOP-LEFT: You should see 3 button options
   📍 Face | 🏗️ Wing/Part | 🏢 Building
2. Click on "Face" (should be active/green)
3. Click on building surface
4. Verify: Surface highlights GREEN
```

### Step 3: Test Tool Selection (30 seconds)
```
1. Look at TOP-LEFT below selection buttons
2. You should see 5 tool buttons: ↔️ ↻ ⬆️ ◻️ ✎
3. Click "↔️ Move" button
4. Verify: Tool becomes green/active
5. Verify: Bottom-right shows panel with sliders labeled X, Y, Z
```

### Step 4: Test Transform Preview (30 seconds)
```
1. In the Transform panel (bottom-right)
2. Drag the X slider to the right (+5 to +10)
3. Look at 3D view
4. Verify: Green preview geometry moves horizontally
5. Drag Y slider upward
6. Verify: Green preview moves forward
7. Status bar shows: "wing (wing) ready to move"
```

### Step 5: Test Apply & Validation (60 seconds)
```
1. Make sure you have transformation set (e.g., X=10)
2. Click "Apply" button in transform panel
3. Wait 2-3 seconds
4. Verify: A popup appears with validation results
5. If GREEN (✓ Valid):
   - Click "Accept Changes" 
   - Verify: Design updates
6. If RED (✗ Invalid):
   - Click "Reject & Undo"
   - Verify: Design returns to original
```

---

## Full Test Suite (5 minutes)

### Test Group 1: Selection (2 minutes)

#### 1.1 - Face Selection
```
□ Click "Face" mode button
□ Click on building top surface
□ Verify: Surface highlights green
□ Click empty space
□ Verify: Selection clears (back to normal color)
```

#### 1.2 - Wing Selection  
```
□ Click "Wing/Part" mode button
□ Click on any part of building
□ Verify: Entire wing/group highlights green (not just one face)
□ Status bar shows wing name
```

#### 1.3 - Building Selection
```
□ Click "Building" mode button
□ Click on building
□ Verify: Entire building highlights green
□ Status bar shows "building"
```

#### 1.4 - Mode Switching
```
□ Select geometry in Face mode
□ Switch to Wing mode
□ Verify: Selection clears
□ Click on same spot
□ Verify: Different selection (parent group, not individual face)
```

### Test Group 2: Tools (2 minutes)

#### 2.1 - Move Tool
```
□ Select a face
□ Click Move (↔️) tool
□ Verify: Manipulation panel shows X, Y, Z sliders
□ Set X = 10
□ Verify: Green preview moves right in 3D
□ Click Apply
□ Handle validation (accept/reject)
```

#### 2.2 - Rotate Tool
```
□ Select building
□ Click Rotate (↻) tool
□ Verify: Panel shows angle slider + axis dropdown
□ Set axis to "Z"
□ Set angle to 45
□ Verify: Green preview rotates in place
□ Click Apply
```

#### 2.3 - Push/Pull Tool
```
□ Select top face
□ Click Push/Pull (⬆️) tool
□ Verify: Panel shows distance slider
□ Set distance to +5
□ Verify: Green preview extrudes upward
□ Click Apply
```

#### 2.4 - Scale Tool
```
□ Select wing
□ Click Scale (◻️) tool
□ Verify: Panel shows scale factor slider
□ Set factor to 1.5
□ Verify: Green preview scales larger
□ Click Apply
```

#### 2.5 - Prompt Edit Tool
```
□ Select geometry
□ Click Prompt (✎) tool
□ Verify: Transform panel hides
□ Verify: Prompt panel appears (bottom-right)
□ Type a prompt like "make taller"
□ Click Send
□ (Backend processes natural language)
```

### Test Group 3: Validation (1 minute)

#### 3.1 - Valid Transformation
```
□ Create small, realistic transformation (e.g., move +5m)
□ Click Apply
□ Verify: Green popup with ✓ Valid
□ Click Accept Changes
□ Verify: Design updates, panel closes
```

#### 3.2 - Invalid Transformation  
```
□ Create unrealistic transformation (e.g., move +200m outside site)
□ Click Apply
□ Verify: Red popup with ✗ Invalid
□ Verify: Shows violated constraints
□ Click Reject & Undo
□ Verify: Design returns to before manipulation
```

#### 3.3 - Multiple Validations
```
□ Do valid transformation, Accept
□ Do another transformation, Apply
□ Verify: Works sequentially without conflicts
```

---

## Checklist - All Features

### UI Elements Present
- [ ] Selection Mode buttons (Face, Wing, Building) - top left
- [ ] Tool buttons (Move, Rotate, Push/Pull, Scale, Prompt) - top left
- [ ] Status message area - showing current state
- [ ] Manipulation controls panel - bottom right (when tool selected)
- [ ] Validation popup - center screen (when Apply clicked)

### Interactions Working
- [ ] Can select different selection modes
- [ ] Can select geometry (highlights green)
- [ ] Can select different tools (buttons highlight)
- [ ] Can adjust sliders (preview updates)
- [ ] Can enter numbers (syncs with sliders)
- [ ] Apply button sends to backend
- [ ] Accept/Reject in validation works

### Visual Feedback
- [ ] Selected geometry highlights green
- [ ] Tool button highlights when active
- [ ] Preview mesh shows transformation in real-time
- [ ] Status bar updates contextually
- [ ] Validation popup colors (green/red based on valid/invalid)

### Error Handling
- [ ] Selecting with no tool shows message "Select a tool first"
- [ ] Tool selection with no geometry shows "Select geometry first"
- [ ] Apply with no selection shows error
- [ ] Backend error shows in popup

---

## Expected Behavior Summary

| Action | Before Fix | After Fix |
|--------|-----------|-----------|
| Click geometry with no tool | Nothing | Selection highlights, status says "select tool" |
| Select tool then geometry | Nothing | Manipulation panel shows |
| Drag slider | Nothing | Green preview updates in real-time |
| Click Apply | Nothing | Validation popup appears |
| Click Accept | Nothing | Design updates, panel closes |
| Switch selection mode | N/A | Selection clears, allows different grouping |
| Select entire building | Impossible | Works - Building mode |

---

## Troubleshooting During Testing

### If Selection Not Working
```
1. Check: Is mesh visible in 3D? (not hidden/transparent)
2. Check: Is mesh part of scene? (should be in center)
3. Check: Browser console for errors? (F12 → Console)
4. Solution: Refresh page, try again
```

### If Transform Panel Doesn't Appear
```
1. Check: Is tool selected? (button should be green)
2. Check: Is geometry selected? (should be green)
3. Solution: Select tool THEN select geometry (or vice versa)
4. Solution: Check browser console for JavaScript errors
```

### If Preview Doesn't Update
```
1. Check: Are you dragging slider or entering number?
2. Check: Is geometry actually selected? (verify green highlight)
3. Check: Browser console for errors
4. Solution: Refresh and try again
```

### If Validation Always Fails
```
1. Check: Is backend running? (should say /api/geometry/manipulate available)
2. Check: Does endpoint return JSON with "valid" field?
3. Check: Server console for error messages
4. Solution: Run backend with: python main.py
```

---

## Success Criteria

✅ **Test Passes If:**
- Selection modes toggle properly
- Geometry highlights when clicked
- Tools display correct controls
- Sliders update preview in real-time
- Apply sends to backend
- Validation popup appears correctly
- Accept/Reject work as expected
- No JavaScript errors in console

❌ **Test Fails If:**
- Any of above doesn't work
- Red error in browser console
- Backend returns error
- Transformation doesn't preview

---

## Expected Console Output

When everything works, console should show:
```
✓ Editing system fully initialized
✓ Tool selected: move
✓ Geometry selected: wing_01 (wing)
Move preview: x=10, y=5, z=0
✓ Apply-manipulation sent to backend
Validation result: {valid: true, ...}
```

If you see errors, share them in a GitHub issue or DM.

---

**Test Duration**: 30 seconds (quick check) or 5 minutes (full suite)  
**Last Updated**: 2026-06-03  
**Status**: Ready to Test ✅
