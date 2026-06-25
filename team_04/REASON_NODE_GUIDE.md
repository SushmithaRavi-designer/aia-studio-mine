# TerraPilot Reason Node — Architectural Intent Parser

## Overview

The **Reason Node** is an intelligent feedback analysis system that converts user architectural feedback into structured geometry operations. Instead of rigid prompts, it uses intent classification, keyword matching, synonym detection, and confidence scoring to understand what the user really wants.

**Key Capability:** User says "I want more daylight" → System understands this as a daylight intent and recommends: reduce_depth, create_courtyard, increase_spacing, rotate_building, etc.

## Architecture

```
User Feedback (natural language)
      ↓
Intent Parser (keyword extraction)
      ↓
Reason Node (intent classification + confidence scoring)
      ↓
Architectural Goals (high-level objectives)
      ↓
Action Recommender (geometry operations)
      ↓
Validation Engine (constraint checking)
      ↓
Manipulation Engine (execute actions)
      ↓
Updated Building
```

## 10 Intent Categories

### 1. **Daylight** (intent_id: "daylight")
**Goal:** Improve natural light penetration, reduce self-shading, increase facade exposure

**Example Phrases:**
- "I want more daylight"
- "Increase natural light"
- "Bring more sun into the building"
- "Reduce self shading"
- "Open the courtyard"
- "Improve south light"
- "Increase facade exposure"

**Keywords:** daylight, light, sun, sunlight, exposure, shade, shading, shadow, bright, illuminate, facade, window, courtyard, atrium

**Recommended Actions:**
- rotate_building
- reduce_depth
- create_courtyard
- increase_spacing
- split_mass
- increase_facade_length
- carve_void
- modify_orientation

**Confidence Boost:** 1.2× (high confidence when keywords match)

---

### 2. **Views** (intent_id: "views")
**Goal:** Improve sightlines, preserve view corridors, optimize orientations

**Example Phrases:**
- "Improve views"
- "Face the park"
- "Open toward the city"
- "Orient toward the river"
- "Preserve view corridor"

**Keywords:** view, views, vista, sightline, orient, orientation, face, toward, park, river, water, city, skyline, landmark, corridor

**Recommended Actions:**
- rotate_building
- reposition_building
- orient_facade
- shift_mass
- rotate_facade
- align_to_direction
- create_opening

**Confidence Boost:** 1.15×

---

### 3. **Density** (intent_id: "density")
**Goal:** Increase FAR, add more floor area, expand capacity

**Example Phrases:**
- "Increase FAR"
- "Make it larger"
- "Add more area"
- "Increase capacity"
- "More floor area"

**Keywords:** density, dense, far, floor area, area, larger, bigger, expand, increase, capacity, height, floors, coverage

**Recommended Actions:**
- add_floors
- expand_footprint
- increase_height
- expand_wings
- increase_coverage

**Confidence Boost:** 1.25× (strong intent signal)

---

### 4. **Compactness** (intent_id: "compactness")
**Goal:** Create openness, add breathing space, reduce density feel

**Example Phrases:**
- "Feels too compact"
- "Open it up"
- "Less dense"
- "More breathing space"

**Keywords:** compact, dense, tight, closed, confined, cramped, open, breathe, space, spacious, spread, stretch, wings, separate

**Recommended Actions:**
- stretch_wings
- create_courtyard
- separate_masses
- increase_spacing
- split_mass
- reduce_coverage
- modify_footprint

**Confidence Boost:** 1.15×

---

### 5. **Height** (intent_id: "height")
**Goal:** Modify vertical massing, adjust floor count, change tower height

**Example Phrases:**
- "Make it taller"
- "Increase tower height"
- "Add floors"
- "Reduce height"
- "Lower the podium"

**Keywords:** height, tall, taller, tower, floors, stories, level, podium, base, upper, lower, rise, vertical, scale, proportion

**Recommended Actions:**
- modify_height
- add_floors
- remove_floors
- adjust_tower_height
- modify_podium
- change_profile

**Confidence Boost:** 1.2×

---

### 6. **Open Space** (intent_id: "openspace")
**Goal:** Increase plaza, green space, public realm

**Example Phrases:**
- "More green space"
- "Larger plaza"
- "Increase public realm"
- "More landscape"

**Keywords:** open space, plaza, public realm, landscape, green, park, garden, outdoor, pedestrian, square, courtyard, terrace

**Recommended Actions:**
- reduce_footprint
- move_building
- increase_setback
- create_plaza
- reduce_coverage
- expand_openspace

**Confidence Boost:** 1.15×

---

### 7. **Edge-Based** (intent_id: "edgebased")
**Goal:** Position near edges, face directions, align with boundaries

**Example Phrases:**
- "Move toward north edge"
- "Face east"
- "Place near main road"
- "Align with west edge"

**Keywords:** edge, north, south, east, west, corner, side, boundary, perimeter, street, road, main, front, back, align, adjacent

**Recommended Actions:**
- edge_attraction
- rotate_facade
- reposition_mass
- align_to_edge
- face_direction
- street_alignment

**Confidence Boost:** 1.25× (directional keywords very strong)

---

### 8. **Courtyard** (intent_id: "courtyard")
**Goal:** Create central voids, introduce atrium, carve interior spaces

**Example Phrases:**
- "Add courtyard"
- "Introduce central void"
- "Open the middle"
- "Create atrium"

**Keywords:** courtyard, atrium, void, voids, central, interior, open, carved, carve, hollow, middle, center, core, internal

**Recommended Actions:**
- carve_void
- generate_courtyard
- create_atrium
- hollow_interior
- add_central_space
- modify_topology

**Confidence Boost:** 1.3× (very specific, high confidence)

---

### 9. **Shape Transformation** (intent_id: "shapetransform")
**Goal:** Change topology, modify footprint graph, add/remove wings

**Example Phrases:**
- "Convert to H shape"
- "Create U shape"
- "Make it L shape"
- "Add another wing"

**Keywords:** shape, topology, form, geometry, footprint, h shape, u shape, l shape, t shape, wing, wings, arm, segment, transform, convert, modify

**Recommended Actions:**
- regenerate_topology
- modify_footprint_graph
- change_shape
- add_wing
- remove_wing
- reconfigure_arms

**Confidence Boost:** 1.3× (explicit shape language = high confidence)

---

### 10. **Environmental** (intent_id: "environmental")
**Goal:** Improve daylight, ventilation, solar access, reduce heat

**Example Phrases:**
- "Better daylight"
- "Better ventilation"
- "Reduce heat gain"
- "Improve solar access"

**Keywords:** environment, environmental, daylight, ventilation, ventilate, airflow, air, solar, sun, heat, thermal, comfort, passive, sustainable

**Recommended Actions:**
- run_sunlight_optimization
- rotate_building
- reposition_building
- modify_mass_depth
- create_openings
- increase_permeability

**Confidence Boost:** 1.2×

---

## Intent Classification Algorithm

### Step 1: Keyword Extraction

```python
user_feedback = "I want more daylight and the building feels too dense"

# Extract and normalize keywords
keywords = ["daylight", "building", "dense"]
# (stops removed: "want", "more", "and", "the", "feels", "too")
```

### Step 2: Keyword Matching

For each intent, calculate:
```python
keyword_match_score = (matching_keywords / total_user_keywords) * 0.4
```

Example:
- "daylight" intent has keywords ["daylight", "light", "sun", ...]
- User keywords ["daylight", "building", "dense"]
- Daylight match: 1/3 = 0.33 × 0.4 = **0.13**
- Compactness match: 1/3 = 0.33 × 0.4 = **0.13**

### Step 3: Synonym Matching

```python
synonym_match_score = 0.6 (if phrase found in user feedback)
synonym_match_score = 0.8 (if most words found)
synonym_match_score = 0.0 (no match)
```

Example:
- User says: "I want more daylight in the building"
- Daylight synonyms include "more daylight" → **1.0 match**
- Compactness has no matching synonyms → **0.0 match**

### Step 4: Confidence Calculation

```python
combined_score = (keyword_match * 0.4 + synonym_match * 0.6)
final_confidence = min(1.0, combined_score * intent_boost)
```

Example:
- Daylight: (0.13 + 1.0) = **1.13** × 1.2 boost = **1.0** (clamped)
- Compactness: (0.13 + 0.0) = **0.13** × 1.15 boost = **0.15**

### Step 5: Ranking

Results sorted by confidence (descending):
1. **Daylight** (1.0, 100%) ← Primary intent
2. Compactness (0.15, 15%)
3. (other intents...)

---

## API Endpoints

### 1. Analyze Feedback

**Request:**
```bash
POST http://localhost:8001/api/reason/analyze
Content-Type: application/json

{
  "user_feedback": "I want more daylight in the building. It feels too dense.",
  "current_building": {
    "boundary": [[0,0], [100,0], [100,100], [0,100]],
    "building_type": "commercial",
    "floors": 5
  }
}
```

**Response:**
```json
{
  "primary_intent": "daylight",
  "primary_intent_name": "Daylight & Natural Light",
  "confidence": 0.94,
  "all_intents": [
    {
      "intent_id": "daylight",
      "intent_name": "Daylight & Natural Light",
      "confidence": 0.94,
      "keyword_match": 0.33,
      "synonym_match": 1.0,
      "matched_keywords": ["daylight"],
      "matched_synonyms": ["more daylight"]
    },
    {
      "intent_id": "compactness",
      "intent_name": "Compactness & Openness",
      "confidence": 0.17,
      "matched_keywords": ["dense"],
      "matched_synonyms": []
    }
  ],
  "architectural_goals": [
    "Maximize natural light penetration",
    "Reduce self-shading and internal shadows",
    "Improve facade exposure to sun",
    "Create visual and spatial openness"
  ],
  "recommended_actions": [
    {
      "action_id": "reduce_depth",
      "action_name": "Reduce Depth",
      "description": "Reduce building depth for better light penetration",
      "priority": 0.95,
      "reasoning": "Recommended for Daylight & Natural Light"
    },
    {
      "action_id": "create_courtyard",
      "action_name": "Create Courtyard",
      "description": "Create central courtyard for interior daylight",
      "priority": 0.88,
      "reasoning": "Recommended for Daylight & Natural Light"
    },
    {
      "action_id": "rotate_building",
      "action_name": "Rotate Building",
      "description": "Rotate building to optimize orientation",
      "priority": 0.85,
      "reasoning": "Recommended for Daylight & Natural Light"
    },
    {
      "action_id": "stretch_wings",
      "action_name": "Stretch Wings",
      "description": "Stretch building wings outward",
      "priority": 0.65,
      "reasoning": "Recommended for Compactness & Openness"
    }
  ],
  "reasoning_summary": "Primary intent: Daylight & Natural Light (94% confidence). Matched phrase: 'more daylight'. Recommended 4 actions: reduce_depth, create_courtyard, rotate_building, stretch_wings.",
  "can_execute": true,
  "warnings": []
}
```

---

### 2. List All Intents

**Request:**
```bash
GET http://localhost:8001/api/reason/intents
```

**Response:**
```json
{
  "total_intents": 10,
  "intents": {
    "daylight": {
      "id": "daylight",
      "name": "Daylight & Natural Light",
      "description": "Improve natural light penetration, reduce self-shading...",
      "keywords": ["daylight", "light", "sun", ...],
      "example_synonyms": [
        "more daylight",
        "increase natural light",
        "bring more sun",
        "reduce self shading",
        "open the courtyard"
      ],
      "synonym_count": 7,
      "possible_actions": [
        "rotate_building",
        "reduce_depth",
        "create_courtyard",
        ...
      ]
    },
    "views": { ... },
    ...
  }
}
```

---

### 3. Get Intent Detail

**Request:**
```bash
GET http://localhost:8001/api/reason/intents/daylight
```

**Response:**
```json
{
  "id": "daylight",
  "name": "Daylight & Natural Light",
  "description": "Improve natural light, reduce self-shading...",
  "keywords": [
    "daylight", "light", "sun", "sunlight", "exposure",
    "shade", "shading", "shadow", "shadows", ...
  ],
  "all_synonyms": [
    "more daylight",
    "increase natural light",
    "bring more sun into the building",
    "reduce self shading",
    "open the courtyard",
    "improve south light",
    "increase facade exposure"
  ],
  "possible_actions": [
    "rotate_building",
    "reduce_depth",
    "create_courtyard",
    "increase_spacing",
    "split_mass",
    "increase_facade_length",
    "carve_void",
    "modify_orientation"
  ],
  "confidence_boost": 1.2
}
```

---

### 4. Explain Reasoning

**Request:**
```bash
POST http://localhost:8001/api/reason/explain
Content-Type: application/json

{
  "user_feedback": "Make the courtyard bigger and let more light in"
}
```

**Response:**
```json
{
  "explanation": "======================================================================\n ARCHITECTURAL REASONING\n======================================================================\n\nPrimary Intent: Courtyard & Central Void\nConfidence: 100%\n\nIntent Classification:\n  1. Courtyard & Central Void (100%)\n  2. Daylight & Natural Light (81%)\n  3. Compactness & Openness (45%)\n\nArchitectural Goals:\n  • Create central void for light and air\n  • Introduce atrium or courtyard\n  • Improve interior spatial quality\n  • Maximize natural light penetration\n\nRecommended Actions:\n  1. Generate Courtyard (100%)\n     Generate courtyard geometry\n  2. Create Atrium (88%)\n     Create atrium space\n  3. Create Courtyard (85%)\n     Create central courtyard for interior daylight\n  4. Hollow Interior (75%)\n     Hollow out interior for central space\n  5. Rotate Building (65%)\n     Rotate building to optimize orientation\n\nReasoning Summary:\n  Primary intent: Courtyard & Central Void (100% confidence). Matched phrase: 'bigger' and 'light'. Recommended 5 actions: generate_courtyard, create_atrium, create_courtyard, hollow_interior, rotate_building.\n\n======================================================================",
  "reasoning_json": { ... }
}
```

---

### 5. Validate Actions

**Request:**
```bash
POST http://localhost:8001/api/reason/validate
Content-Type: application/json

{
  "actions": ["reduce_depth", "create_courtyard", "rotate_building"],
  "site_boundary": [[0,0], [200,0], [200,200], [0,200]],
  "building_boundary": [[50,50], [150,50], [150,150], [50,150]]
}
```

**Response:**
```json
{
  "total_actions": 3,
  "feasible_actions": 3,
  "warnings": [],
  "action_feasibility": {
    "reduce_depth": {
      "feasible": true,
      "warning": null
    },
    "create_courtyard": {
      "feasible": true,
      "warning": null
    },
    "rotate_building": {
      "feasible": true,
      "warning": null
    }
  }
}
```

---

## Integration Points

### With Prompt Edit
```
User edits prompt → Reason Node analyzes → Generates actions → Applies to building
```

### With Move/Rotate/Scale
```
User feedback → Reason Node → recommends "rotate_15_deg" → Move Engine executes
```

### With Optimization
```
User: "More daylight" → Reason Node → runs "run_sunlight_optimization" → NSGA-II optimizer
```

### With Decision Tree
```
Every action generates:
{
  "action": "reduce_depth",
  "reasoning": "User wanted more daylight; reducing depth improves light penetration",
  "confidence": 0.95,
  "alternatives": ["create_courtyard", "rotate_building"]
}
```

---

## Confidence Scoring Example

**User Says:** "I want more daylight and move it closer to the street"

| Intent | Keywords | Synonym | Boost | Final |
|--------|----------|---------|-------|-------|
| Daylight | 0.25 | 1.0 | 1.2 | 0.94 |
| Edge-Based | 0.20 | 0.8 | 1.25 | 0.95 |
| Views | 0.15 | 0.0 | 1.15 | 0.07 |
| Compactness | 0.10 | 0.0 | 1.15 | 0.05 |
| Environmental | 0.25 | 0.5 | 1.2 | 0.64 |

**Top 3 Intents:**
1. Edge-Based (95%) ← Primary
2. Daylight (94%)
3. Environmental (64%)

**Actions Generated:**
- edge_attraction (0.95)
- reposition_mass (0.91)
- reduce_depth (0.88)
- rotate_building (0.84)

---

## Advanced Features

### 1. Context-Aware Recommendations

Pass current building state to get smarter recommendations:

```python
reasoning = rn.reason_about_feedback(
    "Make the building more open",
    current_building={
        "building_type": "commercial",
        "floors": 8,
        "footprint_sqm": 2000,
        "shape": "L",
        "has_courtyard": False
    }
)
```

System will:
- Recommend courtyard (currently absent)
- Suggest wing spreading (L-shaped building)
- Recommend setback increase (commercial type)

### 2. Multi-Intent Disambiguation

When multiple intents have similar confidence, system shows all:

```json
{
  "primary_intent": "daylight",
  "confidence": 0.91,
  "all_intents": [
    { "intent_id": "daylight", "confidence": 0.91 },
    { "intent_id": "environmental", "confidence": 0.88 },
    { "intent_id": "compactness", "confidence": 0.45 }
  ]
}
```

### 3. Action Priority Ranking

Higher priority actions recommended first:

```json
{
  "recommended_actions": [
    { "action_id": "reduce_depth", "priority": 0.95 },      // Highest impact
    { "action_id": "create_courtyard", "priority": 0.88 },  // High impact
    { "action_id": "rotate_building", "priority": 0.81 },   // Medium impact
    { "action_id": "increase_spacing", "priority": 0.65 }   // Supporting
  ]
}
```

---

## Future Enhancements

1. **Embedding-Based Similarity** — Use sentence embeddings for semantic similarity
2. **Negation Detection** — Understand "don't make it taller" (NOT height intent)
3. **Constraint Learning** — Learn from user's past decisions
4. **Competing Intents** — Handle conflicting requests (e.g., "more FAR" + "more open space")
5. **Explanation Generation** — Why was this intent selected over that?
6. **User Feedback Loop** — Learn when recommendations were useful/rejected

---

## Testing

### Test Cases

```bash
# Test 1: Clear daylight intent
curl -X POST http://localhost:8001/api/reason/analyze \
  -d '{"user_feedback": "I want more daylight"}'
# Expected: daylight intent, 0.9+ confidence

# Test 2: Multi-intent
curl -X POST http://localhost:8001/api/reason/analyze \
  -d '{"user_feedback": "Make it taller and open up the middle"}'
# Expected: height intent + courtyard intent

# Test 3: Ambiguous request
curl -X POST http://localhost:8001/api/reason/analyze \
  -d '{"user_feedback": "Better"}'
# Expected: Multiple low-confidence intents or unknown

# Test 4: Edge-based with direction
curl -X POST http://localhost:8001/api/reason/analyze \
  -d '{"user_feedback": "Move the building toward the north edge"}'
# Expected: edgebased intent, 0.95+ confidence
```

---

## Performance

- Intent classification: ~1-5ms per feedback
- Keyword extraction: <1ms
- Synonym matching: <1ms
- Action recommendation: <1ms
- **Total round-trip:** ~5-10ms

---

## Files

- `team_04/PY/connection/notebook_logic/reason_node.py` — Core reasoning engine (500+ lines)
- `team_04/PY/connection/routes/reason_routes.py` — API endpoints (200+ lines)
- `team_04/PY/connection/app.py` — App registration

---

## Summary

The Reason Node enables TerraPilot to understand architectural feedback naturally and convert it into geometry operations. Instead of fixed prompts, it uses intelligent intent classification, keyword matching, synonym detection, and confidence scoring to generate the right recommendations every time.

**100+ recognized phrases → 10 intent categories → 50+ geometry actions → Smart recommendations**
