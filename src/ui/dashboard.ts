export function getDashboardHtml(demoBaseUrl: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DriftGuard — API Contract Drift &amp; Load-Testing Suite</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #070b14;
      --bg-glow: radial-gradient(1100px 480px at 15% -10%, rgba(56, 189, 248, 0.14), transparent 60%),
                 radial-gradient(900px 420px at 90% -15%, rgba(52, 211, 153, 0.10), transparent 60%);
      --surface: #0f172a;
      --surface-elevated: #162033;
      --surface-alt: #1e293b;
      --border: #26354d;
      --border-strong: #334155;
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --accent-strong: #0284c7;
      --green: #34d399;
      --amber: #fbbf24;
      --red: #f87171;
      --radius: 12px;
      --shadow: 0 10px 30px rgba(2, 6, 23, 0.45);
      font-family: Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      background-image: var(--bg-glow);
      color: var(--text);
      min-height: 100vh;
      -webkit-font-smoothing: antialiased;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    .muted { color: var(--muted); font-size: 0.85rem; margin: 0; }
    .small { font-size: 0.78rem; }
    .shell { max-width: 1420px; margin: 0 auto; padding: 20px 24px 48px; }

    /* Top Navigation Bar */
    .topbar {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      align-items: center;
      justify-content: space-between;
      padding: 14px 18px;
      background: rgba(15, 23, 42, 0.85);
      backdrop-filter: blur(10px);
      border: 1px solid var(--border);
      border-radius: 16px;
      box-shadow: var(--shadow);
      margin-bottom: 20px;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: grid;
      place-items: center;
      background: linear-gradient(135deg, rgba(52, 211, 153, 0.2), rgba(56, 189, 248, 0.22));
      border: 1px solid rgba(56, 189, 248, 0.4);
      font-weight: 800;
      color: var(--accent);
      letter-spacing: -0.04em;
    }
    .brand h1 { margin: 0; font-size: 1.25rem; letter-spacing: -0.02em; }
    .demo-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
    }
    .status-chip {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      background: #090e1a;
      border: 1px solid var(--border);
      padding: 6px 11px;
      border-radius: 999px;
      font-size: 0.8rem;
    }
    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--green);
      box-shadow: 0 0 8px var(--green);
    }
    .pulse-dot.drifted {
      background: var(--red);
      box-shadow: 0 0 8px var(--red);
    }

    /* Segmented Tabs */
    .tabs {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 6px;
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 5px;
      border-radius: 12px;
      margin-bottom: 18px;
    }
    .tab-btn {
      background: transparent;
      color: var(--muted);
      border: none;
      border-radius: 8px;
      padding: 9px 16px;
      font-weight: 600;
      font-size: 0.86rem;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .tab-btn:hover { color: var(--text); background: rgba(255,255,255,0.04); }
    .tab-btn.active {
      background: linear-gradient(135deg, #0284c7, #0ea5e9);
      color: #fff;
      box-shadow: 0 4px 14px rgba(14, 165, 233, 0.35);
    }

    /* Panels & Cards */
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 18px;
      margin-bottom: 18px;
      box-shadow: var(--shadow);
    }
    .panel-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 12px;
    }
    .panel-head h2, .panel-head h3 { margin: 0; font-size: 1.02rem; }
    .grid-two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    @media (max-width: 960px) { .grid-two { grid-template-columns: 1fr; } }

    .metrics {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }
    .card {
      background: linear-gradient(180deg, var(--surface-elevated), var(--surface));
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .card .label { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); font-weight: 600; }
    .card .val { font-size: 1.55rem; font-weight: 700; letter-spacing: -0.02em; }
    .card .sub { font-size: 0.78rem; color: var(--muted); }

    /* Form Controls & Buttons */
    label.field { display: block; font-size: 0.8rem; color: var(--muted); margin-bottom: 6px; font-weight: 600; }
    input, textarea, select {
      width: 100%;
      background: #080d18;
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 9px 12px;
      font-size: 0.88rem;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    input:focus, textarea:focus, select:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.15);
    }
    textarea {
      min-height: 230px;
      resize: vertical;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.8rem;
      line-height: 1.45;
    }
    .row { display: flex; gap: 10px; align-items: end; flex-wrap: wrap; }
    .row > div { flex: 1; min-width: 150px; }

    button.primary, button.sec, label.file-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      border-radius: 9px;
      font-weight: 600;
      font-size: 0.85rem;
      cursor: pointer;
      transition: all 0.15s ease;
      white-space: nowrap;
    }
    button.primary {
      background: linear-gradient(135deg, #0284c7, #0ea5e9);
      color: #fff;
      border: none;
      padding: 10px 16px;
    }
    button.primary:hover:not(:disabled) { filter: brightness(1.1); transform: translateY(-1px); }
    button.primary:disabled { opacity: 0.6; cursor: wait; }
    button.sec, label.file-btn {
      background: var(--surface-alt);
      color: var(--text);
      border: 1px solid var(--border);
      padding: 8px 12px;
    }
    button.sec:hover, label.file-btn:hover { border-color: var(--accent); color: #fff; }
    button.sec.active-chip { border-color: var(--accent); background: rgba(56, 189, 248, 0.14); color: var(--accent); }

    /* Badges & Tables */
    .badge {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      padding: 3px 10px;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .badge.breaking, .badge.fail { background: rgba(248,113,113,0.16); color: var(--red); border: 1px solid rgba(248,113,113,0.4); }
    .badge.warning { background: rgba(251,191,36,0.16); color: var(--amber); border: 1px solid rgba(251,191,36,0.4); }
    .badge.pass, .badge.clean { background: rgba(52,211,153,0.16); color: var(--green); border: 1px solid rgba(52,211,153,0.4); }
    .badge.info { background: rgba(56,189,248,0.16); color: var(--accent); border: 1px solid rgba(56,189,248,0.35); }

    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 0.84rem; margin-top: 8px; }
    th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--border); vertical-align: top; }
    th { color: var(--muted); font-size: 0.74rem; text-transform: uppercase; letter-spacing: 0.05em; }
    tr:hover td { background: rgba(255, 255, 255, 0.02); }
    .hidden { display: none !important; }

    .issue-box {
      background: #080d18;
      border: 1px solid var(--border);
      border-left: 3px solid var(--amber);
      border-radius: 8px;
      padding: 10px 12px;
      margin-top: 8px;
    }
    .issue-box.is-breaking { border-left-color: var(--red); }
    details.payload-preview { margin-top: 8px; }
    details.payload-preview summary { cursor: pointer; color: var(--accent); font-size: 0.78rem; }
    details.payload-preview pre {
      background: #070b14;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px;
      font-size: 0.76rem;
      overflow-x: auto;
      margin: 6px 0 0;
    }

    .toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .btn-group { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }

    /* Modal & Toast */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(2, 6, 23, 0.78);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 60;
    }
    .modal-card {
      width: 100%;
      max-width: 450px;
      background: var(--surface);
      border: 1px solid var(--border-strong);
      border-radius: 16px;
      padding: 22px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
    }
    .modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
    .stack { display: flex; flex-direction: column; gap: 12px; }
    .input-wrap { position: relative; }
    .pw-toggle {
      position: absolute;
      right: 8px;
      top: 50%;
      transform: translateY(-50%);
      background: transparent;
      border: none;
      color: var(--muted);
      font-size: 0.75rem;
      cursor: pointer;
      padding: 4px 6px;
    }
    .hint-box {
      background: #080d18;
      border: 1px dashed var(--border-strong);
      border-radius: 9px;
      padding: 10px 12px;
      font-size: 0.8rem;
      color: var(--muted);
    }
    .err-banner { color: var(--red); margin-bottom: 12px; font-size: 0.9rem; }
    .toast {
      position: fixed;
      right: 20px;
      bottom: 20px;
      background: var(--surface-elevated);
      color: var(--text);
      border: 1px solid var(--border-strong);
      border-left: 4px solid var(--accent);
      border-radius: 10px;
      padding: 12px 16px;
      font-size: 0.86rem;
      box-shadow: var(--shadow);
      z-index: 80;
      max-width: 360px;
    }
    .toast.error { border-left-color: var(--red); }
    .toast.success { border-left-color: var(--green); }
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <div class="brand-icon" aria-hidden="true">DG</div>
        <div>
          <h1>DriftGuard</h1>
          <p class="muted">API Contract Drift Detector &amp; Load-Testing Suite</p>
        </div>
      </div>

      <div class="demo-bar">
        <div class="status-chip" title="Built-in Sandbox Target">
          <span id="demo-dot" class="pulse-dot"></span>
          <span class="muted">Demo API:</span>
          <strong class="mono small">${demoBaseUrl}</strong>
          <span id="demo-badge" class="badge clean">CLEAN</span>
        </div>
        <button class="sec" id="toggle-demo-btn" type="button">Switch to Drifted Mode</button>
        <span id="auth-user-pill" class="badge info hidden"></span>
        <button class="primary" id="open-auth-btn" type="button">Sign In / Register</button>
        <button class="sec hidden" id="logout-btn" type="button">Sign Out</button>
      </div>
    </header>

    <nav class="tabs" aria-label="DriftGuard workspaces">
      <button class="tab-btn active" data-tab="probe" type="button">1. Live Contract Drift Probe</button>
      <button class="tab-btn" data-tab="load" type="button">2. Load Test &amp; Latency</button>
      <button class="tab-btn" data-tab="diff" type="button">3. Spec-to-Spec Diff</button>
    </nav>

    <div id="global-err" class="err-banner" role="alert"></div>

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
        <div style="margin-top:14px">
          <div class="toolbar">
            <label class="field" for="probe-spec" style="margin:0">OpenAPI 3.x Spec (JSON or YAML)</label>
            <div class="btn-group">
              <button class="sec" id="preset-orders-btn" type="button">Orders Spec</button>
              <button class="sec" id="preset-auth-btn" type="button">Auth (Login &amp; Register) Spec</button>
              <label class="file-btn">
                Upload Spec File
                <input id="spec-file-input" type="file" accept=".json,.yaml,.yml" class="hidden" />
              </label>
            </div>
          </div>
          <textarea id="probe-spec" spellcheck="false"></textarea>
        </div>
      </div>
      <div id="probe-results"></div>
    </section>

    <!-- TAB 2: LOAD TEST -->
    <section id="tab-load" class="hidden">
      <div class="panel">
        <div class="toolbar">
          <span class="muted">Workload Presets:</span>
          <div class="btn-group">
            <button class="sec load-preset" data-c="4" data-r="40" type="button">Smoke (40 / c=4)</button>
            <button class="sec load-preset" data-c="12" data-r="160" type="button">Standard (160 / c=12)</button>
            <button class="sec load-preset" data-c="24" data-r="400" type="button">Stress (400 / c=24)</button>
          </div>
        </div>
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
            <textarea id="diff-base" spellcheck="false"></textarea>
          </div>
          <div>
            <label class="field" for="diff-head">Candidate Spec (v2)</label>
            <textarea id="diff-head" spellcheck="false"></textarea>
          </div>
        </div>
        <div style="margin-top:12px">
          <button class="primary" id="run-diff-btn" type="button">Compare Specs for Breaking Changes</button>
        </div>
      </div>
      <div id="diff-results"></div>
    </section>
  </div>

  <!-- AUTH MODAL -->
  <div id="auth-modal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-label="Sign in or register">
    <div class="modal-card">
      <div class="modal-head">
        <h2 style="margin:0;font-size:1.12rem">DriftGuard Account</h2>
        <button class="sec" id="close-auth-btn" type="button">Close</button>
      </div>
      <div class="tabs" style="display:flex;margin-bottom:14px">
        <button class="tab-btn active" style="flex:1" id="auth-tab-login" type="button">Login</button>
        <button class="tab-btn" style="flex:1" id="auth-tab-register" type="button">Register</button>
      </div>
      <div id="auth-msg" class="err-banner" style="margin-bottom:10px"></div>

      <form id="login-form" class="stack">
        <div>
          <label class="field" for="login-email">Email</label>
          <input id="login-email" type="email" placeholder="demo@driftguard.dev" required />
        </div>
        <div>
          <label class="field" for="login-password">Password</label>
          <div class="input-wrap">
            <input id="login-password" type="password" placeholder="Enter your password" required />
            <button class="pw-toggle" type="button" data-target="login-password">Show</button>
          </div>
        </div>
        <button class="primary" type="submit">Sign In</button>
        <button class="sec" id="fill-demo-login" type="button">Fill &amp; Sign In with Example Account</button>
        <div class="hint-box">
          Example credentials: <span class="mono">demo@driftguard.dev</span> / <span class="mono">DriftGuard#2026</span>
        </div>
      </form>

      <form id="register-form" class="stack hidden">
        <div>
          <label class="field" for="reg-name">Full Name</label>
          <input id="reg-name" type="text" placeholder="Alex Rivera" required />
        </div>
        <div>
          <label class="field" for="reg-email">Email</label>
          <input id="reg-email" type="email" placeholder="alex@example.com" required />
        </div>
        <div>
          <label class="field" for="reg-password">Password (min 8 characters)</label>
          <div class="input-wrap">
            <input id="reg-password" type="password" placeholder="StrongPass#2026" required />
            <button class="pw-toggle" type="button" data-target="reg-password">Show</button>
          </div>
        </div>
        <button class="primary" type="submit">Create Account</button>
        <button class="sec" id="fill-example-reg" type="button">Fill Example Registration</button>
      </form>
    </div>
  </div>

  <div id="toast" class="toast hidden" role="status" aria-live="polite"></div>

  <script>
    let demoMode = "clean";
    let demoSpecs = { v1: null, v2: null, authExample: null, exampleAccount: null };
    let currentUser = null;
    let lastProbeReport = null;
    let probeFilter = "all";
    let probeSearch = "";
    let toastTimer = null;

    function esc(s) {
      return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function showToast(msg, kind = "info") {
      const el = document.getElementById("toast");
      el.className = "toast " + kind;
      el.textContent = msg;
      el.classList.remove("hidden");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.add("hidden"), 2800);
    }

    function setErr(msg) {
      document.getElementById("global-err").textContent = msg || "";
    }

    function renderAuthState() {
      const pill = document.getElementById("auth-user-pill");
      const openBtn = document.getElementById("open-auth-btn");
      const logoutBtn = document.getElementById("logout-btn");
      if (currentUser) {
        pill.textContent = currentUser.name + " · " + currentUser.role;
        pill.classList.remove("hidden");
        openBtn.classList.add("hidden");
        logoutBtn.classList.remove("hidden");
      } else {
        pill.classList.add("hidden");
        openBtn.classList.remove("hidden");
        logoutBtn.classList.add("hidden");
      }
    }

    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me");
        currentUser = res.ok ? (await res.json()).user : null;
      } catch {
        currentUser = null;
      }
      renderAuthState();
    }

    function closeAuthModal() {
      document.getElementById("auth-modal").classList.add("hidden");
    }

    document.getElementById("open-auth-btn").addEventListener("click", () => {
      document.getElementById("auth-msg").textContent = "";
      document.getElementById("auth-modal").classList.remove("hidden");
    });
    document.getElementById("close-auth-btn").addEventListener("click", closeAuthModal);
    document.getElementById("auth-modal").addEventListener("click", (e) => {
      if (e.target.id === "auth-modal") closeAuthModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAuthModal();
    });

    document.querySelectorAll(".pw-toggle").forEach(btn => {
      btn.addEventListener("click", () => {
        const input = document.getElementById(btn.getAttribute("data-target"));
        const isPw = input.type === "password";
        input.type = isPw ? "text" : "password";
        btn.textContent = isPw ? "Hide" : "Show";
      });
    });

    document.getElementById("auth-tab-login").addEventListener("click", () => {
      document.getElementById("auth-tab-login").classList.add("active");
      document.getElementById("auth-tab-register").classList.remove("active");
      document.getElementById("login-form").classList.remove("hidden");
      document.getElementById("register-form").classList.add("hidden");
      document.getElementById("auth-msg").textContent = "";
    });
    document.getElementById("auth-tab-register").addEventListener("click", () => {
      document.getElementById("auth-tab-register").classList.add("active");
      document.getElementById("auth-tab-login").classList.remove("active");
      document.getElementById("register-form").classList.remove("hidden");
      document.getElementById("login-form").classList.add("hidden");
      document.getElementById("auth-msg").textContent = "";
    });

    async function submitLogin(email, password) {
      const msg = document.getElementById("auth-msg");
      msg.textContent = "";
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) { msg.textContent = data.error || "Login failed"; return; }
      currentUser = data.user;
      renderAuthState();
      closeAuthModal();
      showToast("Signed in as " + currentUser.name, "success");
    }

    document.getElementById("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      await submitLogin(
        document.getElementById("login-email").value.trim(),
        document.getElementById("login-password").value
      );
    });

    document.getElementById("fill-demo-login").addEventListener("click", async () => {
      const ex = demoSpecs.exampleAccount || { email: "demo@driftguard.dev", password: "DriftGuard#2026" };
      document.getElementById("login-email").value = ex.email;
      document.getElementById("login-password").value = ex.password;
      await submitLogin(ex.email, ex.password);
    });

    document.getElementById("fill-example-reg").addEventListener("click", () => {
      const suffix = Math.floor(100 + Math.random() * 900);
      document.getElementById("reg-name").value = "Alex Rivera";
      document.getElementById("reg-email").value = "alex." + suffix + "@driftguard.dev";
      document.getElementById("reg-password").value = "StrongPass#2026";
    });

    document.getElementById("register-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = document.getElementById("auth-msg");
      msg.textContent = "";
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: document.getElementById("reg-name").value.trim(),
          email: document.getElementById("reg-email").value.trim(),
          password: document.getElementById("reg-password").value
        })
      });
      const data = await res.json();
      if (!res.ok) { msg.textContent = data.error || "Registration failed"; return; }
      currentUser = data.user;
      renderAuthState();
      closeAuthModal();
      showToast("Account created for " + currentUser.name, "success");
    });

    document.getElementById("logout-btn").addEventListener("click", async () => {
      await fetch("/api/auth/logout", { method: "POST" });
      currentUser = null;
      renderAuthState();
      showToast("Signed out");
    });

    document.querySelectorAll(".tab-btn[data-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn[data-tab]").forEach(b => b.classList.remove("active"));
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
      demoSpecs = data;
      document.getElementById("probe-spec").value = JSON.stringify(data.v1, null, 2);
      document.getElementById("diff-base").value = JSON.stringify(data.v1, null, 2);
      document.getElementById("diff-head").value = JSON.stringify(data.v2, null, 2);
      demoMode = data.demoMode || "clean";
      updateDemoBadge();
    }

    document.getElementById("preset-orders-btn").addEventListener("click", () => {
      if (demoSpecs.v1) {
        document.getElementById("probe-spec").value = JSON.stringify(demoSpecs.v1, null, 2);
        showToast("Loaded Orders OpenAPI spec");
      }
    });
    document.getElementById("preset-auth-btn").addEventListener("click", () => {
      if (demoSpecs.authExample) {
        document.getElementById("probe-spec").value = JSON.stringify(demoSpecs.authExample, null, 2);
        showToast("Loaded Auth (Login & Register) OpenAPI spec");
      }
    });
    document.getElementById("spec-file-input").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      document.getElementById("probe-spec").value = await file.text();
      showToast("Loaded spec from " + file.name, "success");
    });

    document.querySelectorAll(".load-preset").forEach(btn => {
      btn.addEventListener("click", () => {
        document.getElementById("load-conc").value = btn.getAttribute("data-c");
        document.getElementById("load-reqs").value = btn.getAttribute("data-r");
      });
    });

    function updateDemoBadge() {
      const badge = document.getElementById("demo-badge");
      const dot = document.getElementById("demo-dot");
      const btn = document.getElementById("toggle-demo-btn");
      if (demoMode === "drifted") {
        badge.className = "badge breaking";
        badge.textContent = "DRIFTED";
        dot.className = "pulse-dot drifted";
        btn.textContent = "Switch to Clean Mode";
      } else {
        badge.className = "badge clean";
        badge.textContent = "CLEAN";
        dot.className = "pulse-dot";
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
      showToast("Demo API switched to " + demoMode.toUpperCase() + " mode");
    });

    document.getElementById("run-probe-btn").addEventListener("click", async () => {
      setErr("");
      const btn = document.getElementById("run-probe-btn");
      btn.disabled = true;
      btn.textContent = "Probing...";
      try {
        const baseUrl = document.getElementById("probe-url").value.trim();
        const specText = document.getElementById("probe-spec").value;
        const res = await fetch("/api/drift/probe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ baseUrl, specText })
        });
        const data = await res.json();
        if (!res.ok) { setErr(data.error || "Probe failed"); return; }
        lastProbeReport = data;
        probeFilter = "all";
        probeSearch = "";
        renderProbeReport();
        showToast(
          data.summary.breakingCount === 0
            ? "All " + data.summary.totalEndpoints + " endpoints match contract"
            : "Detected " + data.summary.breakingCount + " breaking drift issue(s)",
          data.summary.breakingCount === 0 ? "success" : "error"
        );
      } finally {
        btn.disabled = false;
        btn.textContent = "Run Drift Probe";
      }
    });

    function buildMarkdownReport(r) {
      const lines = [
        "## DriftGuard Probe Report — " + r.specTitle + " v" + r.specVersion,
        "- **Target**: " + r.targetBaseUrl,
        "- **Endpoints**: " + r.summary.passedEndpoints + "/" + r.summary.totalEndpoints + " passed | Breaking: " + r.summary.breakingCount + " | Warnings: " + r.summary.warningCount,
        ""
      ];
      for (const ep of r.results) {
        lines.push("### [" + (ep.passed ? "PASS" : "DRIFT") + "] " + ep.method + " " + ep.resolvedPath + " (HTTP " + (ep.status ?? "ERR") + ", " + ep.latencyMs + "ms)");
        if (ep.issues.length === 0) lines.push("- Matches OpenAPI schema");
        const bt = String.fromCharCode(96);
        for (const i of ep.issues) {
          lines.push("- **" + i.severity.toUpperCase() + "** " + bt + i.jsonPath + bt + ": " + i.message);
        }
      }
      return lines.join("\\n");
    }

    function renderProbeReport() {
      const r = lastProbeReport;
      if (!r) return;
      const s = r.summary;
      const cards =
        '<div class="metrics">' +
        card("Endpoints Probed", s.totalEndpoints, r.specTitle + " v" + r.specVersion) +
        card("Passed", s.passedEndpoints, "Contract compliant") +
        card("Breaking Issues", s.breakingCount, s.breakingCount === 0 ? "CI ready" : "Action required") +
        card("Warnings", s.warningCount, "Extra fields / format drift") +
        '</div>';

      const filtered = r.results.filter(ep => {
        if (probeSearch && !(ep.method + " " + ep.resolvedPath).toLowerCase().includes(probeSearch.toLowerCase())) return false;
        if (probeFilter === "breaking") return ep.issues.some(i => i.severity === "breaking");
        if (probeFilter === "warning") return ep.issues.some(i => i.severity === "warning");
        if (probeFilter === "passed") return ep.passed;
        return true;
      });

      const rows = filtered.map(ep => {
        const badge = ep.passed ? '<span class="badge pass">PASS</span>' : '<span class="badge fail">DRIFT</span>';
        const issuesHtml = ep.issues.length === 0
          ? '<span class="muted">Matches OpenAPI contract</span>'
          : ep.issues.map(i => '<div class="issue-box ' + (i.severity === "breaking" ? "is-breaking" : "") + '"><span class="badge ' + esc(i.severity) + '">' + esc(i.severity) + '</span> <strong class="mono">' + esc(i.jsonPath) + '</strong> — ' + esc(i.message) + '<br><span class="muted">Expected: <code>' + esc(i.expected) + '</code> | Actual: <code>' + esc(i.actual) + '</code></span></div>').join("");
        const preview = ep.sampleBody !== undefined
          ? '<details class="payload-preview"><summary>Inspect sample response</summary><pre class="mono">' + esc(JSON.stringify(ep.sampleBody, null, 2)) + '</pre></details>'
          : "";
        return '<tr><td>' + badge + '</td><td class="mono">' + esc(ep.method + " " + ep.resolvedPath) + '</td><td class="mono">' + esc(ep.status ?? "ERR") + '</td><td class="mono">' + ep.latencyMs + ' ms</td><td>' + issuesHtml + preview + '</td></tr>';
      }).join("");

      document.getElementById("probe-results").innerHTML =
        cards +
        '<div class="panel"><div class="toolbar">' +
        '<div class="btn-group">' +
        filterBtn("all", "All (" + r.results.length + ")") +
        filterBtn("breaking", "Breaking") +
        filterBtn("warning", "Warnings") +
        filterBtn("passed", "Passed") +
        '</div>' +
        '<div class="btn-group">' +
        '<input id="probe-search-input" type="text" placeholder="Filter endpoint..." value="' + esc(probeSearch) + '" style="width:190px;padding:7px 10px" />' +
        '<button class="sec" id="copy-md-btn" type="button">Copy Markdown</button>' +
        '<button class="sec" id="dl-json-btn" type="button">Download JSON</button>' +
        '</div></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Status</th><th>Endpoint</th><th>HTTP</th><th>Latency</th><th>Contract Checks</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="5" class="muted">No endpoints match current filter.</td></tr>') +
        '</tbody></table></div></div>';

      document.querySelectorAll(".probe-filter-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          probeFilter = btn.getAttribute("data-filter");
          renderProbeReport();
        });
      });
      const searchEl = document.getElementById("probe-search-input");
      searchEl.addEventListener("input", (e) => {
        probeSearch = e.target.value;
        renderProbeReport();
      });
      document.getElementById("copy-md-btn").addEventListener("click", async () => {
        await navigator.clipboard.writeText(buildMarkdownReport(r));
        showToast("Copied Markdown report to clipboard", "success");
      });
      document.getElementById("dl-json-btn").addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(r, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "driftguard-probe-report.json";
        a.click();
        URL.revokeObjectURL(url);
      });
    }

    function filterBtn(key, label) {
      return '<button type="button" class="sec probe-filter-btn ' + (probeFilter === key ? "active-chip" : "") + '" data-filter="' + key + '">' + esc(label) + '</button>';
    }

    document.getElementById("run-load-btn").addEventListener("click", async () => {
      setErr("");
      const btn = document.getElementById("run-load-btn");
      btn.disabled = true;
      btn.textContent = "Running...";
      try {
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
        showToast("Load test complete: " + data.rps + " req/s", "success");
      } finally {
        btn.disabled = false;
        btn.textContent = "Run Load Test";
      }
    });

    function renderLoadReport(r) {
      const cards =
        '<div class="metrics">' +
        card("Throughput (RPS)", r.rps, r.totalRequests + " reqs in " + r.durationMs + "ms") +
        card("p50 / p95 / p99 (ms)", r.p50Ms + " / " + r.p95Ms + " / " + r.p99Ms, "min " + r.minMs + "ms · max " + r.maxMs + "ms") +
        card("Error Rate", r.errorRatePercent + "%", r.errorCount + " failed requests") +
        card("Contract Violations", r.driftViolations, r.config.validateContract ? "Checked per response" : "Validation disabled") +
        '</div>';

      const statusPills = Object.entries(r.statusCounts || {})
        .map(([code, count]) => '<span class="badge ' + (code.startsWith("2") ? "pass" : "breaking") + '">HTTP ' + esc(code) + ': ' + count + '</span>')
        .join(" ");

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
        '<div class="panel"><div class="panel-head"><h3>Latency Distribution</h3><div class="btn-group">' + statusPills + '</div></div><svg viewBox="0 0 780 180" style="width:100%;height:auto">' + bars + '</svg></div>' +
        '<div class="panel"><h3>Per-Endpoint Performance</h3><div class="table-wrap"><table><thead><tr><th>Endpoint</th><th>Reqs</th><th>RPS</th><th>p50</th><th>p95</th><th>p99</th><th>Errors</th><th>Drift</th></tr></thead><tbody>' + epRows + '</tbody></table></div></div>';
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
        card("Breaking Changes", data.breakingCount, "Requires version bump") +
        card("Warnings", data.warningCount, "Non-fatal schema diffs") +
        card("Baseline", data.baseVersion, data.baseTitle) +
        card("Candidate", data.headVersion, data.headTitle) +
        '</div>';
      const rows = data.issues.map(i =>
        '<tr><td><span class="badge ' + esc(i.severity) + '">' + esc(i.severity) + '</span></td><td class="mono">' + esc(i.method + " " + i.endpoint) + '</td><td class="mono">' + esc(i.jsonPath) + '</td><td>' + esc(i.message) + '</td></tr>'
      ).join("");
      document.getElementById("diff-results").innerHTML =
        cards + '<div class="panel"><div class="table-wrap"><table><thead><tr><th>Severity</th><th>Endpoint</th><th>Path</th><th>Change</th></tr></thead><tbody>' + (rows || '<tr><td colspan="4" class="muted">No breaking changes detected.</td></tr>') + '</tbody></table></div></div>';
    });

    function card(label, val, sub) {
      return '<div class="card"><span class="label">' + esc(label) + '</span><span class="val">' + esc(val) + '</span>' + (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</div>';
    }

    initSpecs();
    loadSession();
  </script>
</body>
</html>`;
}
