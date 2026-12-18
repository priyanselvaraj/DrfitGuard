import { validateValueAgainstSchema } from "../drift/detector.ts";
import { extractEndpointTargets } from "../spec/openapi.ts";
import type {
  EndpointLoadStats,
  EndpointTarget,
  LatencyHistogramBucket,
  LoadTestConfig,
  LoadTestResult,
  OpenApiSpec,
} from "../types.ts";

export function percentile(sortedValues: number[], p: number): number {
  if (sortedValues.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sortedValues.length) - 1;
  const clamped = Math.max(0, Math.min(sortedValues.length - 1, idx));
  return Number(sortedValues[clamped].toFixed(2));
}

function buildHistogram(latencies: number[]): LatencyHistogramBucket[] {
  const ranges: Array<[string, number, number]> = [
    ["0-5ms", 0, 5],
    ["5-15ms", 5, 15],
    ["15-50ms", 15, 50],
    ["50-150ms", 50, 150],
    ["150-500ms", 150, 500],
    ["500ms+", 500, Number.POSITIVE_INFINITY],
  ];

  const buckets: LatencyHistogramBucket[] = ranges.map(([label, minMs, maxMs]) => ({
    label,
    minMs,
    maxMs: Number.isFinite(maxMs) ? maxMs : -1,
    count: 0,
  }));

  for (const lat of latencies) {
    const idx = ranges.findIndex(([, min, max]) => lat >= min && lat < max);
    if (idx !== -1) buckets[idx].count++;
  }
  return buckets;
}

function summarizeLatencies(latencies: number[]): {
  p50Ms: number;
  p90Ms: number;
  p95Ms: number;
  p99Ms: number;
  meanMs: number;
  minMs: number;
  maxMs: number;
} {
  if (latencies.length === 0) {
    return {
      p50Ms: 0,
      p90Ms: 0,
      p95Ms: 0,
      p99Ms: 0,
      meanMs: 0,
      minMs: 0,
      maxMs: 0,
    };
  }
  const sorted = [...latencies].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    p50Ms: percentile(sorted, 50),
    p90Ms: percentile(sorted, 90),
    p95Ms: percentile(sorted, 95),
    p99Ms: percentile(sorted, 99),
    meanMs: Number((sum / sorted.length).toFixed(2)),
    minMs: Number(sorted[0].toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
  };
}

interface SampleRecord {
  endpointKey: string;
  latencyMs: number;
  statusKey: string;
  ok: boolean;
  driftViolations: number;
}

export async function runLoadTest(
  spec: OpenApiSpec,
  config: LoadTestConfig,
): Promise<LoadTestResult> {
  const targets = extractEndpointTargets(spec);
  if (targets.length === 0) {
    throw new Error("OpenAPI spec contains no testable endpoints");
  }

  const normalizedBase = config.baseUrl.replace(/\/+$/, "");
  const concurrency = Math.max(1, Math.min(100, Math.floor(config.concurrency)));
  const totalRequests = Math.max(
    1,
    Math.min(5000, Math.floor(config.totalRequests)),
  );
  const timeoutMs = config.timeoutMs ?? 5000;
  const validateContract = config.validateContract ?? true;

  let nextIdx = 0;
  const records: SampleRecord[] = [];
  const startedAt = new Date().toISOString();
  const suiteStart = performance.now();

  async function executeOne(target: EndpointTarget): Promise<SampleRecord> {
    const endpointKey = `${target.method} ${target.pathTemplate}`;
    const url = `${normalizedBase}${target.resolvedPath}`;
    const start = performance.now();

    try {
      const headers: Record<string, string> = { Accept: "application/json" };
      let body: string | undefined;
      if (target.requestBody !== undefined) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(target.requestBody);
      }

      const res = await fetch(url, {
        method: target.method,
        headers,
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
      const rawText = await res.text();
      const latencyMs = performance.now() - start;
      const statusStr = String(res.status);

      let driftViolations = 0;
      const expected =
        target.operation.responses[statusStr] ??
        target.operation.responses["default"];

      if (validateContract) {
        if (!expected) {
          driftViolations++;
        } else {
          const schema = expected.content?.["application/json"]?.schema;
          if (schema) {
            try {
              const parsed = JSON.parse(rawText);
              const issues = validateValueAgainstSchema(spec, parsed, schema, {
                endpoint: target.pathTemplate,
                method: target.method,
                jsonPath: "$",
              });
              driftViolations += issues.filter(
                (i) => i.severity === "breaking",
              ).length;
            } catch {
              driftViolations++;
            }
          }
        }
      }

      const ok = res.status >= 200 && res.status < 400;
      return {
        endpointKey,
        latencyMs,
        statusKey: statusStr,
        ok,
        driftViolations,
      };
    } catch {
      return {
        endpointKey,
        latencyMs: performance.now() - start,
        statusKey: "NETWORK_ERR",
        ok: false,
        driftViolations: validateContract ? 1 : 0,
      };
    }
  }

  async function worker(): Promise<void> {
    while (true) {
      const myIdx = nextIdx++;
      if (myIdx >= totalRequests) break;
      const target = targets[myIdx % targets.length];
      const rec = await executeOne(target);
      records.push(rec);
    }
  }

  const workerCount = Math.min(concurrency, totalRequests);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  const durationMs = Number(Math.max(1, performance.now() - suiteStart).toFixed(2));
  const durationSec = durationMs / 1000;

  const allLatencies = records.map((r) => r.latencyMs);
  const summary = summarizeLatencies(allLatencies);
  const statusCounts: Record<string, number> = {};
  const byEndpoint = new Map<string, SampleRecord[]>();

  let successCount = 0;
  let errorCount = 0;
  let driftViolations = 0;

  for (const rec of records) {
    if (rec.ok) successCount++;
    else errorCount++;
    driftViolations += rec.driftViolations;
    statusCounts[rec.statusKey] = (statusCounts[rec.statusKey] ?? 0) + 1;

    const list = byEndpoint.get(rec.endpointKey) ?? [];
    list.push(rec);
    byEndpoint.set(rec.endpointKey, list);
  }

  const endpoints: EndpointLoadStats[] = [...byEndpoint.entries()]
    .map(([endpoint, recs]) => {
      const epStats = summarizeLatencies(recs.map((r) => r.latencyMs));
      const epSuccess = recs.filter((r) => r.ok).length;
      return {
        endpoint,
        requests: recs.length,
        successCount: epSuccess,
        errorCount: recs.length - epSuccess,
        driftViolations: recs.reduce((s, r) => s + r.driftViolations, 0),
        rps: Number((recs.length / durationSec).toFixed(2)),
        p50Ms: epStats.p50Ms,
        p95Ms: epStats.p95Ms,
        p99Ms: epStats.p99Ms,
        meanMs: epStats.meanMs,
        minMs: epStats.minMs,
        maxMs: epStats.maxMs,
      };
    })
    .sort((a, b) => a.endpoint.localeCompare(b.endpoint));

  return {
    startedAt,
    durationMs,
    config: { ...config, concurrency, totalRequests, timeoutMs, validateContract },
    totalRequests: records.length,
    successCount,
    errorCount,
    driftViolations,
    rps: Number((records.length / durationSec).toFixed(2)),
    errorRatePercent: Number(((errorCount / records.length) * 100).toFixed(2)),
    ...summary,
    statusCounts,
    histogram: buildHistogram(allLatencies),
    endpoints,
  };
}
