import fs from "node:fs";
import path from "node:path";

const STYLESHEET = fs.readFileSync(
  path.join(import.meta.dirname, "styles.css"),
  "utf8",
);

export function getDashboardHtml(demoBaseUrl: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DriftGuard — API Contract Drift &amp; Load-Testing Suite</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
${STYLESHEET}
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <div class="brand-icon" aria-hidden="true">DG</div>
        <div>
          <h1>DriftGuard</h1>
          <p class="muted">API Contract Drift &amp; Load-Testing Suite</p>
        </div>
      </div>

      <div class="header-controls">
        <div class="demo-cluster">
          <button type="button" class="url-copy-badge" id="copy-demo-url-btn" title="Copy Demo API Base URL">
            <span class="muted small">Demo API</span>
            <span class="mono" id="demo-url-text">${demoBaseUrl}</span>
            <span id="demo-badge" class="status-pill clean">CLEAN</span>
            <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
          </button>

          <div class="seg-toggle" role="group" aria-label="Demo API mode toggle">
            <button type="button" class="seg-btn active-clean" id="mode-clean-btn">Clean</button>
            <button type="button" class="seg-btn" id="mode-drifted-btn">Drifted</button>
          </div>
        </div>

        <div class="auth-cluster">
          <span id="auth-user-pill" class="badge info hidden"></span>
          <button class="btn-ghost" id="open-auth-btn" type="button">Sign In / Register</button>
          <button class="btn-ghost hidden" id="logout-btn" type="button">Sign Out</button>
        </div>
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
            <input id="probe-url" class="mono" type="text" value="${demoBaseUrl}" />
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
          <textarea id="probe-spec" class="raw-editor" spellcheck="false"></textarea>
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
        <div class="load-form-grid">
          <div>
            <label class="field" for="load-url">Target Base URL</label>
            <input id="load-url" class="mono" type="text" value="${demoBaseUrl}" />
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
          <div>
            <button class="primary" id="run-load-btn" type="button">Run Load Test</button>
          </div>
        </div>
      </div>
      <div id="load-results"></div>
    </section>

    <!-- TAB 3: SPEC-TO-SPEC DIFF -->
    <section id="tab-diff" class="hidden">
      <div class="panel">
        <div class="diff-split">
          <!-- Baseline Editor Pane -->
          <div class="editor-pane">
            <div class="editor-toolbar">
              <div class="btn-group">
                <span class="editor-title">Baseline Spec (v1)</span>
                <span id="base-val-badge" class="val-badge ok">Valid OpenAPI 3.0.3</span>
              </div>
              <div class="btn-group">
                <label class="file-btn">
                  Upload (.json)
                  <input id="diff-base-upload" type="file" accept=".json,.yaml,.yml" class="hidden" />
                </label>
                <button class="sec" id="format-base-btn" type="button">Format JSON</button>
              </div>
            </div>
            <div class="code-editor-shell">
              <div class="line-gutter" id="base-gutter" aria-hidden="true">1</div>
              <div class="editor-stack">
                <pre class="editor-highlight" id="base-highlight" aria-hidden="true"></pre>
                <textarea id="diff-base" class="editor-input" spellcheck="false" aria-label="Baseline Spec (v1)"></textarea>
              </div>
            </div>
            <div id="base-err-bar" class="editor-error-bar hidden"></div>
          </div>

          <!-- Swap Button -->
          <div class="swap-col">
            <button type="button" class="swap-btn" id="swap-specs-btn" title="Swap Baseline (v1) and Candidate (v2)">
              Swap v1 ↔ v2
            </button>
          </div>

          <!-- Candidate Editor Pane -->
          <div class="editor-pane">
            <div class="editor-toolbar">
              <div class="btn-group">
                <span class="editor-title">Candidate Spec (v2)</span>
                <span id="head-val-badge" class="val-badge ok">Valid OpenAPI 3.0.3</span>
              </div>
              <div class="btn-group">
                <label class="file-btn">
                  Upload (.json)
                  <input id="diff-head-upload" type="file" accept=".json,.yaml,.yml" class="hidden" />
                </label>
                <button class="sec" id="format-head-btn" type="button">Format JSON</button>
              </div>
            </div>
            <div class="code-editor-shell">
              <div class="line-gutter" id="head-gutter" aria-hidden="true">1</div>
              <div class="editor-stack">
                <pre class="editor-highlight" id="head-highlight" aria-hidden="true"></pre>
                <textarea id="diff-head" class="editor-input" spellcheck="false" aria-label="Candidate Spec (v2)"></textarea>
              </div>
            </div>
            <div id="head-err-bar" class="editor-error-bar hidden"></div>
          </div>
        </div>

        <div class="diff-action-bar">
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
        <h2 style="margin:0;font-size:1.1rem">DriftGuard Account</h2>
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
    let lastDiffReport = null;
    let lastSafeItems = [];
    let diffFilter = "all";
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

    /* ---------- Auth State & Modal ---------- */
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

    /* ---------- Header Demo Controls ---------- */
    document.getElementById("copy-demo-url-btn").addEventListener("click", async () => {
      const urlText = document.getElementById("demo-url-text").textContent;
      await navigator.clipboard.writeText(urlText);
      showToast("Copied Demo API URL: " + urlText, "success");
    });

    function updateDemoBadge() {
      const badge = document.getElementById("demo-badge");
      const cleanBtn = document.getElementById("mode-clean-btn");
      const driftedBtn = document.getElementById("mode-drifted-btn");
      if (demoMode === "drifted") {
        badge.className = "status-pill drifted";
        badge.textContent = "DRIFTED";
        cleanBtn.className = "seg-btn";
        driftedBtn.className = "seg-btn active-drifted";
      } else {
        badge.className = "status-pill clean";
        badge.textContent = "CLEAN";
        cleanBtn.className = "seg-btn active-clean";
        driftedBtn.className = "seg-btn";
      }
    }

    async function setDemoMode(nextMode) {
      if (nextMode === demoMode) return;
      const res = await fetch("/api/demo/mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: nextMode })
      });
      const data = await res.json();
      demoMode = data.mode;
      updateDemoBadge();
      showToast("Demo API set to " + demoMode.toUpperCase() + " mode");
    }

    document.getElementById("mode-clean-btn").addEventListener("click", () => setDemoMode("clean"));
    document.getElementById("mode-drifted-btn").addEventListener("click", () => setDemoMode("drifted"));

    /* ---------- Workspace Tabs ---------- */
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

    /* ---------- Lightweight JSON Syntax Highlighter & Line-Numbered Editor ---------- */
    function highlightJson(raw) {
      const safe = esc(raw);
      return safe.replace(
        /(&quot;(?:\\\\.|[^&])*?&quot;)(\\s*:)?|\\b(true|false|null)\\b|-?\\d+(?:\\.\\d+)?|([{}[\\],:])/g,
        (match, str, colon, boolVal, punc) => {
          if (str) {
            if (colon) return '<span class="tok-key">' + str + '</span>' + colon;
            return '<span class="tok-str">' + str + '</span>';
          }
          if (boolVal) return '<span class="tok-bool">' + boolVal + '</span>';
          if (punc) return '<span class="tok-punc">' + punc + '</span>';
          return '<span class="tok-num">' + match + '</span>';
        }
      );
    }

    function validateSpecText(text, badgeEl, errBarEl) {
      const trimmed = text.trim();
      if (!trimmed) {
        badgeEl.className = "val-badge err";
        badgeEl.textContent = "Empty spec";
        errBarEl.textContent = "Specification cannot be empty.";
        errBarEl.classList.remove("hidden");
        return;
      }
      if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        try {
          const parsed = JSON.parse(trimmed);
          if (!parsed || typeof parsed !== "object" || !parsed.paths) {
            badgeEl.className = "val-badge err";
            badgeEl.textContent = "Missing paths";
            errBarEl.textContent = "Valid JSON, but missing required OpenAPI 'paths' object.";
            errBarEl.classList.remove("hidden");
            return;
          }
          const ver = parsed.openapi || "3.x";
          badgeEl.className = "val-badge ok";
          badgeEl.textContent = "Valid OpenAPI " + ver;
          errBarEl.classList.add("hidden");
          return;
        } catch (err) {
          badgeEl.className = "val-badge err";
          badgeEl.textContent = "Invalid JSON";
          errBarEl.textContent = err.message;
          errBarEl.classList.remove("hidden");
          return;
        }
      }
      badgeEl.className = "val-badge ok";
      badgeEl.textContent = "YAML Spec";
      errBarEl.classList.add("hidden");
    }

    function syncEditor(textareaId, gutterId, highlightId, badgeId, errBarId) {
      const ta = document.getElementById(textareaId);
      const gutter = document.getElementById(gutterId);
      const hi = document.getElementById(highlightId);
      const badge = document.getElementById(badgeId);
      const errBar = document.getElementById(errBarId);

      const text = ta.value;
      const lineCount = Math.max(1, text.split(/\\r?\\n/).length);
      const nums = [];
      for (let i = 1; i <= lineCount; i++) nums.push(i);
      gutter.textContent = nums.join("\\n");
      hi.innerHTML = highlightJson(text) + (text.endsWith("\\n") ? " " : "");
      validateSpecText(text, badge, errBar);
    }

    function bindCodeEditor(textareaId, gutterId, highlightId, badgeId, errBarId, uploadId, formatBtnId) {
      const ta = document.getElementById(textareaId);
      const gutter = document.getElementById(gutterId);
      const hi = document.getElementById(highlightId);

      const update = () => syncEditor(textareaId, gutterId, highlightId, badgeId, errBarId);
      ta.addEventListener("input", update);
      ta.addEventListener("scroll", () => {
        gutter.scrollTop = ta.scrollTop;
        hi.scrollTop = ta.scrollTop;
        hi.scrollLeft = ta.scrollLeft;
      });
      ta.addEventListener("keydown", (e) => {
        if (e.key === "Tab") {
          e.preventDefault();
          const start = ta.selectionStart;
          const end = ta.selectionEnd;
          ta.value = ta.value.slice(0, start) + "  " + ta.value.slice(end);
          ta.selectionStart = ta.selectionEnd = start + 2;
          update();
        }
      });

      document.getElementById(formatBtnId).addEventListener("click", () => {
        try {
          const parsed = JSON.parse(ta.value);
          ta.value = JSON.stringify(parsed, null, 2);
          update();
          showToast("Formatted JSON", "success");
        } catch (err) {
          showToast("Cannot format invalid JSON: " + err.message, "error");
        }
      });

      document.getElementById(uploadId).addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        ta.value = await file.text();
        update();
        showToast("Loaded " + file.name, "success");
      });
    }

    bindCodeEditor("diff-base", "base-gutter", "base-highlight", "base-val-badge", "base-err-bar", "diff-base-upload", "format-base-btn");
    bindCodeEditor("diff-head", "head-gutter", "head-highlight", "head-val-badge", "head-err-bar", "diff-head-upload", "format-head-btn");

    document.getElementById("swap-specs-btn").addEventListener("click", () => {
      const baseTa = document.getElementById("diff-base");
      const headTa = document.getElementById("diff-head");
      const tmp = baseTa.value;
      baseTa.value = headTa.value;
      headTa.value = tmp;
      syncEditor("diff-base", "base-gutter", "base-highlight", "base-val-badge", "base-err-bar");
      syncEditor("diff-head", "head-gutter", "head-highlight", "head-val-badge", "head-err-bar");
      showToast("Swapped Baseline (v1) and Candidate (v2)");
    });

    /* ---------- Init Specs ---------- */
    async function initSpecs() {
      const res = await fetch("/api/spec/demo");
      const data = await res.json();
      demoSpecs = data;
      document.getElementById("probe-spec").value = JSON.stringify(data.v1, null, 2);
      document.getElementById("diff-base").value = JSON.stringify(data.v1, null, 2);
      document.getElementById("diff-head").value = JSON.stringify(data.v2, null, 2);
      syncEditor("diff-base", "base-gutter", "base-highlight", "base-val-badge", "base-err-bar");
      syncEditor("diff-head", "head-gutter", "head-highlight", "head-val-badge", "head-err-bar");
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

    /* ---------- Tab 1: Live Contract Drift Probe ---------- */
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
      const bt = String.fromCharCode(96);
      const lines = [
        "## DriftGuard Probe Report — " + r.specTitle + " v" + r.specVersion,
        "- **Target**: " + r.targetBaseUrl,
        "- **Endpoints**: " + r.summary.passedEndpoints + "/" + r.summary.totalEndpoints + " passed | Breaking: " + r.summary.breakingCount + " | Warnings: " + r.summary.warningCount,
        ""
      ];
      for (const ep of r.results) {
        lines.push("### [" + (ep.passed ? "PASS" : "DRIFT") + "] " + ep.method + " " + ep.resolvedPath + " (HTTP " + (ep.status ?? "ERR") + ", " + ep.latencyMs + "ms)");
        if (ep.issues.length === 0) lines.push("- Matches OpenAPI schema");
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
          ? '<details class="payload-preview"><summary>Inspect sample response</summary><pre>' + esc(JSON.stringify(ep.sampleBody, null, 2)) + '</pre></details>'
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
      document.getElementById("probe-search-input").addEventListener("input", (e) => {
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

    /* ---------- Tab 2: Load Test ---------- */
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
        return '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + h + '" rx="6" fill="#38BDF8"/><text x="' + (x + barW / 2) + '" y="160" text-anchor="middle" fill="#94A3B8" font-size="11">' + esc(b.label) + '</text><text x="' + (x + barW / 2) + '" y="' + (y - 6) + '" text-anchor="middle" fill="#F8FAFC" font-size="11">' + b.count + '</text>';
      }).join("");

      const epRows = r.endpoints.map(ep =>
        '<tr><td class="mono">' + esc(ep.endpoint) + '</td><td>' + ep.requests + '</td><td>' + ep.rps + '</td><td>' + ep.p50Ms + ' ms</td><td>' + ep.p95Ms + ' ms</td><td>' + ep.p99Ms + ' ms</td><td>' + ep.errorCount + '</td><td>' + ep.driftViolations + '</td></tr>'
      ).join("");

      document.getElementById("load-results").innerHTML =
        cards +
        '<div class="panel"><div class="panel-head"><h3>Latency Distribution</h3><div class="btn-group">' + statusPills + '</div></div><svg viewBox="0 0 780 180" style="width:100%;height:auto">' + bars + '</svg></div>' +
        '<div class="panel"><h3>Per-Endpoint Performance</h3><div class="table-wrap"><table><thead><tr><th>Endpoint</th><th>Reqs</th><th>RPS</th><th>p50</th><th>p95</th><th>p99</th><th>Errors</th><th>Drift</th></tr></thead><tbody>' + epRows + '</tbody></table></div></div>';
    }

    /* ---------- Tab 3: Spec-to-Spec Diff & Triage View ---------- */
    function computeSafeAdditions(baseText, headText) {
      const safe = [];
      try {
        const base = JSON.parse(baseText);
        const head = JSON.parse(headText);
        const basePaths = base.paths || {};
        const headPaths = head.paths || {};
        for (const [p, ops] of Object.entries(headPaths)) {
          for (const m of Object.keys(ops || {})) {
            if (!basePaths[p] || !basePaths[p][m]) {
              safe.push({
                endpoint: p,
                method: m.toUpperCase(),
                severity: "safe",
                category: "endpoint_added",
                jsonPath: "$path",
                expected: "absent",
                actual: m.toUpperCase() + " " + p,
                message: "New endpoint " + m.toUpperCase() + " " + p + " added in candidate spec",
                groupType: "endpoint"
              });
            }
          }
        }
        const baseSchemas = (base.components && base.components.schemas) || {};
        const headSchemas = (head.components && head.components.schemas) || {};
        for (const [sName, sDef] of Object.entries(headSchemas)) {
          if (!baseSchemas[sName]) {
            safe.push({
              endpoint: sName,
              method: "SCHEMA",
              severity: "safe",
              category: "schema_added",
              jsonPath: "#/components/schemas/" + sName,
              expected: "absent",
              actual: "added schema",
              message: "New reusable schema " + sName + " added",
              groupType: "schema"
            });
          } else {
            const bProps = baseSchemas[sName].properties || {};
            const hProps = sDef.properties || {};
            const hReq = new Set(sDef.required || []);
            for (const prop of Object.keys(hProps)) {
              if (!(prop in bProps) && !hReq.has(prop)) {
                safe.push({
                  endpoint: sName,
                  method: "SCHEMA",
                  severity: "safe",
                  category: "optional_field_added",
                  jsonPath: sName + "." + prop,
                  expected: "absent",
                  actual: "optional (" + (hProps[prop].type || "any") + ")",
                  message: "Optional property '" + prop + "' added to " + sName,
                  groupType: "schema"
                });
              }
            }
          }
        }
      } catch {
        // YAML or invalid JSON safely ignored for optional client-side additions
      }
      return safe;
    }

    function changeMetadata(issue) {
      if (issue.category === "endpoint_removed") {
        return {
          tag: "REMOVED",
          groupType: "endpoint",
          hint: "Migration: Return HTTP 410 Gone or keep a deprecated v1 route alias until existing consumers migrate."
        };
      }
      if (issue.category === "new_required_input") {
        return {
          tag: "NEW REQUIRED FIELD",
          groupType: "schema",
          hint: "Migration: Make the field optional with a server-side default in v1, or release under a /v2 endpoint."
        };
      }
      if (issue.category === "type_mismatch") {
        return {
          tag: "TYPE CHANGED",
          groupType: "schema",
          hint: "Migration: Preserve the original primitive type on existing fields or introduce a newly named field."
        };
      }
      if (issue.category === "missing_required_field") {
        return {
          tag: "FIELD REMOVED",
          groupType: "schema",
          hint: "Migration: Keep returning the deprecated property during a sunset window so clients do not crash."
        };
      }
      if (issue.category === "status_mismatch") {
        return {
          tag: "RESPONSE CHANGED",
          groupType: "endpoint",
          hint: "Migration: Restore the success response schema definition to keep generated SDKs compatible."
        };
      }
      if (issue.category === "endpoint_added" || issue.category === "schema_added" || issue.category === "optional_field_added") {
        return {
          tag: "ADDED (SAFE)",
          groupType: issue.groupType || "endpoint",
          hint: "Backward compatible: Existing consumers can safely ignore this addition."
        };
      }
      return {
        tag: issue.category.toUpperCase(),
        groupType: "schema",
        hint: "Review client expectations before rolling out candidate specification."
      };
    }

    document.getElementById("run-diff-btn").addEventListener("click", async () => {
      setErr("");
      const btn = document.getElementById("run-diff-btn");
      btn.disabled = true;
      btn.textContent = "Comparing...";
      try {
        const baseText = document.getElementById("diff-base").value;
        const headText = document.getElementById("diff-head").value;
        const res = await fetch("/api/drift/diff", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ baseText, headText })
        });
        const data = await res.json();
        if (!res.ok) { setErr(data.error || "Diff failed"); return; }
        lastDiffReport = data;
        lastSafeItems = computeSafeAdditions(baseText, headText);
        diffFilter = "all";
        renderDiffResults();
        showToast(
          data.breakingCount === 0
            ? "No breaking changes detected"
            : "Found " + data.breakingCount + " breaking change(s)",
          data.breakingCount === 0 ? "success" : "error"
        );
      } finally {
        btn.disabled = false;
        btn.textContent = "Compare Specs for Breaking Changes";
      }
    });

    function diffFilterBtn(key, label) {
      return '<button type="button" class="filter-tab diff-filter-btn ' + (diffFilter === key ? "active-chip" : "") + '" data-dfilter="' + key + '">' + esc(label) + '</button>';
    }

    function renderDiffResults() {
      const data = lastDiffReport;
      if (!data) return;

      const combined = [
        ...data.issues.map(i => ({ ...i, meta: changeMetadata(i) })),
        ...lastSafeItems.map(i => ({ ...i, meta: changeMetadata(i) }))
      ];

      const filtered = combined.filter(item => {
        if (diffFilter === "breaking") return item.severity === "breaking";
        if (diffFilter === "endpoints") return item.meta.groupType === "endpoint";
        if (diffFilter === "schemas") return item.meta.groupType === "schema";
        return true;
      });

      const grouped = new Map();
      for (const item of filtered) {
        const groupKey = item.method === "SCHEMA" ? "Schema: " + item.endpoint : item.method + " " + item.endpoint;
        if (!grouped.has(groupKey)) grouped.set(groupKey, []);
        grouped.get(groupKey).push(item);
      }

      const kpiStrip =
        '<div class="kpi-strip">' +
        '<div class="kpi-card breaking"><span class="kpi-label">Breaking</span><span class="kpi-val">' + data.breakingCount + '</span></div>' +
        '<div class="kpi-card warning"><span class="kpi-label">Warnings</span><span class="kpi-val">' + data.warningCount + '</span></div>' +
        '<div class="kpi-card safe"><span class="kpi-label">Safe / Added</span><span class="kpi-val">' + lastSafeItems.length + '</span></div>' +
        '<div class="kpi-card"><span class="kpi-label">Compared</span><span class="kpi-val" style="font-size:1.05rem">' + esc(data.baseVersion) + ' → ' + esc(data.headVersion) + '</span><span class="sub">' + esc(data.baseTitle) + '</span></div>' +
        '</div>' +
        '<div class="filter-tabs-bar">' +
        diffFilterBtn("all", "All (" + combined.length + ")") +
        diffFilterBtn("breaking", "Breaking (" + data.breakingCount + ")") +
        diffFilterBtn("endpoints", "Endpoints") +
        diffFilterBtn("schemas", "Schemas") +
        '</div>';

      let groupsHtml = "";
      for (const [groupKey, items] of grouped.entries()) {
        const cardsHtml = items.map(item => {
          const sevClass = item.severity === "safe" ? "safe" : item.severity === "warning" ? "warning" : "breaking";
          return (
            '<div class="change-card ' + sevClass + '">' +
            '<div class="change-card-top">' +
            '<div><span class="badge ' + sevClass + '">' + esc(item.severity) + '</span> <span class="badge info">' + esc(item.meta.tag) + '</span> <strong class="mono">' + esc(item.jsonPath) + '</strong></div>' +
            '</div>' +
            '<div>' + esc(item.message) + '</div>' +
            '<div class="inline-diff">' +
            '<span class="diff-before">Before: ' + esc(item.expected) + '</span>' +
            '<span class="muted">→</span>' +
            '<span class="diff-after">After: ' + esc(item.actual) + '</span>' +
            '</div>' +
            '<div class="migration-hint">' + esc(item.meta.hint) + '</div>' +
            '</div>'
          );
        }).join("");

        groupsHtml +=
          '<div class="triage-group">' +
          '<div class="triage-group-head">' +
          '<strong class="mono">' + esc(groupKey) + '</strong>' +
          '<span class="muted small">' + items.length + ' change(s)</span>' +
          '</div>' +
          cardsHtml +
          '</div>';
      }

      if (!groupsHtml) {
        groupsHtml = '<div class="panel"><p class="muted">No spec changes match this filter.</p></div>';
      }

      document.getElementById("diff-results").innerHTML = kpiStrip + groupsHtml;

      document.querySelectorAll(".diff-filter-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          diffFilter = btn.getAttribute("data-dfilter");
          renderDiffResults();
        });
      });
    }

    function card(label, val, sub) {
      return '<div class="card"><span class="label">' + esc(label) + '</span><span class="val">' + esc(val) + '</span>' + (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</div>';
    }

    initSpecs();
    loadSession();
  </script>
</body>
</html>`;
}
