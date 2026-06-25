// 3D massing viewer (Three.js): renders generated buildings inside the confirmed
// site boundary, supports orbit/pan/zoom, hover tooltips on building parts, click
// selection with highlight, and eye-toggle visibility for optimization options.
//
// Geometry techniques (ExtrudeGeometry from footprint, orbit camera, raycast
// part classification) are adapted from the legacy frontend/viewer.js.

import { getState, setState, pushMessage } from "../core/store.js";

let scene, camera, renderer, rootGroup, raycaster, pointer, cam;
let inited = false;
let optionMeshes = [];
let selectedMesh = null;
let lastOptions = [];
let lastSite = null;
let ghostCandidates = []; // explored-but-not-selected options for the "solution space"
let showGhosts = true;

// Visibility is driven by the store's `visibleOptionIds` (single source of truth).
// `null` there means "no filter / show all"; a Set (even empty) means show exactly
// those ids. This avoids the viewer and explorer ever disagreeing about what's on.
function currentVisibleIds() {
  const v = getState().visibleOptionIds;
  return v instanceof Set ? v : null;
}

const tooltip = () => document.getElementById("part-tooltip");

function init() {
  if (inited) return;
  const container = document.getElementById("view-viewer");
  container.innerHTML = "";

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b14);
  scene.fog = new THREE.Fog(0x070b14, 340, 1600);

  camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 5000);
  camera.up.set(0, 0, 1);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.domElement.style.touchAction = "none";
  container.appendChild(renderer.domElement);

  cam = {
    target: new THREE.Vector3(0, 0, 0),
    radius: 220, theta: Math.PI * 0.25, phi: Math.PI * 0.32,
    dragging: false, moved: false, button: 0, lastX: 0, lastY: 0,
    minR: 20, maxR: 900,
  };
  updateCamera();

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();

  renderer.domElement.addEventListener("contextmenu", (e) => e.preventDefault());
  renderer.domElement.addEventListener("pointerdown", onDown);
  renderer.domElement.addEventListener("pointermove", onMove);
  renderer.domElement.addEventListener("pointerup", onUp);
  renderer.domElement.addEventListener("pointerleave", () => hideTooltip());
  renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

  rootGroup = new THREE.Group();
  scene.add(rootGroup);

  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const dir = new THREE.DirectionalLight(0xffffff, 1.15);
  dir.position.set(120, 160, 200);
  scene.add(dir);

  const grid = new THREE.GridHelper(400, 40, 0x2a4a6e, 0x14233c);
  grid.rotation.x = Math.PI / 2;
  scene.add(grid);

  inited = true;
  animate();
  window.addEventListener("resize", resize);
}

function resize() {
  const c = document.getElementById("view-viewer");
  if (!renderer || !camera || !c) return;
  camera.aspect = c.clientWidth / c.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(c.clientWidth, c.clientHeight);
}

function animate() {
  requestAnimationFrame(animate);
  if (camera && cam) camera.lookAt(cam.target);
  if (renderer && scene && camera) renderer.render(scene, camera);
}

function updateCamera() {
  const r = cam.radius, s = Math.sin(cam.phi);
  camera.position.set(
    cam.target.x + r * s * Math.cos(cam.theta),
    cam.target.y + r * s * Math.sin(cam.theta),
    cam.target.z + r * Math.cos(cam.phi)
  );
}

// ---- geometry helpers ----
function footprintShape(fp) {
  const shape = new THREE.Shape();
  if (!fp || !fp.length) return shape;
  shape.moveTo(fp[0][0], fp[0][1]);
  for (let i = 1; i < fp.length; i++) shape.lineTo(fp[i][0], fp[i][1]);
  shape.lineTo(fp[0][0], fp[0][1]);
  return shape;
}

function fpBounds(fp) {
  const xs = fp.map((p) => +p[0]), ys = fp.map((p) => +p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

function clearScene() {
  if (!rootGroup) return;
  while (rootGroup.children.length) {
    const c = rootGroup.children.pop();
    c.geometry?.dispose();
    c.material?.dispose();
  }
  optionMeshes = [];
  selectedMesh = null;
}

function drawBoundary(boundary) {
  if (!boundary || boundary.length < 3) return;
  const pts = boundary.map((p) => new THREE.Vector3(p[0], p[1], 0.05));
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([...pts, pts[0]]),
    new THREE.LineBasicMaterial({ color: 0x28e0d0, transparent: true, opacity: 0.95 })
  );
  rootGroup.add(line);
  // soft fill
  const fill = new THREE.Mesh(
    new THREE.ShapeGeometry(footprintShape(boundary)),
    new THREE.MeshBasicMaterial({ color: 0x0e2a44, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })
  );
  fill.position.z = 0.02;
  rootGroup.add(fill);
}

function drawOption(opt, color, opacity = 0.95, selectable = true) {
  if (!opt || !opt.footprint || opt.footprint.length < 3) return;
  const geo = new THREE.ExtrudeGeometry(footprintShape(opt.footprint), { depth: opt.height || 10, bevelEnabled: false });
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, metalness: 0.1, roughness: 0.68, transparent: true, opacity }));
  mesh.userData = { optionId: opt.option_id, option: opt };
  rootGroup.add(mesh);
  if (selectable) optionMeshes.push(mesh);
}

// Ghost shape: a faint translucent massing for an explored candidate, plus a
// glowing wireframe edge. Rejected = red tint, explored-valid = cyan tint.
function drawGhost(opt, rejected) {
  if (!opt || !opt.footprint || opt.footprint.length < 3) return;
  const color = rejected ? 0xff5f6d : 0x7c7bff;
  const geo = new THREE.ExtrudeGeometry(footprintShape(opt.footprint), { depth: opt.height || 10, bevelEnabled: false });
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: rejected ? 0.05 : 0.08, depthWrite: false,
  }));
  rootGroup.add(mesh);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: rejected ? 0.18 : 0.3 })
  );
  rootGroup.add(edges);
}

function centerCameraOn(boundary, options) {
  const all = [];
  (boundary || []).forEach((p) => all.push(p));
  (options || []).forEach((o) => (o.footprint || []).forEach((p) => all.push(p)));
  if (!all.length) return;
  const b = fpBounds(all);
  cam.target.set((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, 5);
  const span = Math.max(b.maxX - b.minX, b.maxY - b.minY, 30);
  cam.radius = span * 2.1;
  updateCamera();
}

// ---- main render ----
export function renderScene(site, options, { fitCamera = true } = {}) {
  init();
  lastSite = site || lastSite;
  lastOptions = options && options.length ? options : lastOptions;
  clearScene();

  const boundary = lastSite?.boundary || [];
  drawBoundary(boundary);

  // Ghost shapes: the explored solution space behind the chosen options.
  if (showGhosts && ghostCandidates.length) {
    const bestIds = new Set((lastOptions || []).map((o) => o.option_id));
    ghostCandidates.forEach((g) => {
      if (bestIds.has(g.option_id)) return;
      drawGhost(g, g.rejected);
    });
  }

  const filter = currentVisibleIds();
  const shown = (lastOptions || []).filter((o) => filter === null || filter.has(o.option_id));
  const selectedId = getState().selectedOptionId;
  const hasSelection = shown.some((o) => o.option_id === selectedId);
  shown.forEach((opt) => {
    const isSel = opt.option_id === selectedId;
    // Selected/best -> strong cyan, full opacity. Alternatives -> violet ghost,
    // lower opacity. Before any selection, all options stay clearly visible.
    if (isSel) drawOption(opt, 0x28e0d0, 1);
    else drawOption(opt, hasSelection ? 0x7c7bff : 0x28e0d0, hasSelection ? 0.55 : 0.85);
  });

  if (fitCamera) centerCameraOn(boundary, shown);
  highlightSelected(getState().selectedOptionId);
}

function highlightSelected(optionId) {
  if (selectedMesh?.material) { selectedMesh.material.emissive = new THREE.Color(0x000000); }
  selectedMesh = optionMeshes.find((m) => m.userData.optionId === optionId) || null;
  if (selectedMesh?.material) { selectedMesh.material.emissive = new THREE.Color(0x143526); }
}

// ---- part classification (for tooltips + selection) ----
function classifyPart(intersection, mesh) {
  const opt = mesh.userData.option || {};
  const b = fpBounds(opt.footprint || [[0, 0]]);
  const pt = intersection.point;
  const normal = intersection.face?.normal?.clone() || new THREE.Vector3(0, 0, 1);
  normal.transformDirection(mesh.matrixWorld);
  const axis = Math.abs(normal.z) > 0.7 ? "z" : Math.abs(normal.x) > Math.abs(normal.y) ? "x" : "y";
  let surface = "side_face";
  if (axis === "z") surface = normal.z >= 0 ? "roof_face" : "bottom_face";
  else if (axis === "x") surface = normal.x >= 0 ? "right_face" : "left_face";
  else surface = normal.y >= 0 ? "back_face" : "front_face";

  let part = "central_mass";
  const midX = (b.minX + b.maxX) / 2, midY = (b.minY + b.maxY) / 2;
  const spanX = Math.max(b.maxX - b.minX, 1), spanY = Math.max(b.maxY - b.minY, 1);
  if (pt.x < midX - spanX * 0.18) part = "left_wing";
  else if (pt.x > midX + spanX * 0.18) part = "right_wing";
  else if (pt.y < midY - spanY * 0.18) part = "front_block";
  else if (pt.y > midY + spanY * 0.18) part = "back_block";

  // rough metrics for the tooltip
  const area = Math.round(Math.abs(polyArea(opt.footprint || [])) / Math.max(1, partCount(part)));
  // option number (1-based) + score + selected/alternative status for the tooltip
  const optIndex = (lastOptions || []).findIndex((o) => o.option_id === mesh.userData.optionId);
  const optionNumber = optIndex >= 0 ? optIndex + 1 : null;
  const score = Number(opt.score);
  const isSelected = getState().selectedOptionId === mesh.userData.optionId;
  return {
    optionId: mesh.userData.optionId, part, surface,
    label: part.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    area, height: Math.round(opt.height || 0), floors: opt.floors || 0,
    optionNumber, score: Number.isFinite(score) ? score : null, isSelected,
    point: [pt.x, pt.y, pt.z],
  };
}

function partCount(part) { return part === "central_mass" ? 1 : 3; }
function polyArea(fp) {
  let a = 0;
  for (let i = 0; i < fp.length - 1; i++) a += fp[i][0] * fp[i + 1][1] - fp[i + 1][0] * fp[i][1];
  return a / 2;
}

// ---- tooltip ----
function showTooltip(part, clientX, clientY) {
  const t = tooltip();
  if (!t) return;
  // Lead with the option number + status + score (per request), then the part detail.
  const titleNum = part.optionNumber ? `Option ${part.optionNumber}` : part.label;
  const statusTag = part.optionNumber
    ? `<span class="pt-tag ${part.isSelected ? "sel" : "alt"}">${part.isSelected ? "Selected" : "Alternative"}</span>`
    : "";
  const scoreLine = part.score != null ? `Score: ${part.score.toFixed(2)}<br/>` : "";
  t.innerHTML = `<div class="pt-title">${titleNum} ${statusTag}</div>
    ${scoreLine}
    <span class="pt-dim">${part.label}</span> · ${part.height} m · ${part.floors} fl`;
  t.style.left = clientX + 16 + "px";
  t.style.top = clientY + 12 + "px";
  t.classList.remove("hidden");
}
function hideTooltip() { tooltip()?.classList.add("hidden"); }

// ---- interaction ----
function onDown(e) { cam.dragging = true; cam.moved = false; cam.button = e.button; cam.lastX = e.clientX; cam.lastY = e.clientY; }
function onUp(e) {
  cam.dragging = false;
  if (!cam.moved) performPick(e);
}
function onMove(e) {
  if (cam.dragging) {
    const dx = e.clientX - cam.lastX, dy = e.clientY - cam.lastY;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) cam.moved = true;
    if (cam.button === 2) {
      const s = Math.max(cam.radius * 0.0018, 0.02);
      cam.target.x -= dx * s; cam.target.y += dy * s;
    } else {
      cam.theta -= dx * 0.006;
      cam.phi = Math.min(Math.PI - 0.1, Math.max(0.1, cam.phi + dy * 0.006));
    }
    cam.lastX = e.clientX; cam.lastY = e.clientY;
    updateCamera();
    hideTooltip();
  } else {
    hoverPick(e);
  }
}
function onWheel(e) {
  e.preventDefault();
  cam.radius = Math.min(cam.maxR, Math.max(cam.minR, cam.radius * (e.deltaY > 0 ? 1.08 : 0.92)));
  updateCamera();
}

function castRay(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObjects(optionMeshes, false);
}

function hoverPick(e) {
  if (!optionMeshes.length) return hideTooltip();
  const hits = castRay(e);
  if (!hits.length) return hideTooltip();
  showTooltip(classifyPart(hits[0], hits[0].object), e.clientX, e.clientY);
}

function performPick(e) {
  if (!optionMeshes.length) return;
  const hits = castRay(e);
  if (!hits.length) return;
  const mesh = hits[0].object;
  const part = classifyPart(hits[0], mesh);
  setState({ selectedOptionId: mesh.userData.optionId, selectedPart: { part: part.part, surface: part.surface } });
  highlightSelected(mesh.userData.optionId);
  // surface the edit tools in the copilot
  pushMessage(
    "assistant",
    `Selected **${part.label}** (${part.area.toLocaleString()} m², ${part.height} m, ${part.floors} floors). ` +
    "Pick a tool and tell me what to do:",
    [
      { label: "Move", message: "use move tool" },
      { label: "Rotate", message: "use rotate tool" },
      { label: "Scale", message: "use scale tool" },
      { label: "Push/Pull", message: "use push pull tool" },
      { label: "Optimize", message: "optimize", primary: true },
    ]
  );
}

// ---------------------------------------------------------------------------
export function activate() {
  init();
  setTimeout(resize, 60);
  // re-render from store if we have options but nothing drawn yet — and only
  // when no visibility filter is active, so activating the view never overrides
  // a "hide all / hide some" selection.
  const s = getState();
  if (s.options?.length && !optionMeshes.length) {
    renderScene(s.site, s.options);
  }
}

// debug/verification probe: number of building meshes currently in the scene
window.__optionMeshCount = () => optionMeshes.length;
window.__ghostCount = () => ghostCandidates.length;

export async function onAction(payload) {
  init();
  const action = payload.action;
  if (action === "render_options") {
    const result = payload.result || {};
    const options = result.best_4_options || result.options || [];
    // Capture the explored solution space for ghost shapes: candidates that have
    // a footprint but weren't selected. Marked rejected if they failed constraints.
    const pop = result.population || result.optimization_history || [];
    ghostCandidates = (Array.isArray(pop) ? pop : [])
      .filter((c) => Array.isArray(c.footprint) && c.footprint.length >= 3)
      .slice(0, 24)
      .map((c) => ({
        option_id: c.option_id || `ghost_${Math.random().toString(36).slice(2)}`,
        footprint: c.footprint,
        height: c.height || 10,
        rejected: c.status === "invalid" || c.status === "rejected" || c.valid === false || c.constraint_report?.passed === false,
      }));
    // New options are all visible by default. syncOptionsFromView has already
    // populated visibleOptionIds in the store; ensure it covers these ids.
    setState({ visibleOptionIds: new Set(options.map((o) => o.option_id)) });
    const s = getState();
    setTimeout(() => { resize(); renderScene(s.site, options); }, 80);
  } else if (action === "update_geometry" || action === "restore") {
    const result = payload.result || {};
    const geom = result.updated_geometry || result.restored_geometry;
    if (geom) {
      const s = getState();
      setTimeout(() => { resize(); renderScene(s.site, [geom], { fitCamera: false }); }, 60);
    }
  } else if (action === "set_visibility") {
    setState({ visibleOptionIds: payload.visible_ids ? new Set(payload.visible_ids) : null });
    const s = getState();
    renderScene(s.site, s.options, { fitCamera: false });
  }
}

// expose for optimize/compare slices.
// `ids` semantics:
//   null      -> no filter, show all options
//   []        -> show none (every eye toggled off)
//   [a, b...] -> show exactly these option ids
// Writes the store so the explorer icons and the viewer never diverge.
export function setVisibleOptions(ids) {
  setState({ visibleOptionIds: Array.isArray(ids) ? new Set(ids) : null });
  const s = getState();
  renderScene(s.site, s.options, { fitCamera: false });
}
