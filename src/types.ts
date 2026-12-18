export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type DriftSeverity = "breaking" | "warning" | "info";

export interface SchemaObject {
  type?: string;
  format?: string;
  enum?: unknown[];
  required?: string[];
  properties?: Record<string, SchemaObject>;
  items?: SchemaObject;
  additionalProperties?: boolean | SchemaObject;
  nullable?: boolean;
  example?: unknown;
  default?: unknown;
  allOf?: SchemaObject[];
  $ref?: string;
}

export interface ParameterSpec {
  name: string;
  in: "path" | "query" | "header";
  required?: boolean;
  schema?: SchemaObject;
  example?: unknown;
}

export interface ResponseSpec {
  description?: string;
  content?: Record<string, { schema?: SchemaObject }>;
}

export interface OperationSpec {
  operationId?: string;
  summary?: string;
  parameters?: ParameterSpec[];
  requestBody?: {
    required?: boolean;
    content?: Record<string, { schema?: SchemaObject }>;
  };
  responses: Record<string, ResponseSpec>;
}

export interface OpenApiSpec {
  openapi: string;
  info: {
    title: string;
    version: string;
  };
  paths: Record<string, Partial<Record<Lowercase<HttpMethod>, OperationSpec>>>;
  components?: {
    schemas?: Record<string, SchemaObject>;
  };
}

export interface EndpointTarget {
  method: HttpMethod;
  pathTemplate: string;
  resolvedPath: string;
  operationId?: string;
  summary?: string;
  requestBody?: unknown;
  expectedStatuses: number[];
  operation: OperationSpec;
}

export interface DriftIssue {
  endpoint: string;
  method: HttpMethod;
  severity: DriftSeverity;
  category:
    | "status_mismatch"
    | "missing_required_field"
    | "type_mismatch"
    | "enum_violation"
    | "format_mismatch"
    | "unexpected_field"
    | "content_type_mismatch"
    | "endpoint_removed"
    | "new_required_input"
    | "network_error";
  jsonPath: string;
  expected: string;
  actual: string;
  message: string;
}

export interface EndpointProbeResult {
  method: HttpMethod;
  pathTemplate: string;
  resolvedPath: string;
  status: number | null;
  latencyMs: number;
  passed: boolean;
  issues: DriftIssue[];
  sampleBody?: unknown;
}

export interface DriftSummary {
  totalEndpoints: number;
  passedEndpoints: number;
  failedEndpoints: number;
  breakingCount: number;
  warningCount: number;
  infoCount: number;
}

export interface DriftReport {
  specTitle: string;
  specVersion: string;
  targetBaseUrl: string;
  checkedAt: string;
  summary: DriftSummary;
  results: EndpointProbeResult[];
}

export interface SpecDiffReport {
  baseTitle: string;
  baseVersion: string;
  headTitle: string;
  headVersion: string;
  breakingCount: number;
  warningCount: number;
  issues: DriftIssue[];
}

export interface LoadTestConfig {
  baseUrl: string;
  concurrency: number;
  totalRequests: number;
  timeoutMs?: number;
  validateContract?: boolean;
}

export interface LatencyHistogramBucket {
  label: string;
  minMs: number;
  maxMs: number;
  count: number;
}

export interface EndpointLoadStats {
  endpoint: string;
  requests: number;
  successCount: number;
  errorCount: number;
  driftViolations: number;
  rps: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  meanMs: number;
  minMs: number;
  maxMs: number;
}

export interface LoadTestResult {
  startedAt: string;
  durationMs: number;
  config: LoadTestConfig;
  totalRequests: number;
  successCount: number;
  errorCount: number;
  driftViolations: number;
  rps: number;
  errorRatePercent: number;
  p50Ms: number;
  p90Ms: number;
  p95Ms: number;
  p99Ms: number;
  meanMs: number;
  minMs: number;
  maxMs: number;
  statusCounts: Record<string, number>;
  histogram: LatencyHistogramBucket[];
  endpoints: EndpointLoadStats[];
}
