import path from "node:path";
import { startDriftGuardServer } from "./api/server.ts";
import { createDemoApiServer, type DemoMode } from "./demo/mock-api.ts";
import { diffOpenApiSpecs, probeEndpoints } from "./drift/detector.ts";
import { runLoadTest } from "./load/runner.ts";
import { loadOpenApiSpec } from "./spec/openapi.ts";

function printHelp(): void {
  console.log(`DriftGuard — API Contract Drift & Load-Testing Suite

Usage:
  driftguard probe --spec <path> --url <baseUrl> [--json] [--fail-on-breaking] [--fail-on-warning]
  driftguard diff  --base <spec1> --head <spec2> [--json] [--fail-on-breaking]
  driftguard load  --spec <path> --url <baseUrl> [--concurrency 10] [--requests 200] [--no-validate] [--json]
  driftguard demo  [--port 4200] [--mode clean|drifted]
  driftguard serve [--port 4242]
`);
}

function getFlag(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

async function main(): Promise<void> {
  const rawArgs = process.argv.slice(2);
  const command = rawArgs[0];
  const args = rawArgs.slice(1);

  if (!command || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  if (command === "probe") {
    const specPath = getFlag(args, "--spec");
    const baseUrl = getFlag(args, "--url");
    if (!specPath || !baseUrl) {
      console.error("Usage: driftguard probe --spec <path> --url <baseUrl>");
      process.exitCode = 1;
      return;
    }

    const spec = loadOpenApiSpec(specPath);
    const report = await probeEndpoints(spec, baseUrl);
    if (args.includes("--json")) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(
        `DriftGuard Probe: ${report.specTitle} v${report.specVersion} -> ${report.targetBaseUrl}`,
      );
      console.log(
        `Endpoints: ${report.summary.totalEndpoints} | Passed: ${report.summary.passedEndpoints} | Breaking: ${report.summary.breakingCount} | Warnings: ${report.summary.warningCount}`,
      );
      for (const res of report.results) {
        const label = res.passed ? "PASS" : "FAIL";
        console.log(
          `  [${label}] ${res.method} ${res.resolvedPath} -> HTTP ${res.status ?? "ERR"} (${res.latencyMs}ms)`,
        );
        for (const issue of res.issues) {
          console.log(
            `     - (${issue.severity.toUpperCase()}) ${issue.jsonPath}: ${issue.message}`,
          );
        }
      }
    }

    if (args.includes("--fail-on-breaking") && report.summary.breakingCount > 0) {
      process.exitCode = 1;
    }
    if (args.includes("--fail-on-warning") && report.summary.warningCount > 0) {
      process.exitCode = 1;
    }
    return;
  }

  if (command === "diff") {
    const basePath = getFlag(args, "--base");
    const headPath = getFlag(args, "--head");
    if (!basePath || !headPath) {
      console.error("Usage: driftguard diff --base <spec1> --head <spec2>");
      process.exitCode = 1;
      return;
    }
    const baseSpec = loadOpenApiSpec(basePath);
    const headSpec = loadOpenApiSpec(headPath);
    const report = diffOpenApiSpecs(baseSpec, headSpec);

    if (args.includes("--json")) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(
        `Spec Diff: ${report.baseTitle} ${report.baseVersion} -> ${report.headVersion}`,
      );
      console.log(
        `Breaking: ${report.breakingCount} | Warnings: ${report.warningCount}`,
      );
      for (const issue of report.issues) {
        console.log(
          `  - [${issue.severity.toUpperCase()}] ${issue.method} ${issue.endpoint} (${issue.jsonPath}): ${issue.message}`,
        );
      }
    }

    if (args.includes("--fail-on-breaking") && report.breakingCount > 0) {
      process.exitCode = 1;
    }
    return;
  }

  if (command === "load") {
    const specPath = getFlag(args, "--spec");
    const baseUrl = getFlag(args, "--url");
    if (!specPath || !baseUrl) {
      console.error(
        "Usage: driftguard load --spec <path> --url <baseUrl> [--concurrency 10] [--requests 200]",
      );
      process.exitCode = 1;
      return;
    }
    const concurrency = Number(getFlag(args, "--concurrency") ?? "10");
    const totalRequests = Number(getFlag(args, "--requests") ?? "200");
    const validateContract = !args.includes("--no-validate");
    const spec = loadOpenApiSpec(specPath);

    const result = await runLoadTest(spec, {
      baseUrl,
      concurrency,
      totalRequests,
      validateContract,
    });

    if (args.includes("--json")) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(`DriftGuard Load Test -> ${result.config.baseUrl}`);
      console.log(
        `Requests: ${result.totalRequests} | Duration: ${result.durationMs}ms | RPS: ${result.rps} | Error Rate: ${result.errorRatePercent}% | Drift Violations: ${result.driftViolations}`,
      );
      console.log(
        `Latency (ms): min=${result.minMs} p50=${result.p50Ms} p90=${result.p90Ms} p95=${result.p95Ms} p99=${result.p99Ms} max=${result.maxMs}`,
      );
      for (const ep of result.endpoints) {
        console.log(
          `  - ${ep.endpoint}: reqs=${ep.requests}, rps=${ep.rps}, p50=${ep.p50Ms}ms, p95=${ep.p95Ms}ms, errors=${ep.errorCount}, drift=${ep.driftViolations}`,
        );
      }
    }
    return;
  }

  if (command === "demo") {
    const port = Number(getFlag(args, "--port") ?? "4200");
    const mode: DemoMode =
      getFlag(args, "--mode") === "drifted" ? "drifted" : "clean";
    const demo = createDemoApiServer(mode);
    demo.server.listen(port, "127.0.0.1", () => {
      console.log(
        `DriftGuard Demo API (${mode}) listening at http://127.0.0.1:${port}`,
      );
    });
    return;
  }

  if (command === "serve") {
    const port = Number(getFlag(args, "--port") ?? "4242");
    const usersFilePath = path.resolve(
      import.meta.dirname,
      "../data/users.json",
    );
    const started = await startDriftGuardServer(port, { usersFilePath });
    console.log(`DriftGuard Web Console: ${started.uiUrl}`);
    console.log(`Built-in Demo API:      ${started.demoUrl}`);
    console.log(
      `Example Demo Account:   demo@driftguard.dev / DriftGuard#2026`,
    );
    return;
  }

  console.error(`Unknown command: ${command}`);
  printHelp();
  process.exitCode = 1;
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
