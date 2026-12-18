# DriftGuard UI/UX Design System

## Visual Direction & Tokens
- **Palette**: Dark slate (`#0B1120` canvas, `#111827` cards/panels, `#1E293B` subtle borders, `#38BDF8` / `#0EA5E9` primary accent).
- **Typography**: `Inter` for UI controls and headings; `JetBrains Mono` (`13px`, `1.5` line-height) for OpenAPI specs, URLs, JSONPaths, and inline diffs.
- **Semantic Status Colors**:
  - **Clean / Safe (`#10B981`, soft bg `#10B9811A`)**: Compliant endpoints, valid specs, and safe additive changes.
  - **Warning / Drifted (`#F59E0B`, soft bg `#F59E0B1A`)**: Non-breaking warnings and `DRIFTED` demo target state.
  - **Breaking / Error (`#EF4444`, soft bg `#EF44441A`)**: Breaking contract changes and invalid spec syntax.

## Layout & Key Flows
1. **Header & Global Controls**:
   - Left: Brand identity (`DG` + `DriftGuard`).
   - Center-right: Clickable Demo API URL badge with one-click copy, live status pill (`● CLEAN` / `● DRIFTED`), and two-state segmented toggle (`Clean` | `Drifted`).
   - Far right: Subtle ghost/outline `Sign In / Register` button (or signed-in profile + `Sign Out`).
2. **Spec-to-Spec Diff Workspace (Tab 3)**:
   - Dual line-numbered, JSON-syntax-highlighted code editors for Baseline (`v1`) and Candidate (`v2`).
   - Per-pane toolbar with **Upload (.json)**, **Format JSON**, and live OpenAPI validation badge (`Valid OpenAPI 3.0.3` or inline error banner).
   - **Swap v1 ↔ v2** button centered between panes and right-aligned **Compare Specs for Breaking Changes** CTA.
3. **Diff Output Triage View**:
   - Compact **KPI Summary Strip** (`Breaking`, `Warnings / Non-Breaking`, `Safe / Added`) paired with `All`, `Breaking`, `Endpoints`, and `Schemas` filter tabs.
   - Grouped actionable change cards with `Before → After` inline diffs and migration hints.
