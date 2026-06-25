// Thin fetch wrappers over the existing TerraPilot backend + new copilot/export routers.
// Every backend action TerraPilot supports is exposed here so panels/views never build
// URLs by hand. All endpoints are served at the site root by FastAPI.

async function request(path, { method = "GET", body, signal } = {}) {
  const opts = { method, signal, headers: {} };
  if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }
  if (!res.ok) {
    const detail = (data && (data.detail || data.message)) || res.statusText;
    const err = new Error(detail || `Request failed: ${path}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  // ---- copilot orchestrator (new) ----
  copilot: (message, stage, context = {}) =>
    request("/copilot", { method: "POST", body: { message, stage, context } }),

  // ---- global state ----
  getState: () => request("/state"),
  resetDesign: (reason = "reset") =>
    request("/reset-design", { method: "POST", body: { reason } }),

  // ---- stage 1: site ----
  setSiteLocation: (payload) =>
    request("/set-site-location", { method: "POST", body: payload }),
  loadSiteContext: () => request("/load-site-context", { method: "POST", body: {} }),
  siteState: () => request("/site-state"),
  siteContext: (forceRefresh = false) =>
    request(`/site-context${forceRefresh ? "?force_refresh=true" : ""}`),

  // ---- stage 2: boundary ----
  validateBoundary: (boundary_geojson) =>
    request("/validate-site-boundary", { method: "POST", body: { boundary_geojson } }),
  editBoundary: (payload) =>
    request("/edit-site-boundary", { method: "POST", body: payload }),
  confirmBoundary: (payload) =>
    request("/confirm-site-boundary", { method: "POST", body: payload }),

  // ---- stage 3: shapes ----
  generateOptions: (prompt) =>
    request("/generate-options", { method: "POST", body: { prompt } }),

  // ---- shape edit / manipulation ----
  promptEditDesign: (payload) =>
    request("/prompt-edit-design", { method: "POST", body: payload }),
  manipulateDesign: (payload) =>
    request("/manipulate-current-design", { method: "POST", body: payload }),
  acceptOption: (option_id) =>
    request("/accept-option", { method: "POST", body: { option_id } }),

  // ---- stage 4: optimize ----
  optimizeSite: (prompt, candidate_count) =>
    request("/optimize-site", { method: "POST", body: { prompt, candidate_count } }),
  optimizationState: () => request("/optimization-state"),
  optimizationHistory: () => request("/optimization-history"),
  bestOptions: () => request("/best-options"),

  // ---- export ----
  exportRhinoUrl: () => "/export/rhino",
  exportIfcUrl: () => "/export/ifc",
  sendToMcp: (best_only = false) =>
    request("/send-to-mcp", { method: "POST", body: { best_only } }),
};
