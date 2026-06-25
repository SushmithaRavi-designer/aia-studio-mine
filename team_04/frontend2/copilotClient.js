// Drives the conversation: sends user/action messages to /copilot, applies the
// returned reply, actions, view, and stage to the store.
//
// Until the backend orchestrator exists (Slice 2) this degrades gracefully to a
// local stub so the shell is interactive on its own.

import { api } from "./core/api.js";
import { getState, setState, pushMessage, setStatus } from "./core/store.js";
import { STAGE_VIEW } from "./core/stages.js";
import { setBusy } from "./panels/copilot.js";
import { dispatchView } from "./panels/center.js";

function closeRing(points) {
  const ring = points.map((p) => [Number(p[0]), Number(p[1])]);
  if (ring.length && (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1])) {
    ring.push([ring[0][0], ring[0][1]]);
  }
  return ring;
}

function shapeTypeLabel(shapeType) {
  const s = String(shapeType || "rectangle").toLowerCase();
  const map = { h_shape: "H Shape", u_shape: "U Shape", l_shape: "L Shape",
    rectangle: "Rectangle", courtyard: "Courtyard", tower_podium: "Tower + Podium",
    i_shape: "I Shape" };
  return map[s] || s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function syncOptionsFromView(view) {
  if (!view || !view.payload) return;
  const result = view.payload.result;
  if (!result) return;
  const options = result.best_4_options || result.options || null;
  if (options && options.length) {
    const shapesByType = { ...getState().shapesByType };
    for (const o of options) {
      const t = shapeTypeLabel(o.shape_type);
      shapesByType[t] = shapesByType[t] || [];
      if (!shapesByType[t].some((x) => x.option_id === o.option_id)) shapesByType[t].push(o);
    }
    setState({
      options,
      shapesByType,
      optimizationScore: result.optimization_score ?? getState().optimizationScore,
      visibleOptionIds: new Set(options.map((o) => o.option_id)),
    });
  } else if (result.updated_geometry) {
    setState({ currentDesign: result.updated_geometry });
  }
}

function applyResponse(resp) {
  if (!resp) return;
  if (resp.stage) {
    const view = resp.view?.type || STAGE_VIEW[resp.stage] || getState().centerView;
    setState({ stage: resp.stage, centerView: view });
  } else if (resp.view?.type) {
    setState({ centerView: resp.view.type });
  }
  if (resp.status) setStatus(resp.status);
  if (resp.reply) {
    pushMessage("assistant", resp.reply, resp.actions || []);
  } else if (resp.actions) {
    setState({ actions: resp.actions });
  }
  // Pull generated/optimized options into the store so the explorer + viewer
  // stay in sync with the latest result.
  syncOptionsFromView(resp.view);

  // Track active tool when the orchestrator sets one.
  if (resp.tool) setState({ activeTool: resp.tool });

  // Forward any view payload to the active center view module.
  if (resp.view && resp.view.type) {
    dispatchView(resp.view).catch((e) => console.error("[copilot] view dispatch", e));
  }
  // Client-side download requests (export stage).
  if (resp.download) {
    const url = resp.download === "rhino" ? api.exportRhinoUrl() : api.exportIfcUrl();
    window.open(url, "_blank");
  }
  if (resp.go_home) {
    window.dispatchEvent(new CustomEvent("terrapilot:go-home"));
  }
}

// Local fallback used only when /copilot is unavailable.
function localStub(message) {
  return {
    reply:
      "I'm online, but the workflow orchestrator isn't wired up yet. " +
      `You said: *${message}*.`,
    actions: [],
    stage: getState().stage,
    status: "Copilot offline (stub)",
  };
}

export async function sendMessage(message, action = null) {
  if (action?.local && typeof action.handler === "function") {
    // Some actions are handled entirely client-side (e.g. open a download).
    await action.handler();
    return;
  }
  pushMessage("user", message);
  setBusy(true);
  setStatus("Thinking…");
  try {
    const s = getState();
    const boundaryGeojson =
      s.boundary && s.boundary.length >= 3
        ? { type: "Polygon", coordinates: [closeRing(s.boundary)] }
        : null;
    let resp;
    try {
      resp = await api.copilot(action?.message || message, s.stage, {
        action: action?.intent || null,
        args: action?.args || null,
        boundary_geojson: boundaryGeojson,
        selected_option_id: s.selectedOptionId || null,
        selected_part: s.selectedPart || null,
        active_tool: s.activeTool || null,
      });
    } catch (err) {
      if (err.status === 404) resp = localStub(message);
      else throw err;
    }
    applyResponse(resp);
  } catch (err) {
    console.error("[copilot] send failed", err);
    pushMessage("assistant", `⚠️ ${err.message || "Something went wrong."}`);
    setStatus("Error");
  } finally {
    setBusy(false);
  }
}

// Kick off the conversation when the workspace mounts. A fresh page load always
// begins a new project at the Site stage, so any state left over from a previous
// session is cleared first.
export async function greet() {
  try {
    await api.resetDesign("fresh_session").catch(() => {});
    const resp = await api.copilot("", getState().stage, { greeting: true }).catch((err) => {
      if (err.status === 404) {
        return {
          reply:
            "Welcome to **TerraPilot**. Please enter a site location — a place " +
            "name (e.g. *Bangalore*), an address, or coordinates like " +
            "*12.9716, 77.5946*.",
          actions: [],
          stage: getState().stage,
          status: "Ready · Site",
        };
      }
      throw err;
    });
    applyResponse(resp);
  } catch (err) {
    console.error("[copilot] greet failed", err);
    pushMessage(
      "assistant",
      "Welcome to **TerraPilot**. Please enter a site location to begin."
    );
  }
}
