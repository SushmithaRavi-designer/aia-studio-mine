# Interactive Building Editing - Quick Reference Guide

## Getting Started

### Stage 4 Launch
When you enter **Stage 4: 3D Viewer + Manipulation**, the editing system automatically initializes.

### The 5 Tool Icons

| Icon | Tool | Purpose |
|------|------|---------|
| ↔️ | **Move** | Translate building in X/Y direction |
| ↻ | **Rotate** | Spin building around vertical axis |
| ⬆️ | **Push/Pull** | Extrude vertically (increase/decrease height) |
| ◻️ | **Scale** | Resize building uniformly or by direction |
| ✎ | **Prompt Edit** | Edit using natural language |

## Step-by-Step Workflow

### Manual Editing (Move, Rotate, Push/Pull, Scale)

```
1️⃣  Click a tool icon (e.g., Move ↔️)
    └─ Toolbar shows "Move tool active"

2️⃣  Click on building geometry in 3D viewer
    └─ Geometry highlights green
    └─ Toolbar shows selected part name

3️⃣  Set parameters (distance, angle, height, scale)
    └─ Use sliders or input fields

4️⃣  See live preview of changes

5️⃣  Click "Apply" button
    └─ Frontend sends to backend for validation
    └─ System checks all constraints

6️⃣  Validation Popup appears
    
    ✅ If VALID:
       └─ Click "Accept" to save changes
       └─ Changes applied to current_design
    
    ❌ If INVALID:
       └─ Shows violation reason
       └─ Provides fix suggestion
       └─ Click "Try Again" to retry
```

### Prompt Editing (Natural Language)

```
1️⃣  Click "Prompt Edit" tool (✎)
    └─ Prompt panel opens (bottom-right)
    └─ Toolbar shows "Prompt Edit active"

2️⃣  (Optional) Click building part to target specific area
    └─ Part highlights green

3️⃣  Type your instruction in prompt field
    
    Examples:
    • "make the left wing taller"
    • "move the building north 10 meters"
    • "rotate 15 degrees clockwise"
    • "scale up by 20%"
    • "reduce the right side"

4️⃣  Click "Apply Prompt" or press Ctrl+Enter

5️⃣  LLM interprets prompt → Backend applies manipulation

6️⃣  Validation popup shows result
    
    ✅ If VALID: Changes saved automatically
    
    ❌ If INVALID: Shows error + suggestions to retry manually
```

## Common Prompts & Their Effects

### Height Modifications
- "make it 5 floors taller" → Increase height
- "reduce height by 10 meters" → Decrease height
- "increase to 40 meters" → Set absolute height
- "lower the podium" → Decrease height

### Movement
- "move it north 10 meters" → Translate north
- "shift east 5 meters" → Translate east
- "push it toward the center" → Move toward site center
- "move away from trees" → Move to avoid trees

### Rotation
- "rotate 15 degrees" → Rotate clockwise
- "turn counterclockwise 30°" → Rotate counter-clockwise
- "align to grid" → Snap to nearest angle
- "rotate the tower" → Rotate specific part

### Scaling
- "make it 30% bigger" → Scale up
- "reduce by 20%" → Scale down
- "scale the wing smaller" → Scale specific part
- "make it narrower" → Scale on one axis

### Complex Operations
- "make left wing taller and move right" → Multiple operations
- "expand the podium and rotate" → Compound edits
- "rotate 45 degrees then move north" → Sequenced edits

## Understanding Validation Results

### ✅ Success Popup

Shows green validation report with:
- Constraint check results (all ✓)
- Building metrics (area, FAR, height, etc.)
- Daylight factor and open space %

**Action:** Click "Accept Changes" to save

### ❌ Error Popup

Shows violations with:
- **Constraint Name** (e.g., "Site Boundary")
- **Reason** (e.g., "Building crosses site edge")
- **Details** (specific measurement or location)
- **Suggestion** (how to fix)

**Common Violations:**

| Issue | Reason | Fix Suggestion |
|-------|--------|---|
| Outside boundary | Building crosses site edge | Move inward or reduce scale |
| Too tall | Exceeds height limit | Reduce height by X meters |
| Tree collision | Overlaps with trees | Move 5m north or rotate |
| Too dense | FAR exceeds limit | Reduce footprint area |
| Too built-up | Not enough open space | Reduce building size |

**Action:** 
- Click "Try Again" to retry with different values
- Or manually adjust using tool parameters

## Tool Parameters

### Move Tool
- **Distance** (0-20m): How far to move
- **Direction**: North, South, East, West (or XY for diagonal)
- **Live preview**: Shows building in new position

### Rotate Tool
- **Angle** (0-180°): Rotation angle
- **Pivot point**: Center of site or selection
- **Direction**: Clockwise or counterclockwise
- **Live preview**: Shows rotated geometry

### Push/Pull Tool
- **Distance** (±50m): Height change
- **Direction**: Up (extrude) or Down (compress)
- **Live preview**: Shows taller/shorter building

### Scale Tool
- **Factor** (0.5-1.8x): Scale multiplier
- **Uniform**: Scale all directions equally
- **Directional**: Scale X, Y, or Z only
- **Live preview**: Shows resized building

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Escape` | Deselect tool/geometry |
| `Ctrl+Z` | Undo last manipulation |
| `Ctrl+Shift+Z` | Redo |
| `Ctrl+Enter` | Apply prompt (in prompt field) |
| `R` | Rotate tool |
| `M` | Move tool |
| `P` | Push/Pull tool |
| `S` | Scale tool |
| `T` | Prompt Edit tool |
| `Space` | Clear all selections |

## Tips & Tricks

### ✨ Best Practices

1. **Plan ahead**: Know what constraints might affect your edits
2. **Small steps**: Make incremental changes rather than large jumps
3. **Target parts**: Select specific wings/blocks for precision edits
4. **Use prompts**: For complex multi-step operations
5. **Monitor score**: Watch validation score improve as design gets better

### 🎯 Workflow Tips

- **For moving**: Use cardinal directions (north, south, east, west)
- **For rotating**: Small angles (15-30°) usually work best
- **For height**: Check max height constraint first
- **For scaling**: Start with 10-20% changes
- **For prompts**: Be specific about target (left wing, podium, etc.)

### 🔧 Troubleshooting

**"Geometry outside site" error:**
- Click "Try Again" and reduce distance/scale
- Move toward site center instead of edge
- Check site boundary display

**"Tree collision" error:**
- Move building away from red tree markers
- Rotate to avoid tree locations
- Scale down to reduce footprint

**"FAR exceeded" error:**
- Reduce footprint size by scaling down
- Reduce number of floors
- Check site maximum FAR requirement

**"Height limit exceeded" error:**
- Reduce building height using Push/Pull
- Check site maximum height display
- Scale down if height is tied to massing

**Selection not working:**
- Make sure tool is selected first
- Click on building solid (not sky)
- Try zooming in for small parts
- Check if geometry is obscured by other objects

### 📊 Monitoring Design Quality

Check after each successful edit:
- ✅ Building still inside boundary
- ✅ Setback maintained from edges
- ✅ No tree collisions
- ✅ Height within limit
- ✅ FAR acceptable
- ✅ Open space maintained

## When Things Go Wrong

### Error: "No current design"
→ Go back to Stage 3 and select a design option first

### Error: "No tool selected"
→ Click a tool icon before clicking geometry

### Error: "Select a building part"
→ Click on 3D geometry in the viewer (make sure it's visible)

### Validation keeps failing
→ Read the specific violation message
→ Apply the suggested fix
→ Try smaller incremental changes

### Changes not saving
→ Check validation popup - all constraints must pass
→ Ensure you clicked "Accept" button
→ Check browser console for errors

## Next Steps After Editing

Once your design passes validation:

1. **Accept Design** - Click "Accept Design" button to finalize
2. **Review** - Check final geometry in 3D viewer
3. **Send to Rhino** - Click "Send to Rhino/MCP" to export
4. **Iterate** - Go back to Stage 3 or earlier to try alternatives

## Advanced Features

### Geometry Selection Types

You can target specific parts:
- **Building/Mass**: Entire structure
- **Left Wing**: Left side portion
- **Right Wing**: Right side portion
- **Front Block**: Front section
- **Back Block**: Rear section
- **Tower**: Vertical spine
- **Podium**: Base section

### Manipulation History

Every edit is tracked:
- View in `/api/current-edit-state`
- Undo/redo available (Ctrl+Z / Ctrl+Shift+Z)
- Shows original design → all edits → current state

### Constraint Visualization

Optional overlay showing:
- Red: Building too close to boundary
- Yellow: Approaching constraint limit
- Green: Safe zone
- Blue markers: Trees/other context

---

**Ready to edit?** Select a tool and click on your building! 🏗️
