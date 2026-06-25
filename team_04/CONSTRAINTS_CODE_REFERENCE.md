# TerraPilot Optimization Constraints — Code Reference

Quick reference for finding and understanding the constraint system code.

## Module Locations

### Core Constraint Modules

**1. Setback Rules** 
- File: `team_04/PY/connection/notebook_logic/setback_rules.py` (336 lines)
- Key class: `SetbackRules` (NamedTuple)
- Key dict: `SETBACK_RULES_BY_TYPE` — stores rules by building type
- Key functions:
  - `get_setback_rules(building_type)` — line 74
  - `create_buildable_area(site_boundary, setback_rules)` — line 90
  - `check_setback_compliance(building_footprint, buildable_area)` — line 123
  - `calculate_setback_violation(building_footprint, buildable_area)` — line 147
  - `calculate_open_space_percentage(site_boundary, building_footprint)` — line 181

**2. Sunlight Analysis**
- File: `team_04/PY/connection/notebook_logic/sunlight_analysis.py` (421 lines)
- Key classes:
  - `SunPosition` (NamedTuple) — line 23
  - `SunData` (NamedTuple) — line 30
- NOAA equations:
  - `julian_day(date)` — line 45
  - `equation_of_time(jd)` — line 54
  - `solar_declination(jd)` — line 80
  - `calculate_sun_position(latitude, longitude, date)` — line 102
- Sun exposure analysis:
  - `calculate_sunrise_sunset(latitude, longitude, date)` — line 167
  - `get_sun_data(latitude, longitude, date)` — line 212
  - `calculate_facade_exposure(building_footprint, sun_position, facade_normal)` — line 248
  - `calculate_sun_exposure(building_footprint, site_boundary, sun_data)` — line 285
  - `score_daylight(building_footprint, site_boundary, sun_data)` — line 377
  - `calculate_seasonal_exposure(building_footprint, site_boundary, latitude, longitude)` — line 421

**3. Edge-Based Optimization**
- File: `team_04/PY/connection/notebook_logic/edge_based_optimizer.py` (340 lines)
- Key class: `EdgeMetadata` (NamedTuple) — line 22
- Distance calculation:
  - `calculate_distance_to_edge(point, edge_start, edge_end)` — line 40
  - `calculate_edge_attraction_score(building_footprint, selected_edge)` — line 75
- Placement operations:
  - `get_edge_normal(edge)` — line 114
  - `move_candidate_towards_edge(building_footprint, selected_edge, distance_from_edge)` — line 141
  - `get_edge_direction_angle(edge)` — line 203
  - `align_building_to_edge(building_footprint, selected_edge, rotation_degrees)` — line 216
- Candidate generation:
  - `generate_candidates_near_edge(site_boundary, selected_edge, buildable_area, base_footprint, num_candidates)` — line 263
  - `validate_edge_alignment(building_footprint, selected_edge, tolerance_degrees)` — line 322
  - `create_edge_metadata_from_context(edge_data)` — line 378

**4. Integrated Constraints**
- File: `team_04/PY/connection/notebook_logic/optimization_constraints.py` (338 lines)
- Validation:
  - `validate_optimization_candidate(candidate_boundary, site_boundary, building_type)` — line 22
    - Site boundary check (line 51-74)
    - Setback compliance check (line 76-90)
    - Open space check (line 94-104)
- Scoring:
  - `score_optimization_candidate(candidate, site_boundary, context_edges, site_latitude, site_longitude, selected_edge_id)` — line 116
    - Setback score (line 156-161)
    - Sunlight score (line 164-170)
    - Daylight score (line 173-179)
    - Edge attraction score (line 182-194)
    - Open space score (line 197-201)
    - Weighted total (line 204-223)
- Batch operations:
  - `generate_and_validate_candidates(boundary, site_boundary, num_candidates, building_type, context_edges, site_latitude, site_longitude, selected_edge_id)` — line 238

### API Routes

**Constraint Endpoints**
- File: `team_04/PY/connection/routes/constraints_routes.py` (210+ lines)
- Request models (line 21-68):
  - `ValidateRequest`
  - `ScoreRequest`
  - `SetbackRequest`
  - `SunlightRequest`
  - `EdgeAttractionRequest`
  - `OptimizeCandidatesRequest`
- Endpoints:
  - `GET /setback-rules` — line 74
  - `POST /validate` — line 90
  - `POST /score` — line 104
  - `POST /sunlight-analysis` — line 126
  - `POST /edge-attraction` — line 166
  - `POST /optimize-candidates` — line 193
  - `GET /health` — line 210

**Edge Selection Endpoints**
- File: `team_04/PY/connection/routes/site_routes.py` (87 lines)
- Request model (line 28-29):
  - `SelectEdgeRequest`
- Endpoints:
  - `POST /select-edge` — line 50
  - `GET /selected-edge` — line 74

**Session Optimization (Main Integration)**
- File: `team_04/PY/connection/routes/session_optimize_routes.py` (320+ lines)
- Key sections:
  - Import constraint module (line 29)
  - Load selected edge (line 245-256)
  - Validate options (line 274-278)
  - Score options (line 281-293)
  - Build option dict with constraint scores (line 301-340)
  - Filter to valid options (line 362-371)
  - Dedupe and finalize (line 373-377)

### App Registration

**Main App**
- File: `team_04/PY/connection/app.py` (187 lines)
- Import constraint routes (line 38)
- Register router (line 89)

## Key Code Snippets

### Site Boundary Validation

Location: `optimization_constraints.py:51-74`

```python
# Check if building is completely inside site
site_poly = Polygon(site_boundary)
if not site_poly.is_valid:
    site_poly = site_poly.buffer(0)

candidate_poly = Polygon(candidate_boundary)
if not candidate_poly.is_valid:
    candidate_poly = candidate_poly.buffer(0)

if not site_poly.contains(candidate_poly):
    result["violations"].append("outside_site_boundary")
    return result  # Reject immediately
```

### Buildable Area Creation

Location: `setback_rules.py:90-120`

```python
def create_buildable_area(site_boundary, setback_rules):
    """Creates inset polygon using negative buffer."""
    site_poly = Polygon(site_boundary)
    max_setback = max(
        setback_rules.front_setback,
        setback_rules.rear_setback,
        setback_rules.side_setback
    )
    # Negative buffer = inset polygon
    buildable = site_poly.buffer(-max_setback)
    return buildable
```

### Constraint Scoring

Location: `optimization_constraints.py:204-223`

```python
weights = {
    "setback_score": 0.20,
    "sunlight_score": 0.20,
    "daylight_score": 0.15,
    "edge_attraction_score": 0.15 if selected_edge_id else 0.0,
    "road_access_score": 0.10,
    "open_space_score": 0.10,
    "density_score": 0.10,
}

# Renormalize if edge not selected
if not selected_edge_id:
    remaining_weight = weights.pop("edge_attraction_score", 0)
    total_weight = sum(weights.values())
    if total_weight > 0:
        for key in weights:
            weights[key] = weights[key] * (1 + remaining_weight / total_weight)

total_score = sum(scores[key] * weights.get(key, 0) for key in scores)
```

### Option Filtering

Location: `session_optimize_routes.py:362-371`

```python
# Use only valid options
final_options = valid_options if valid_options else options

# De-duplicate and finalize
distinct = option_diversity.dedupe(final_options, top_n=body.saved_option_count)
distinct = option_diversity.ensure_count(distinct, final_options, top_n=body.saved_option_count)

# If no valid options, warn user
if not distinct and options:
    distinct = [max(options, key=lambda x: x.get("combined_score", 0))]
    for opt in distinct:
        opt["warning"] = "No options passed constraint validation."
```

## Validation Pipeline

```
POST /sessions/{id}/optimize
  │
  ├─ Load site_boundary from state
  ├─ Load selected_edge_id from selected_edge.json
  ├─ Load context_edges from urban_context
  │
  └─> view_optimization_runtime.optimize()
      └─> Generates 20+ candidates via NSGA-II
          │
          └─> For each candidate:
              │
              ├─> optimization_constraints.validate_optimization_candidate()
              │   ├─ Check: site_poly.contains(candidate_poly)
              │   ├─ Check: buildable_area.contains(candidate_poly)
              │   ├─ Check: open_space >= min_open_space
              │   └─ Return: {valid: bool, violations: [...], constraints: {...}}
              │
              ├─ If valid:
              │   └─> optimization_constraints.score_optimization_candidate()
              │       ├─ setback_score = 100 if compliant else 0
              │       ├─ sunlight_score = 0-100 from sa.calculate_sun_exposure()
              │       ├─ daylight_score = 0-100 from sa.score_daylight()
              │       ├─ edge_attraction_score = 0-100 if edge selected
              │       ├─ road_access_score = 50 (placeholder)
              │       ├─ open_space_score = min(100, open_space_pct)
              │       ├─ density_score = 50 (placeholder)
              │       └─ total_score = weighted sum
              │
              └─ Add to valid_options[] with:
                 - All constraint scores
                 - validation_report (constraint status)
                 - is_valid flag
  
  └─> Return valid_options (sorted by constraint_total_score)
```

## Testing Entry Points

### Test Validation

```python
from connection.notebook_logic import optimization_constraints as oc

# Test single candidate
validation = oc.validate_optimization_candidate(
    candidate_boundary=[[100,100], [200,100], [200,200], [100,200]],
    site_boundary=[[0,0], [400,0], [400,400], [0,400]],
    building_type="commercial"
)
assert validation["valid"] == True
assert validation["constraints"]["site_boundary"]["passed"] == True
```

### Test Scoring

```python
from connection.notebook_logic import optimization_constraints as oc

# Test scoring
score_result = oc.score_optimization_candidate(
    candidate={"position": [[100,100], [200,100], [200,200], [100,200]], "rotation": 0},
    site_boundary=[[0,0], [400,0], [400,400], [0,400]],
    site_latitude=37.7749,
    site_longitude=-122.4194,
    selected_edge_id="north_edge",
    context_edges=[...]
)
assert score_result["valid"] == True
assert 0 <= score_result["total_score"] <= 100
```

### Test Edge Selection

```python
# Test edge selection API
curl -X POST http://localhost:8001/api/site/select-edge \
  -d '{"edge_id": "north_edge", "edge_data": {...}}'

# Verify selection
curl http://localhost:8001/api/site/selected-edge
# Returns: {"selected_edge_id": "north_edge", "edge_data": {...}}
```

## Configuration

### Setback Rules (Hardcoded)

Location: `setback_rules.py:31-67`

```python
SETBACK_RULES_BY_TYPE = {
    "residential": SetbackRules(
        front_setback=5.0,
        rear_setback=3.0,
        side_setback=3.0,
        min_open_space=30.0,
        description="Residential: 5m front, 3m rear, 3m sides, 30% open space"
    ),
    # ... other types ...
}
```

### Scoring Weights

Location: `optimization_constraints.py:204-212`

```python
weights = {
    "setback_score": 0.20,
    "sunlight_score": 0.20,
    "daylight_score": 0.15,
    "edge_attraction_score": 0.15,  # if edge selected
    "road_access_score": 0.10,
    "open_space_score": 0.10,
    "density_score": 0.10,
}
```

### Edge Attraction Distance

Location: `edge_based_optimizer.py:75-79`

```python
def calculate_edge_attraction_score(
    building_footprint: list[list[float]],
    selected_edge: EdgeMetadata,
    max_attraction_distance: float = 50.0,  # meters
) -> float:
```

## State Files

### Selected Edge State

Location: `team_04/PY/connection/data/selected_edge.json`

```json
{
  "edge_id": "north_edge",
  "edge_data": {
    "id": "north_edge",
    "label": "North Edge",
    "direction": "North",
    "compassAngle": 0,
    "compassSector": "N",
    "a": [100, 200],
    "b": [300, 200],
    "mid": [200, 200]
  }
}
```

### Confirmed Site State

Location: `team_04/PY/connection/data/confirmed_site.json`

```json
{
  "boundary": [[0,0], [400,0], [400,400], [0,400]],
  "origin": {"lng": -122.4194, "lat": 37.7749},
  "area_sqm": 160000.0,
  "location_name": "San Francisco Site",
  "confirmed_at": "2026-06-19T12:34:56.789Z"
}
```

## Performance Profiling

To measure performance:

```python
import time
from connection.notebook_logic import optimization_constraints as oc

# Measure validation time
start = time.time()
validation = oc.validate_optimization_candidate(...)
print(f"Validation: {(time.time() - start) * 1000:.1f}ms")

# Measure scoring time
start = time.time()
score = oc.score_optimization_candidate(...)
print(f"Scoring: {(time.time() - start) * 1000:.1f}ms")

# Measure batch operation time
start = time.time()
candidates = oc.generate_and_validate_candidates(...)
print(f"Batch ({len(candidates)} candidates): {(time.time() - start) * 1000:.1f}ms")
```
