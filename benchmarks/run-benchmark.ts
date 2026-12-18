import path from "node:path";
import { createDemoApiServer } from "../src/demo/mock-api.ts";
import { diffOpenApiSpecs, probeEndpoints } from "../src/drift/detector.ts";
import { runLoadTest } from "../src/load/runner.ts";
import { loadOpenApiSpec } from "../src/spec/openapi.ts";

async function runBenchmark(): Promise<void> {
  const examplesDir = path.resolve(import.meta.dirname, "../examples");
  const v1 = loadOpenApiSpec(path.join(examplesDir, "orders-openapi.json"));
  const v2 = loadOpenApiSpec(path.join(examplesDir, "orders-openapi-v2.json"));

  const diffStart = performance.now();
  const diff = diffOpenApiSpecs(v1, v2);
  const diffMs = performance.now() - diffStart;

  const demo = createDemoApiServer("clean");
  await new Promise<void>((resolve) => {
    demo.server.listen(0, "127.0.0.1", () => resolve());
  });

  try {
    const addr = demo.server.address();
    if (!addr || typeof addr !== "object") throw new Error("No demo port");
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const probeStart = performance.now();
    const cleanProbe = await probeEndpoints(v1, baseUrl);
    const probeMs = performance.now() - probeStart;

    demo.setMode("drifted");
    const driftProbe = await probeEndpoints(v1, baseUrl);

    demo.setMode("clean");
    const loadResult = await runLoadTest(v1, {
      baseUrl,
      concurrency: 16,
      totalRequests: 300,
      validateContract: true,
    });

    console.log("=== DriftGuard Benchmark ===");
    console.log(
      `Spec-to-spec diff latency: ${diffMs.toFixed(2)} ms (breaking=${diff.breakingCount})`,
    );
    console.log(
      `Live contract probe (4 endpoints): ${probeMs.toFixed(2)} ms (clean breaking=${cleanProbe.summary.breakingCount}, drifted breaking=${driftProbe.summary.breakingCount})`,
    );
    console.log(
      `Load + Contract Validation (300 reqs, c=16): ${loadResult.rps} req/s | p50=${loadResult.p50Ms}ms | p95=${loadResult.p95Ms}ms | p99=${loadResult.p99Ms}ms | errors=${loadResult.errorRatePercent}%`,
    );
  } finally {
    await new Promise<void>((resolve) => demo.server.close(() => resolve()));
  }
}

runBenchmark();
