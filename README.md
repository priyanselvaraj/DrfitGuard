# DriftGuard — API Contract Drift & Load-Testing Suite

**DriftGuard** compares **OpenAPI 3.x** specifications (JSON or YAML) against live HTTP traffic and candidate spec versions to catch silent breaking API changes early—and measures **`p50 / p90 / p95 / p99` latency, RPS, and contract compliance under concurrent load**.

Runs **100% locally with zero external dependencies** on Node.js 24+.

---

## Key Features
- **Live Contract Drift Probe**: Auto-generates valid path/query/JSON inputs from OpenAPI schemas, probes every endpoint, and flags breaking issues (status mismatches, missing `required` fields, type/enum violations) and warnings (undocumented fields, format mismatches).
- **Spec-to-Spec Breaking Change Diff**: Compares baseline vs. candidate OpenAPI specs to detect removed endpoints, newly required request fields, and breaking response type changes (`--fail-on-breaking` for CI).
- **Concurrent Load Runner + Contract Assertions**: Executes worker-pool load tests with `p50 / p90 / p95 / p99` latency percentiles, throughput (`req/s`), error rates, latency histogram buckets, and optional per-response contract validation under load.
- **Interactive Web Console + Built-in Demo API**: One command launches the DriftGuard web dashboard alongside a toggleable `clean` vs. `drifted` Orders API sandbox.

---

## Quickstart

### Prerequisites
- **Node.js 24+**

### 1. Launch the Interactive Web Console (`http://127.0.0.1:4242`)
```bash
npm run serve
```
Open `http://127.0.0.1:4242` in your browser, click **Run Drift Probe** or **Run Load Test**, and toggle the built-in Demo API between **CLEAN** and **DRIFTED** modes to watch DriftGuard catch real contract violations.

### 2. CLI Usage
```bash
# Diff two OpenAPI specs for breaking changes
node src/cli.ts diff --base examples/orders-openapi.json --head examples/orders-openapi-v2.json

# Start the sample demo API on port 4200 (clean or drifted)
node src/cli.ts demo --port 4200 --mode drifted

# Probe a live API against its OpenAPI contract (exits 1 if breaking drift found)
node src/cli.ts probe --spec examples/orders-openapi.json --url http://127.0.0.1:4200 --fail-on-breaking

# Run a concurrent load test with live contract validation
node src/cli.ts load --spec examples/orders-openapi.json --url http://127.0.0.1:4200 --concurrency 12 --requests 200
```

### 3. Tests & Benchmarks
```bash
npm test
npm run benchmark
```

### 4. Docker
```bash
docker compose up --build
```

See [docs/architecture.md](docs/architecture.md) for architecture details.
