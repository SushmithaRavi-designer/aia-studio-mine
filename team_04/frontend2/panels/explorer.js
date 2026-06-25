// Left panel: VS Code-style project explorer. Top-level folders Site / Shapes /
// Optimization / Comparison, each filled from the store as the workflow advances.

import { getState, setState, subscribe } from "../core/store.js";

const collapsed = new Set(); // folder ids the user has collapsed

async function toggleOptionVisibility(optionId) {
  const s = getState();
  const visible = new Set(s.visibleOptionIds || []);
  if (visible.has(optionId)) visible.delete(optionId);
  else visible.add(optionId);
  setState({ centerView: "viewer" });
  try {
    const viewer = await import("../views/viewerView.js");
    viewer.activate();
    // setVisibleOptions writes visibleOptionIds into the store (single source of
    // truth) and re-renders. Always pass an array — empty means "hide all",
    // which is distinct from null (no filter / show all).
    viewer.setVisibleOptions([...visible]);
  } catch (e) {
    console.error("[explorer] toggle visibility failed", e);
  }
}

function row({ id, label, icon, twisty = "", badge = "", active = false, depth = 0, onClick }) {
  const el = document.createElement("div");
  el.className = "tree-row" + (active ? " active" : "");
  el.style.paddingLeft = `${8 + depth * 14}px`;
  el.innerHTML = `
    <span class="twisty">${twisty}</span>
    <span class="ico">${icon}</span>
    <span class="label">${label}</span>
    ${badge ? `<span class="badge">${badge}</span>` : ""}`;
  if (onClick) el.addEventListener("click", onClick);
  return el;
}

function folder(container, id, label, icon, childCount, renderChildren) {
  const isCollapsed = collapsed.has(id);
  const head = row({
    id,
    label,
    icon,
    twisty: isCollapsed ? "▶" : "▼",
    badge: childCount ? String(childCount) : "",
    onClick: () => {
      if (collapsed.has(id)) collapsed.delete(id);
      else collapsed.add(id);
      render();
    },
  });
  head.classList.add("tree-folder");
  container.appendChild(head);
  const kids = document.createElement("div");
  kids.className = "tree-children" + (isCollapsed ? " collapsed" : "");
  renderChildren(kids);
  container.appendChild(kids);
}

function leaf(kids, label, icon, extra = "") {
  kids.appendChild(row({ label, icon, depth: 1, badge: extra }));
}

function emptyHint(kids, text) {
  const e = document.createElement("div");
  e.className = "tree-empty";
  e.textContent = text;
  kids.appendChild(e);
}

function render() {
  const root = document.getElementById("explorer-tree");
  if (!root) return;
  const s = getState();
  root.innerHTML = `<div class="explorer-header">Project Explorer</div>`;
  const tree = document.createElement("div");
  tree.className = "tree";

  // --- Site ---
  folder(tree, "site", "Site", "📍", 0, (kids) => {
    if (s.locationSaved && s.location) {
      leaf(kids, s.location.name || "Location", "📌");
      leaf(kids, `${s.location.lat.toFixed(5)}, ${s.location.lng.toFixed(5)}`, "🌐");
    }
    if (s.boundarySaved && s.boundary.length) {
      const area = s.site?.site_area ? `${Math.round(s.site.site_area)} m²` : "";
      leaf(kids, "Site Boundary", "⬡", area);
    }
    if (!s.locationSaved && !s.boundarySaved) emptyHint(kids, "no location saved yet");
  });

  // --- Shapes ---
  const shapeTypes = Object.keys(s.shapesByType || {});
  folder(tree, "shapes", "Shapes", "🏗️", shapeTypes.length, (kids) => {
    if (!shapeTypes.length) {
      emptyHint(kids, "no shapes generated yet");
      return;
    }
    for (const t of shapeTypes) {
      const arr = s.shapesByType[t] || [];
      leaf(kids, t, "📐", String(arr.length));
    }
  });

  // --- Optimization ---
  folder(tree, "optimization", "Optimization", "⚙️", s.options.length, (kids) => {
    if (!s.options.length) {
      emptyHint(kids, "run optimization to populate");
      return;
    }
    s.options.forEach((opt, i) => {
      const score = Number.isFinite(Number(opt.score)) ? Number(opt.score).toFixed(2) : "-";
      const visible = s.visibleOptionIds?.has(opt.option_id);
      const r = row({
        label: `Option ${i + 1}`,
        icon: visible ? "👁️" : "🚫",
        depth: 1,
        badge: score,
        active: s.selectedOptionId === opt.option_id,
        onClick: () => toggleOptionVisibility(opt.option_id),
      });
      r.title = visible ? "Visible — click to hide" : "Hidden — click to show";
      kids.appendChild(r);
    });
  });

  // --- Comparison ---
  folder(tree, "comparison", "Comparison", "📊", s.compareRows.length ? 1 : 0, (kids) => {
    if (!s.compareRows.length) emptyHint(kids, "no comparison yet");
    else leaf(kids, "Comparison Table", "📋", `${s.compareIds.length} options`);
  });

  root.appendChild(tree);
}

export function initExplorer() {
  // Left panel hosts only the project/site/KPI explorer. The workflow dock is a
  // global, full-width bar in the app grid (see index.html #bottom-dock).
  const panel = document.getElementById("explorer");
  if (panel && !document.getElementById("explorer-tree")) {
    panel.innerHTML = `<div id="explorer-tree"></div>`;
  }
  render();
  subscribe(render);
}
