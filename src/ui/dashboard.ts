export function getDashboardHtml(demoBaseUrl: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DriftGuard — API Contract Drift & Load-Testing Suite</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #090e1a;
      --surface: #111827;
      --surface-alt: #1e293b;
      --border: #273549;
      --text: #e2e8f0;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --accent-strong: #0284c7;
      --green: #34d399;
      --amber: #fbbf24;
      --red: #f87171;
      font-family: Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--text); }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    .muted { color: var(--muted); font-size: 0.85rem; margin: 0; }
    .shell { max-width: 1400px; margin: 0 auto; padding: 20px; }
    .topbar { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; justify-content: space-between; padding-bottom: 16px; border-bottom: 1px solid var(--border); margin-bottom: 18px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand h1 { margin: 0; font-size: 1.35rem; }
    .dot { width: 14px; height: 14px; border-radius: 50%; background: linear-gradient(135deg, #34d399, #38bdf8); box-shadow: 0 0 14px rgba(52,211,153,0.5); }
    .demo-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; background: var(--surface); border: 1px solid var(--border); padding: 8px 12px; border-radius: 10px; }
    .tabs { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
    .tab-btn { background: var(--surface); color: var(--muted); border: 1px solid var(--border); border-radius: 8px; padding: 9px 16px; font-weight: 600; cursor: pointer; }
    .tab-btn.active { background: var(--accent-strong); color: #fff; border-color: var(--accent-strong); }
    .panel { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px; margin-bottom: 16px; }
    .grid-two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    @media (max-width: 960px) { .grid-two { grid-template-columns: 1fr; } }
    .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .card { background: #0d1424; border: 1px solid var(--border); border-radius: 10px; padding: 14px; display: flex; flex-direction: column; gap: 4px; }
    .card .label { font-size: 0.74rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); }
    .card .val { font-size: 1.45rem; font-weight: 700; }
    label.field { display: block; font-size: 0.82rem; color: var(--muted); margin-bottom: 6px; font-weight: 600; }
    input, textarea, select { width: 100%; background: #090e1a; color: var(--text); border: 1px solid var(--border); border-radius: 8px; padding: 9px 12px; font-size: 0.88rem; }
    textarea { min-height: 220px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.8rem; }
    .row { display: flex; gap: 10px; align-items: end; flex-wrap: wrap; }
    .row > div { flex: 1; min-width: 150px; }
    button.primary { background: var(--accent-strong); color: #fff; border: none; border-radius: 8px; padding: 10px 16px; font-weight: 600; cursor: pointer; }
    button.primary:hover { background: var(--accent); color: #082f49; }
    button.sec { background: var(--surface-alt); color: var(--text); border: 1px solid var(--border); border-radius: 8px; padding: 8px 12px; font-weight: 600; cursor: pointer; }
    .badge { display: inline-block; border-radius: 999px; padding: 2px 9px; font-size: 0.74rem; font-weight: 700; text-transform: uppercase; }
    .badge.breaking, .badge.fail { background: rgba(248,113,113,0.16); color: var(--red); border: 1px solid rgba(248,113,113,0.4); }
    .badge.warning { background: rgba(251,191,36,0.16); color: var(--amber); border: 1px solid rgba(251,191,36,0.4); }
    .badge.pass, .badge.clean { background: rgba(52,211,153,0.16); color: var(--green); border: 1px solid rgba(52,211,153,0.4); }
    table { width: 100%; border-collapse: collapse; font-size: 0.84rem; margin-top: 10px; }
    th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
    th { color: var(--muted); font-size: 0.76rem; text-transform: uppercase; }
    .hidden { display: none; }
    .issue-box { background: #090e1a; border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; margin-top: 8px; }
    .err-banner { color: var(--red); margin-bottom: 12px; font-size: 0.9rem; }
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <span class="dot"></span>
        <div>
          <h1>DriftGuard</h1>
          <p class="muted">API Contract Drift Detector &amp; Load-Testing Suite</p>
        </div>
      </div>
      <div class="demo-bar">
        <span class="muted">Built-in Demo API: <strong class="mono">${demoBaseUrl}</strong></span>
        <span id="demo-badge" class="badge clean">CLEAN</span>
        <button class="sec" id="toggle-demo-btn" type="button">Switch to Drifted Mode</button>
      </div>
    </header>

    <div class="tabs">
      <button class="tab-btn active" data-tab="probe" type="button">1. Live Contract Drift Probe</button>
      <button class="tab-btn" data-tab="load" type="button">2. Load Test &amp; Latency</button>
      <button class="tab-btn" data-tab="diff" type="button">3. Spec-to-Spec Diff</button>
    </div>

    <div id="global-err" class="err-banner"></div>

    <!-- TAB 1: LIVE DRIFT PROBE -->
    <section id="tab-probe">
      <div class="panel">
        <div class="row">
          <div style="flex:2">
            <label class="field" for="probe-url">Target Base URL</label>
            <input id="probe-url" type="text" value="${demoBaseUrl}" />
          </div>
          <div style="flex:0">
            <button class="primary" id="run-probe-btn" type="button">Run Drift Probe</button>
          </div>
        </div>
        <div style="margin-top:12px">
          <label class="field" for="probe-spec">OpenAPI 3.x Spec (JSON or YAML)</label>
          <textarea id="probe-spec"></textarea>
        </div>
      </div>
      <div id="probe-results"></div>
    </section>

    <!-- TAB 2: LOAD TEST -->
    <section id="tab-load" class="hidden">
      <div class="panel">
        <div class="row">
          <div style="flex:2">
            <label class="field" for="load-url">Target Base URL</label>
            <input id="load-url" type="text" value="${demoBaseUrl}" />
          </div>
          <div>
            <label class="field" for="load-conc">Concurrency</label>
            <input id="load-conc" type="number" min="1" max="50" value="12" />
          </div>
          <div>
            <label class="field" for="load-reqs">Total Requests</label>
            <input id="load-reqs" type="number" min="10" max="2000" value="160" />
          </div>
          <div>
            <label class="field" for="load-validate">Contract Validation</label>
            <select id="load-validate">
              <option value="true" selected>Enabled (catch drift under load)</option>
              <option value="false">Disabled (raw throughput)</option>
            </select>
          </div>
          <div style="flex:0">
            <button class="primary" id="run-load-btn" type="button">Run Load Test</button>
          </div>
        </div>
      </div>
      <div id="load-results"></div>
    </section>

    <!-- TAB 3: SPEC DIFF -->
    <section id="tab-diff" class="hidden">
      <div class="panel">
        <div class="grid-two">
          <div>
            <label class="field" for="diff-base">Baseline Spec (v1)</label>
            <textarea id="diff-base"></textarea>
          </div>
          <div>
            <label class="field" for="diff-head">Candidate Spec (v2)</label>
            <textarea id="diff-head"></textarea>
          </div>
        </div>
        <div style="margin-top:12px">
          <button class="primary" id="run-diff-btn" type="button">Compare Specs for Breaking Changes</button>
        </div>
      </div>
      <div id="diff-results"></div>
    </section>
  </div>

  <script>
    let demoMode = "clean";

    function esc(s) {
      return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function setErr(msg) {
      document.getElementById("global-err").textContent = msg || "";
    }

    document.querySelectorAll(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const target = btn.getAttribute("data-tab");
        ["probe", "load", "diff"].forEach(name => {
          document.getElementById("tab-" + name).classList.toggle("hidden", name !== target);
        });
      });
    });

    async function initSpecs() {
      const res = await fetch("/api/spec/demo");
      const data = await res.json();
      document.getElementById("probe-spec").value = JSON.stringify(data.v1, null, 2);
      document.getElementById("diff-base").value = JSON.stringify(data.v1, null, 2);
      document.getElementById("diff-head").value = JSON.stringify(data.v2, null, 2);
      demoMode = data.demoMode || "clean";
      updateDemoBadge();
    }

    function updateDemoBadge() {
      const badge = document.getElementById("demo-badge");
      const btn = document.getElementById("toggle-demo-btn");
      if (demoMode === "drifted") {
        badge.className = "badge breaking";
        badge.textContent = "DRIFTED";
        btn.textContent = "Switch to Clean Mode";
      } else {
        badge.className = "badge clean";
        badge.textContent = "CLEAN";
        btn.textContent = "Switch to Drifted Mode";
      }
    }

    document.getElementById("toggle-demo-btn").addEventListener("click", async () => {
      const next = demoMode === "clean" ? "drifted" : "clean";
      const res = await fetch("/api/demo/mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: next })
      });
      const data = await res.json();
      demoMode = data.mode;
      updateDemoBadge();
    });

    document.getElementById("run-probe-btn").addEventListener("click", async () => {
      setErr("");
      const baseUrl = document.getElementById("probe-url").value.trim();
      const specText = document.getElementById("probe-spec").value;
      const res = await fetch("/api/drift/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseUrl, specText })
      });
      const data = await res.json();
      if (!res.ok) { setErr(data.error || "Probe failed"); return; }
      renderProbeReport(data);
    });

    function renderProbeReport(r) {
      const s = r.summary;
      const cards =
        '<div class="metrics">' +
        card("Endpoints Probed", s.totalEndpoints) +
        card("Passed", s.passedEndpoints) +
        card("Breaking Issues", s.breakingCount) +
        card("Warnings", s.warningCount) +
        '</div>';

      const rows = r.results.map(ep => {
        const badge = ep.passed ? '<span class="badge pass">PASS</span>' : '<span class="badge fail">DRIFT</span>';
        const issuesHtml = ep.issues.length === 0
          ? '<span class="muted">Matches OpenAPI contract</span>'
          : ep.issues.map(i => '<div class="issue-box"><span class="badge ' + esc(i.severity) + '">' + esc(i.severity) + '</span> <strong class="mono">' + esc(i.jsonPath) + '</strong> — ' + esc(i.message) + '<br><span class="muted">Expected: <code>' + esc(i.expected) + '</code> | Actual: <code>' + esc(i.actual) + '</code></span></div>').join("");
        return '<tr><td>' + badge + '</td><td class="mono">' + esc(ep.method + " " + ep.resolvedPath) + '</td><td class="mono">' + esc(ep.status ?? "ERR") + '</td><td class="mono">' + ep.latencyMs + ' ms</td><td>' + issuesHtml + '</td></tr>';
      }).join("");

      document.getElementById("probe-results").innerHTML =
        cards + '<div class="panel"><table><thead><tr><th>Status</th><th>Endpoint</th><th>HTTP</th><th>Latency</th><th>Contract Checks</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    }

    document.getElementById("run-load-btn").addEventListener("click", async () => {
      setErr("");
      const baseUrl = document.getElementById("load-url").value.trim();
      const concurrency = Number(document.getElementById("load-conc").value);
      const totalRequests = Number(document.getElementById("load-reqs").value);
      const validateContract = document.getElementById("load-validate").value === "true";
      const specText = document.getElementById("probe-spec").value;

      const res = await fetch("/api/load/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseUrl, concurrency, totalRequests, validateContract, specText })
      });
      const data = await res.json();
      if (!res.ok) { setErr(data.error || "Load test failed"); return; }
      renderLoadReport(data);
    });

    function renderLoadReport(r) {
      const cards =
        '<div class="metrics">' +
        card("Throughput (RPS)", r.rps) +
        card("p50 / p95 / p99 (ms)", r.p50Ms + " / " + r.p95Ms + " / " + r.p99Ms) +
        card("Error Rate", r.errorRatePercent + "%") +
        card("Contract Violations", r.driftViolations) +
        '</div>';

      const maxBucket = Math.max(1, ...r.histogram.map(b => b.count));
      const barW = 100, gap = 24;
      const bars = r.histogram.map((b, idx) => {
        const h = Math.round((b.count / maxBucket) * 120);
        const x = 30 + idx * (barW + gap);
        const y = 140 - h;
        return '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + h + '" rx="6" fill="#38bdf8"/><text x="' + (x + barW / 2) + '" y="160" text-anchor="middle" fill="#94a3b8" font-size="11">' + esc(b.label) + '</text><text x="' + (x + barW / 2) + '" y="' + (y - 6) + '" text-anchor="middle" fill="#e2e8f0" font-size="11">' + b.count + '</text>';
      }).join("");

      const epRows = r.endpoints.map(ep =>
        '<tr><td class="mono">' + esc(ep.endpoint) + '</td><td>' + ep.requests + '</td><td>' + ep.rps + '</td><td>' + ep.p50Ms + ' ms</td><td>' + ep.p95Ms + ' ms</td><td>' + ep.p99Ms + ' ms</td><td>' + ep.errorCount + '</td><td>' + ep.driftViolations + '</td></tr>'
      ).join("");

      document.getElementById("load-results").innerHTML =
        cards +
        '<div class="panel"><h3>Latency Distribution</h3><svg viewBox="0 0 780 180" style="width:100%;height:auto">' + bars + '</svg></div>' +
        '<div class="panel"><h3>Per-Endpoint Performance</h3><table><thead><tr><th>Endpoint</th><th>Reqs</th><th>RPS</th><th>p50</th><th>p95</th><th>p99</th><th>Errors</th><th>Drift</th></tr></thead><tbody>' + epRows + '</tbody></table></div>';
    }

    document.getElementById("run-diff-btn").addEventListener("click", async () => {
      setErr("");
      const baseText = document.getElementById("diff-base").value;
      const headText = document.getElementById("diff-head").value;
      const res = await fetch("/api/drift/diff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseText, headText })
      });
      const data = await res.json();
      if (!res.ok) { setErr(data.error || "Diff failed"); return; }
      const cards =
        '<div class="metrics">' +
        card("Breaking Changes", data.breakingCount) +
        card("Warnings", data.warningCount) +
        card("Baseline", data.baseTitle + " " + data.baseVersion) +
        card("Candidate", data.headTitle + " " + data.headVersion) +
        '</div>';
      const rows = data.issues.map(i =>
        '<tr><td><span class="badge ' + esc(i.severity) + '">' + esc(i.severity) + '</span></td><td class="mono">' + esc(i.method + " " + i.endpoint) + '</td><td class="mono">' + esc(i.jsonPath) + '</td><td>' + esc(i.message) + '</td></tr>'
      ).join("");
      document.getElementById("diff-results").innerHTML =
        cards + '<div class="panel"><table><thead><tr><th>Severity</th><th>Endpoint</th><th>Path</th><th>Change</th></tr></thead><tbody>' + (rows || '<tr><td colspan="4" class="muted">No breaking changes detected.</td></tr>') + '</tbody></table></div>';
    });

    function card(label, val) {
      return '<div class="card"><span class="label">' + esc(label) + '</span><span class="val">' + esc(val) + '</span></div>';
    }

    initSpecs();
  </script>
</body>
</html>`;
}
