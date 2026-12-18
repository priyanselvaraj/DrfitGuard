# DriftGuard UI/UX Design System

## Visual Direction
- **Theme**: Dark engineering console (`#070b14` canvas, `#0f172a` elevated panels, `#26354d` hairline borders) with subtle radial cyan/emerald ambient lighting.
- **Typography**: `Inter` / system UI sans for labels and actions; monospace (`ui-monospace`, `Consolas`) for OpenAPI JSON/YAML specs, HTTP paths, JSONPaths (`$.orders[0].totalCents`), and latency metrics.
- **Semantic Status Palette**:
  - **Clean / Pass (`#34d399`)**: Contract-compliant endpoints and `CLEAN` demo state.
  - **Warning (`#fbbf24`)**: Non-breaking schema drift (undocumented extra fields, format mismatches).
  - **Breaking / Error (`#f87171`)**: Breaking contract violations, 5xx spikes, and `DRIFTED` demo state.
  - **Primary Action (`#38bdf8` / `#0284c7`)**: Focus rings, active tabs, and latency distribution bars.

## Key UX Flows
1. **Top Command Bar**: Persistent brand identity (`DG`), live Demo API status chip with pulsing indicator, one-click `CLEAN`/`DRIFTED` toggle, and `Sign In / Register` account state.
2. **Three-Workspace Navigation**:
   - **Live Contract Drift Probe**: Paste, pick presets (`Orders`, `Auth Login & Register`), or upload `.json`/`.yaml` specs; filter results by `All / Breaking / Warnings / Passed`, search by endpoint path, inspect sample JSON payloads inline, and export reports as **Markdown** (for PRs) or **JSON**.
   - **Load Test & Latency**: One-click workload presets (`Smoke`, `Standard`, `Stress`), status-code summary pills, `p50/p95/p99` cards, SVG latency distribution chart, and per-endpoint performance breakdown.
   - **Spec-to-Spec Diff**: Side-by-side baseline (`v1`) vs. candidate (`v2`) OpenAPI editors highlighting breaking changes.
3. **Accessible Account Modal & Feedback**:
   - Supports `Escape` key and backdrop click dismissal, `Show/Hide` password toggles, one-click example credentials (`demo@driftguard.dev`), and non-blocking toast notifications (`role="status"`).
