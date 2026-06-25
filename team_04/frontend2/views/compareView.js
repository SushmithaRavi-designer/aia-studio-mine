// Comparison table view. Builds a metric-by-option table from the stored options,
// highlighting the best value in each row. Driven by the orchestrator's "compare"
// intent (option_ids) or, if none given, compares all current options.

import { getState } from "../core/store.js";

// metric definitions: [label, accessor, higherIsBetter, formatter]
const METRICS = [
  ["Score", (o) => num(o.score), true, (v) => v.toFixed(2)],
  ["FAR", (o) => metric(o, "far"), true, (v) => v.toFixed(2)],
  ["Daylight", (o) => metric(o, "daylight_factor"), true, (v) => v.toFixed(2)],
  ["Open Space", (o) => metric(o, "open_space_ratio"), true, (v) => (v * 100).toFixed(0) + "%"],
  ["Footprint", (o) => metric(o, "footprint_area"), true, (v) => Math.round(v).toLocaleString() + " m²"],
  ["Setback (min)", (o) => metric(o, "min_boundary_distance"), true, (v) => v.toFixed(1) + " m"],
  ["Height", (o) => num(o.height), true, (v) => Math.round(v) + " m"],
  ["Floors", (o) => num(o.floors), true, (v) => String(Math.round(v))],
];

function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
function metric(o, key) { return num(o?.constraint_report?.metrics?.[key]); }

let pendingIds = null;

export function activate() {
  render(pendingIds);
}

export async function onAction(payload) {
  if (payload.action === "compare") {
    pendingIds = (payload.option_ids && payload.option_ids.length) ? payload.option_ids : null;
    render(pendingIds);
  }
}

function resolveOptions(ids) {
  const all = getState().options || [];
  if (!ids || !ids.length) return all;
  // ids like "option_1" map to positional index; also match real option_id
  const picked = [];
  ids.forEach((id) => {
    const m = /option[_ ]?(\d+)/i.exec(id);
    if (m) {
      const idx = Number(m[1]) - 1;
      if (all[idx]) { picked.push(all[idx]); return; }
    }
    const direct = all.find((o) => o.option_id === id);
    if (direct) picked.push(direct);
  });
  return picked.length ? picked : all;
}

function render(ids) {
  const root = document.getElementById("compare-scroll");
  if (!root) return;
  root.dataset.ready = "1";
  const opts = resolveOptions(ids);
  if (!opts.length) {
    root.innerHTML = `<div class="center-empty"><div class="big">📊</div><div>Generate or optimize options first, then compare.</div></div>`;
    return;
  }

  // compute best value per metric
  const best = METRICS.map(([, get, higher]) => {
    const vals = opts.map(get);
    return higher ? Math.max(...vals) : Math.min(...vals);
  });

  const head = `<tr><th>Metric</th>${opts.map((o, i) => `<th>Option ${i + 1}<br/><span style="font-weight:400;color:var(--text-dim);font-size:11px">${(o.shape_type || "").replace(/_/g, " ")}</span></th>`).join("")}</tr>`;
  const rows = METRICS.map(([label, get, , fmt], r) => {
    const cells = opts.map((o) => {
      const v = get(o);
      const isBest = Math.abs(v - best[r]) < 1e-9 && opts.length > 1;
      return `<td class="${isBest ? "best" : ""}">${fmt(v)}</td>`;
    }).join("");
    return `<tr><td>${label}</td>${cells}</tr>`;
  }).join("");

  root.innerHTML = `
    <h2 style="margin:0 0 14px;color:var(--text-bright);font-size:18px;">Option Comparison</h2>
    <p style="margin:0 0 16px;color:var(--text-dim);font-size:13px;">Best value in each row is highlighted.</p>
    <table class="compare-table"><thead>${head}</thead><tbody>${rows}</tbody></table>`;
}
