# DriftGuard Architecture

## Design Goals
1. **Zero-Dependency Local Execution**: Runs directly on Node.js 24+ using native TypeScript execution, `fetch`, `performance.now()`, `node:http`, and `node:test`.
2. **Contract Verification Under Both Functional & Load Traffic**: Detects schema mismatches not only on single smoke probes, but also during concurrent load bursts (catching intermittent 5xx errors or degraded payload shapes).
3. **Interactive Self-Contained Sandbox**: Bundles a runnable Orders & Inventory Demo API with toggleable `clean` vs `drifted` modes so anyone cloning the repo can see real drift detection immediately.

## Pipeline Overview
```
OpenAPI 3.x Spec (JSON/YAML)
  ├── spec/openapi.ts     ──► Parses JSON/YAML, resolves $ref + allOf, synthesizes sample payloads
  ├── drift/detector.ts   ──► Live HTTP probing + recursive schema validator + v1/v2 spec diff
  ├── load/runner.ts      ──► Concurrent worker pool, p50/p90/p95/p99 percentiles & histogram
  └── api/server.ts       ──► REST API + built-in Demo API + interactive web console (ui/dashboard.ts)
```
