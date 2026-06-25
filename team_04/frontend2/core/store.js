// Minimal observable app store. One state object, subscribe()/setState() with
// shallow merge. Panels subscribe and re-render on change. No framework needed.

import { STAGES } from "./stages.js";

const listeners = new Set();

const state = {
  stage: STAGES.SITE,
  status: "Ready",

  // chat transcript: { role: 'assistant'|'user', text, actions?, ts }
  messages: [],
  // action buttons currently offered by the copilot
  actions: [],

  // which center view is shown: 'map' | 'viewer' | 'compare' | 'evolution'
  centerView: "map",

  // site
  site: null, // serialized SiteContext from backend
  location: null, // { name, lat, lng } once a location is set (not yet saved)
  locationSaved: false,
  boundary: [], // [[lng,lat], ...] working polygon
  boundarySaved: false,

  // shapes / designs
  options: [], // best_4_options or generated options (GeometryObject[])
  shapesByType: {}, // { "H Shape": [GeometryObject], ... } for the explorer
  currentDesign: null,
  selectedOptionId: null,
  selectedPart: null, // { part, surface } from viewer pick
  activeTool: null, // 'move' | 'rotate' | 'scale' | 'push_pull'

  // optimization
  optimizationScore: null,
  visibleOptionIds: new Set(), // eye-toggled options shown in viewer

  // compare
  compareIds: [],
  compareRows: [],

  // map runtime handles (not serialized)
  map: null,

  // ---- scanning state machine (drives the center scan-line HUD) ----
  isCopilotThinking: false,
  isLocatingSite: false,
  isBoundaryActivating: false,
  isAnalyzingBoundary: false,
  isOptimizing: false,
};

// Combined scan flag — true while any processing phase is active.
export function isScanning(s = state) {
  return Boolean(
    s.isCopilotThinking ||
      s.isLocatingSite ||
      s.isBoundaryActivating ||
      s.isAnalyzingBoundary ||
      s.isOptimizing
  );
}

export function getState() {
  return state;
}

export function setState(patch) {
  Object.assign(state, typeof patch === "function" ? patch(state) : patch);
  emit();
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of listeners) {
    try {
      fn(state);
    } catch (err) {
      console.error("[store] listener error", err);
    }
  }
}

// Convenience: append a chat message and re-render.
export function pushMessage(role, text, actions = []) {
  state.messages = [...state.messages, { role, text, actions, ts: Date.now() }];
  state.actions = role === "assistant" ? actions : state.actions;
  emit();
}

export function setStatus(status) {
  state.status = status;
  emit();
}
