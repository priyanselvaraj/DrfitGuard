# DriftGuard — API Contract Drift & Load-Testing Suite

**DriftGuard** validates **OpenAPI 3.x** contracts (JSON or YAML) against live HTTP services and candidate spec versions to catch silent breaking API changes before production—and benchmarks **`p50 / p90 / p95 / p99` latency, throughput (RPS), and contract compliance under concurrent load**.

Runs **100% locally with zero external dependencies** on Node.js 24+.

---

## Why DriftGuard?
APIs rarely fail loudly—instead, fields silently change types (`integer` → `string`), required keys disappear, undocumented debug properties leak into responses, or services only break their schema under concurrency (e.g., intermittent `500` payloads). DriftGuard unifies **contract testing**, **spec diffing**, and **load benchmarking** in one CLI + interactive web console.

## Key Features
- **Live Contract Drift Probe**: Auto-generates valid path, query, and JSON request payloads from OpenAPI `$ref` / `allOf` schemas, probes every endpoint, and flags:
  - **Breaking**: Undocumented HTTP status codes, missing `required` fields, type/enum mismatches, invalid `Content-Type`
  - **Warnings**: Undocumented extra response properties, format mismatches (`email`, `uuid`, `date-time`, `uri`)
- **Spec-to-Spec Breaking Change Diff**: Compares baseline vs. candidate OpenAPI specs to catch removed endpoints, newly required request fields, and response type regressions (`--fail-on-breaking` for CI).
- **Concurrent Load Runner + Contract Assertions**: Runs worker-pool traffic with `p50 / p90 / p95 / p99` percentiles, RPS, error rates, latency histogram buckets, and live per-response schema validation under load.
- **User Login & Registration (with Example Account & Auth OpenAPI Spec)**: Salted `scrypt` password hashing, HMAC-SHA256 signed session tokens/cookies (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`), a Web Console login/registration modal with a one-click demo account, and [examples/auth-openapi.json](examples/auth-openapi.json) for probing `/auth/register` & `/auth/login`.
- **Interactive Web Console + Built-in Demo Sandbox**: Launches a 3-tab dark-mode dashboard alongside a toggleable `clean` vs. `drifted` Orders & Auth API so anyone can test drift detection immediately.

---

## Architecture

```mermaid
flowchart LR
  spec["OpenAPI 3.x (JSON / YAML)"] --> parser["src/spec/openapi.ts"]
  parser --> detector["src/drift/detector.ts"]
  parser --> runner["src/load/runner.ts"]
  detector --> cli["src/cli.ts"]
  runner --> cli
  detector --> server["src/api/server.ts"]
  runner --> server
  server --> ui["src/ui/dashboard.ts"]
  server --> demo["src/demo/mock-api.ts"]
```

See [docs/architecture.md](docs/architecture.md) for design decisions and [docs/ui-ux.md](docs/ui-ux.md) for the UI/UX design system.

---

## Quickstart

### Prerequisites
- **Node.js 24+** (uses native TypeScript execution, `fetch`, `node:http`, `performance.now()`, and `node:test`)

### 1. Clone & Launch the Interactive Web Console (`http://127.0.0.1:4242`)
```bash
git clone https://github.com/priyanselvaraj/DrfitGuard.git
cd DrfitGuard
npm run serve
```
Open `http://127.0.0.1:4242` in your browser:
1. Click **Sign In / Register** in the top-right to create a new account or click **Fill & Sign In with Example Account** (`demo@driftguard.dev` / `DriftGuard#2026`).
2. Click **Run Drift Probe** to validate the built-in Orders API ([examples/orders-openapi.json](examples/orders-openapi.json)) or click **Load Auth (Login & Register) Spec** ([examples/auth-openapi.json](examples/auth-openapi.json)).
3. Click **Switch to Drifted Mode** in the top bar and re-probe to inspect caught breaking changes (`totalCents` type drift, missing `currency`, `/auth/login` `expiresIn` drift, undocumented debug fields).
4. Switch to **Load Test & Latency** to run concurrent traffic and inspect the `p50/p95/p99` cards and SVG latency histogram.
5. Switch to **Spec-to-Spec Diff** to compare [orders-openapi.json](examples/orders-openapi.json) (`v1.0.0`) vs. [orders-openapi-v2.json](examples/orders-openapi-v2.json) (`v2.0.0`).

---

## CLI Reference

```bash
# 1. Diff two OpenAPI specs for breaking changes (exits 1 with --fail-on-breaking)
node src/cli.ts diff --base examples/orders-openapi.json --head examples/orders-openapi-v2.json --fail-on-breaking

# 2. Start the standalone sample Demo API (clean or drifted)
node src/cli.ts demo --port 4200 --mode drifted

# 3. Probe any live API against an OpenAPI spec (supports --json, --fail-on-breaking, --fail-on-warning)
node src/cli.ts probe --spec examples/orders-openapi.json --url http://127.0.0.1:4200 --fail-on-breaking

# 4. Run a concurrent load test with live contract validation (--no-validate for raw throughput)
node src/cli.ts load --spec examples/orders-openapi.json --url http://127.0.0.1:4200 --concurrency 16 --requests 300

# 5. Launch the Web Console + Built-in Demo API
node src/cli.ts serve --port 4242
```

---

## HTTP API Endpoints (Web Console Server)

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Interactive DriftGuard Web Console |
| `GET` | `/api/health` | Server health and built-in Demo API status |
| `POST` | `/api/auth/register` | Register a new user (`{ name, email, password }`) and set session cookie |
| `POST` | `/api/auth/login` | Authenticate user (`{ email, password }`) and return signed token |
| `GET` | `/api/auth/me` | Return authenticated user profile from session cookie or Bearer token |
| `POST` | `/api/auth/logout` | Clear session cookie |
| `GET` | `/api/spec/demo` | Returns bundled `v1`, `v2`, and `authExample` specs |
| `POST` | `/api/demo/mode` | Toggles built-in Demo API (`{ "mode": "clean" \| "drifted" }`) |
| `POST` | `/api/drift/probe` | Probes `{ baseUrl, specText }` and returns `DriftReport` |
| `POST` | `/api/drift/diff` | Compares `{ baseText, headText }` and returns `SpecDiffReport` |
| `POST` | `/api/load/run` | Executes concurrent load test (`{ baseUrl, specText, concurrency, totalRequests, validateContract }`) |

---

### Login & Registration API Example (`curl`)
```bash
# Register a new user
curl -X POST http://127.0.0.1:4242/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alex Rivera","email":"alex@example.com","password":"StrongPass#2026"}'

# Sign in with the built-in example account
curl -X POST http://127.0.0.1:4242/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@driftguard.dev","password":"DriftGuard#2026"}'

# Probe the Auth OpenAPI spec against the Demo API
node src/cli.ts probe --spec examples/auth-openapi.json --url http://127.0.0.1:4200
```

## Tests & Benchmarks

```bash
npm test
npm run benchmark
```

Observed local benchmark (`Node.js v24.19.0`):
- **Tests (`npm test`)**: `6/6` passing (`565.06 ms`)
- **Spec-to-spec diff latency**: `1.89 ms` (`6` breaking changes detected)
- **Live contract probe (4 endpoints)**: `64.52 ms` (`0` breaking in `clean`, `5` breaking in `drifted`)
- **Load + Contract Validation (300 requests, concurrency=16)**: `1,229.96 req/s`, `p50=11.42 ms`, `p95=22.81 ms`, `p99=29.91 ms`, `0%` errors

---

## Docker

```bash
docker compose up --build
```

---

## Project Structure
```text
DrfitGuard/
├── .github/workflows/ci.yml       # Automated test, benchmark, and spec-diff CI
├── benchmarks/run-benchmark.ts    # Latency & throughput evaluation script
├── docs/architecture.md           # Design goals & pipeline diagram
├── examples/                      # Sample OpenAPI v1 & v2 specs
├── src/
│   ├── api/server.ts              # REST API + dashboard server
│   ├── demo/mock-api.ts           # Toggleable clean/drifted demo microservice
│   ├── drift/detector.ts          # Recursive schema validator, probe & spec diff
│   ├── load/runner.ts             # Worker-pool load runner & percentile stats
│   ├── spec/openapi.ts            # JSON/YAML OpenAPI parser & $ref resolver
│   ├── ui/dashboard.ts            # Zero-build interactive Web Console
│   ├── cli.ts                     # CLI entrypoint
│   └── types.ts                   # Shared TypeScript interfaces
├── tests/                         # Unit & HTTP integration tests
├── Dockerfile
├── docker-compose.yml
└── package.json
```
