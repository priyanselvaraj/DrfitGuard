import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { startDriftGuardServer } from "../src/api/server.ts";
import { createDemoApiServer } from "../src/demo/mock-api.ts";
import { percentile, runLoadTest } from "../src/load/runner.ts";
import { loadOpenApiSpec } from "../src/spec/openapi.ts";

const EXAMPLES_DIR = path.resolve(import.meta.dirname, "../examples");

test("percentile computes accurate p50, p95, and p99 values", () => {
  const sorted = Array.from({ length: 100 }, (_, i) => i + 1);
  assert.equal(percentile(sorted, 50), 50);
  assert.equal(percentile(sorted, 95), 95);
  assert.equal(percentile(sorted, 99), 99);
});

test("runLoadTest measures throughput, percentiles, and detects drift under load", async () => {
  const spec = loadOpenApiSpec(path.join(EXAMPLES_DIR, "orders-openapi.json"));
  const demo = createDemoApiServer("clean");

  await new Promise<void>((resolve) => {
    demo.server.listen(0, "127.0.0.1", () => resolve());
  });

  try {
    const addr = demo.server.address();
    assert.ok(addr && typeof addr === "object");
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const cleanLoad = await runLoadTest(spec, {
      baseUrl,
      concurrency: 6,
      totalRequests: 40,
      validateContract: true,
    });
    assert.equal(cleanLoad.totalRequests, 40);
    assert.equal(cleanLoad.errorCount, 0);
    assert.equal(cleanLoad.driftViolations, 0);
    assert.ok(cleanLoad.rps > 0);
    assert.ok(cleanLoad.p95Ms >= cleanLoad.p50Ms);

    demo.setMode("drifted");
    const driftedLoad = await runLoadTest(spec, {
      baseUrl,
      concurrency: 4,
      totalRequests: 24,
      validateContract: true,
    });
    assert.equal(driftedLoad.totalRequests, 24);
    assert.ok(driftedLoad.driftViolations > 0);
    assert.ok(driftedLoad.errorCount > 0);
  } finally {
    await new Promise<void>((resolve) => demo.server.close(() => resolve()));
  }
});

test("DriftGuard HTTP server serves dashboard and probe/diff/load APIs", async () => {
  const started = await startDriftGuardServer(0);
  try {
    const uiRes = await fetch(started.uiUrl);
    assert.equal(uiRes.status, 200);
    assert.match(uiRes.headers.get("content-type") ?? "", /text\/html/);
    const html = await uiRes.text();
    assert.match(html, /DriftGuard/);
    const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(scriptMatch?.[1]);
    // Verify embedded browser JavaScript parses cleanly without syntax errors
    new vm.Script(scriptMatch[1]);

    const specText = fs.readFileSync(
      path.join(EXAMPLES_DIR, "orders-openapi.json"),
      "utf8",
    );

    const probeRes = await fetch(`${started.uiUrl}/api/drift/probe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ baseUrl: started.demoUrl, specText }),
    });
    assert.equal(probeRes.status, 200);
    const probeJson = (await probeRes.json()) as {
      summary: { breakingCount: number; passedEndpoints: number };
    };
    assert.equal(probeJson.summary.breakingCount, 0);
    assert.equal(probeJson.summary.passedEndpoints, 4);

    // Flip demo mode to drifted via API and re-probe
    await fetch(`${started.uiUrl}/api/demo/mode`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "drifted" }),
    });

    const driftedRes = await fetch(`${started.uiUrl}/api/drift/probe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ baseUrl: started.demoUrl, specText }),
    });
    const driftedJson = (await driftedRes.json()) as {
      summary: { breakingCount: number };
    };
    assert.ok(driftedJson.summary.breakingCount > 0);
  } finally {
    await started.closeAll();
  }
});
