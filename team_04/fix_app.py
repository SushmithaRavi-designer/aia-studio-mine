#!/usr/bin/env python3

# Fix the app.js file by removing problematic functions and replacing render()

app_js_path = r"d:\3rd sem\STUDIO\AIA26_Studio - new version\team_04\PY\frontend\app.js"

with open(app_js_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Find the render() function and replace it
# Find the start of render function
render_start = content.find("function render() {")
if render_start == -1:
    print("Could not find render() function")
    exit(1)

# Find the end of render function (next "}" after the function body closes)
# We need to find the closing brace of the function
search_pos = render_start + len("function render() {")
brace_count = 1
pos = search_pos

while pos < len(content) and brace_count > 0:
    if content[pos] == '{':
        brace_count += 1
    elif content[pos] == '}':
        brace_count -= 1
    pos += 1

render_end = pos

print(f"Found render() from position {render_start} to {render_end}")
print(f"Length: {render_end - render_start}")

# Extract the render function
render_func = content[render_start:render_end]
print(f"Current render function length: {len(render_func)}")
print("First 200 chars:", render_func[:200])
print("Last 200 chars:", render_func[-200:])

# Replace with clean version
clean_render = '''function render() {
  // Render new 4-tab workflow layout
  root.innerHTML = `
    <div class="workflow-layout">
      <div class="left-sidebar">
        <div class="tab-navigation">
          <button class="tab-btn ${state.activeTab === 'site' ? 'active' : ''}" data-tab="site" title="Site Setup">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/></svg>
            <span>Site</span>
          </button>
          <button class="tab-btn ${state.activeTab === 'shapes' ? 'active' : ''}" data-tab="shapes" title="Shape Generation">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            <span>Shapes</span>
          </button>
          <button class="tab-btn ${state.activeTab === 'optimization' ? 'active' : ''}" data-tab="optimization" title="Optimization Library">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
            <span>Optimization</span>
          </button>
          <button class="tab-btn ${state.activeTab === 'compare' ? 'active' : ''}" data-tab="compare" title="Compare Options">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4m0-18h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-10"/></svg>
            <span>Compare</span>
          </button>
        </div>
      </div>
      <div class="center-workspace" id="workspace-content"></div>
      <div class="right-sidebar" id="prompt-panel"></div>
    </div>
  `;
  
  renderWorkspaceContent();
  renderAIPromptPanel();
  attachTabListeners();
}
'''

new_content = content[:render_start] + clean_render + content[render_end:]

# Write the fixed content
with open(app_js_path, 'w', encoding='utf-8') as f:
    f.write(new_content)

print("Fixed app.js!")
