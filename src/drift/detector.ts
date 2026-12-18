import {
  extractEndpointTargets,
  resolveSchema,
} from "../spec/openapi.ts";
import type {
  DriftIssue,
  DriftReport,
  EndpointProbeResult,
  HttpMethod,
  OpenApiSpec,
  SchemaObject,
  SpecDiffReport,
} from "../types.ts";

function actualJsonType(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function matchesFormat(value: string, format: string): boolean {
  switch (format) {
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    case "uuid":
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
      );
    case "date-time":
      return !Number.isNaN(Date.parse(value)) && value.includes("T");
    case "uri":
      return /^https?:\/\/.+/i.test(value);
    default:
      return true;
  }
}

export function validateValueAgainstSchema(
  spec: OpenApiSpec,
  value: unknown,
  rawSchema: SchemaObject | undefined,
  context: {
    endpoint: string;
    method: HttpMethod;
    jsonPath: string;
    checkAdditionalProperties?: boolean;
  },
): DriftIssue[] {
  const schema = resolveSchema(spec, rawSchema);
  if (!schema) return [];

  const issues: DriftIssue[] = [];
  const { endpoint, method, jsonPath } = context;

  if (value === null) {
    if (schema.nullable) return [];
    issues.push({
      endpoint,
      method,
      severity: "breaking",
      category: "type_mismatch",
      jsonPath,
      expected: schema.type ?? "non-null",
      actual: "null",
      message: `Expected ${schema.type ?? "non-null"} at ${jsonPath}, got null`,
    });
    return issues;
  }

  if (schema.enum && schema.enum.length > 0) {
    const matched = schema.enum.some((item) => item === value);
    if (!matched) {
      issues.push({
        endpoint,
        method,
        severity: "breaking",
        category: "enum_violation",
        jsonPath,
        expected: `one of [${schema.enum.join(", ")}]`,
        actual: String(value),
        message: `Value "${String(value)}" at ${jsonPath} is not in enum [${schema.enum.join(", ")}]`,
      });
    }
  }

  if (schema.type === "integer") {
    if (typeof value !== "number" || !Number.isInteger(value)) {
      issues.push({
        endpoint,
        method,
        severity: "breaking",
        category: "type_mismatch",
        jsonPath,
        expected: "integer",
        actual: actualJsonType(value),
        message: `Expected integer at ${jsonPath}, got ${actualJsonType(value)} (${String(value)})`,
      });
      return issues;
    }
  } else if (schema.type === "number") {
    if (typeof value !== "number" || Number.isNaN(value)) {
      issues.push({
        endpoint,
        method,
        severity: "breaking",
        category: "type_mismatch",
        jsonPath,
        expected: "number",
        actual: actualJsonType(value),
        message: `Expected number at ${jsonPath}, got ${actualJsonType(value)}`,
      });
      return issues;
    }
  } else if (schema.type === "string") {
    if (typeof value !== "string") {
      issues.push({
        endpoint,
        method,
        severity: "breaking",
        category: "type_mismatch",
        jsonPath,
        expected: "string",
        actual: actualJsonType(value),
        message: `Expected string at ${jsonPath}, got ${actualJsonType(value)}`,
      });
      return issues;
    }
    if (schema.format && !matchesFormat(value, schema.format)) {
      issues.push({
        endpoint,
        method,
        severity: "warning",
        category: "format_mismatch",
        jsonPath,
        expected: `string(${schema.format})`,
        actual: value,
        message: `String at ${jsonPath} does not match format "${schema.format}"`,
      });
    }
  } else if (schema.type === "boolean") {
    if (typeof value !== "boolean") {
      issues.push({
        endpoint,
        method,
        severity: "breaking",
        category: "type_mismatch",
        jsonPath,
        expected: "boolean",
        actual: actualJsonType(value),
        message: `Expected boolean at ${jsonPath}, got ${actualJsonType(value)}`,
      });
      return issues;
    }
  } else if (schema.type === "array") {
    if (!Array.isArray(value)) {
      issues.push({
        endpoint,
        method,
        severity: "breaking",
        category: "type_mismatch",
        jsonPath,
        expected: "array",
        actual: actualJsonType(value),
        message: `Expected array at ${jsonPath}, got ${actualJsonType(value)}`,
      });
      return issues;
    }
    if (schema.items) {
      value.slice(0, 10).forEach((item, idx) => {
        issues.push(
          ...validateValueAgainstSchema(spec, item, schema.items, {
            ...context,
            jsonPath: `${jsonPath}[${idx}]`,
          }),
        );
      });
    }
  } else if (schema.type === "object" || schema.properties) {
    if (typeof value !== "object" || Array.isArray(value)) {
      issues.push({
        endpoint,
        method,
        severity: "breaking",
        category: "type_mismatch",
        jsonPath,
        expected: "object",
        actual: actualJsonType(value),
        message: `Expected object at ${jsonPath}, got ${actualJsonType(value)}`,
      });
      return issues;
    }

    const record = value as Record<string, unknown>;
    const props = schema.properties ?? {};

    for (const reqKey of schema.required ?? []) {
      if (!(reqKey in record) || record[reqKey] === undefined) {
        issues.push({
          endpoint,
          method,
          severity: "breaking",
          category: "missing_required_field",
          jsonPath: `${jsonPath}.${reqKey}`,
          expected: "required property",
          actual: "missing",
          message: `Missing required property "${reqKey}" at ${jsonPath}`,
        });
      }
    }

    for (const [key, propSchema] of Object.entries(props)) {
      if (key in record && record[key] !== undefined) {
        issues.push(
          ...validateValueAgainstSchema(spec, record[key], propSchema, {
            ...context,
            jsonPath: `${jsonPath}.${key}`,
          }),
        );
      }
    }

    const flagUnexpected =
      context.checkAdditionalProperties ?? schema.additionalProperties === false;
    if (flagUnexpected || Object.keys(props).length > 0) {
      for (const actualKey of Object.keys(record)) {
        if (!(actualKey in props)) {
          issues.push({
            endpoint,
            method,
            severity: schema.additionalProperties === false ? "breaking" : "warning",
            category: "unexpected_field",
            jsonPath: `${jsonPath}.${actualKey}`,
            expected: "documented schema properties only",
            actual: `${actualKey}: ${actualJsonType(record[actualKey])}`,
            message: `Undocumented field "${actualKey}" returned at ${jsonPath}`,
          });
        }
      }
    }
  }

  return issues;
}

export async function probeEndpoints(
  spec: OpenApiSpec,
  baseUrl: string,
  options: { timeoutMs?: number } = {},
): Promise<DriftReport> {
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const targets = extractEndpointTargets(spec);
  const timeoutMs = options.timeoutMs ?? 5000;
  const results: EndpointProbeResult[] = [];

  for (const target of targets) {
    const url = `${normalizedBase}${target.resolvedPath}`;
    const issues: DriftIssue[] = [];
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
      const latencyMs = Number((performance.now() - start).toFixed(2));
      const statusStr = String(res.status);
      const matchedResponse =
        target.operation.responses[statusStr] ??
        target.operation.responses["default"];

      if (!matchedResponse) {
        issues.push({
          endpoint: target.pathTemplate,
          method: target.method,
          severity: "breaking",
          category: "status_mismatch",
          jsonPath: "$status",
          expected: target.expectedStatuses.join(" | "),
          actual: statusStr,
          message: `Undocumented status ${statusStr} from ${target.method} ${target.pathTemplate}`,
        });
      }

      const rawText = await res.text();
      let parsedBody: unknown = rawText;
      const contentType = res.headers.get("content-type") ?? "";
      const schema = matchedResponse?.content?.["application/json"]?.schema;

      if (schema) {
        if (!contentType.includes("application/json")) {
          issues.push({
            endpoint: target.pathTemplate,
            method: target.method,
            severity: "breaking",
            category: "content_type_mismatch",
            jsonPath: "$headers.content-type",
            expected: "application/json",
            actual: contentType || "none",
            message: `Expected application/json response, got "${contentType || "none"}"`,
          });
        }
        try {
          parsedBody = JSON.parse(rawText);
          issues.push(
            ...validateValueAgainstSchema(spec, parsedBody, schema, {
              endpoint: target.pathTemplate,
              method: target.method,
              jsonPath: "$",
            }),
          );
        } catch {
          issues.push({
            endpoint: target.pathTemplate,
            method: target.method,
            severity: "breaking",
            category: "type_mismatch",
            jsonPath: "$",
            expected: "valid JSON body",
            actual: rawText.slice(0, 80),
            message: `Response body is not valid JSON`,
          });
        }
      }

      const hasBreaking = issues.some((i) => i.severity === "breaking");
      results.push({
        method: target.method,
        pathTemplate: target.pathTemplate,
        resolvedPath: target.resolvedPath,
        status: res.status,
        latencyMs,
        passed: !hasBreaking,
        issues,
        sampleBody: parsedBody,
      });
    } catch (error) {
      const latencyMs = Number((performance.now() - start).toFixed(2));
      const message = error instanceof Error ? error.message : "Network error";
      issues.push({
        endpoint: target.pathTemplate,
        method: target.method,
        severity: "breaking",
        category: "network_error",
        jsonPath: "$",
        expected: "reachable HTTP endpoint",
        actual: message,
        message: `Failed to reach ${target.method} ${url}: ${message}`,
      });
      results.push({
        method: target.method,
        pathTemplate: target.pathTemplate,
        resolvedPath: target.resolvedPath,
        status: null,
        latencyMs,
        passed: false,
        issues,
      });
    }
  }

  let breakingCount = 0;
  let warningCount = 0;
  let infoCount = 0;
  let passedEndpoints = 0;

  for (const r of results) {
    if (r.passed) passedEndpoints++;
    for (const issue of r.issues) {
      if (issue.severity === "breaking") breakingCount++;
      else if (issue.severity === "warning") warningCount++;
      else infoCount++;
    }
  }

  return {
    specTitle: spec.info?.title ?? "Untitled API",
    specVersion: spec.info?.version ?? "0.0.0",
    targetBaseUrl: normalizedBase,
    checkedAt: new Date().toISOString(),
    summary: {
      totalEndpoints: results.length,
      passedEndpoints,
      failedEndpoints: results.length - passedEndpoints,
      breakingCount,
      warningCount,
      infoCount,
    },
    results,
  };
}

function diffSchemasBreaking(
  baseSpec: OpenApiSpec,
  headSpec: OpenApiSpec,
  baseSchemaRaw: SchemaObject | undefined,
  headSchemaRaw: SchemaObject | undefined,
  ctx: { endpoint: string; method: HttpMethod; jsonPath: string },
  issues: DriftIssue[],
): void {
  const baseSchema = resolveSchema(baseSpec, baseSchemaRaw);
  const headSchema = resolveSchema(headSpec, headSchemaRaw);
  if (!baseSchema || !headSchema) return;

  if (baseSchema.type && headSchema.type && baseSchema.type !== headSchema.type) {
    issues.push({
      endpoint: ctx.endpoint,
      method: ctx.method,
      severity: "breaking",
      category: "type_mismatch",
      jsonPath: ctx.jsonPath,
      expected: baseSchema.type,
      actual: headSchema.type,
      message: `Response type changed from ${baseSchema.type} to ${headSchema.type} at ${ctx.jsonPath}`,
    });
    return;
  }

  const baseProps = baseSchema.properties ?? {};
  const headProps = headSchema.properties ?? {};

  for (const [key, baseProp] of Object.entries(baseProps)) {
    if (!(key in headProps)) {
      issues.push({
        endpoint: ctx.endpoint,
        method: ctx.method,
        severity: "breaking",
        category: "missing_required_field",
        jsonPath: `${ctx.jsonPath}.${key}`,
        expected: `property ${key}`,
        actual: "removed",
        message: `Response property "${key}" was removed in candidate spec`,
      });
    } else {
      diffSchemasBreaking(
        baseSpec,
        headSpec,
        baseProp,
        headProps[key],
        { ...ctx, jsonPath: `${ctx.jsonPath}.${key}` },
        issues,
      );
    }
  }

  if (baseSchema.items && headSchema.items) {
    diffSchemasBreaking(
      baseSpec,
      headSpec,
      baseSchema.items,
      headSchema.items,
      { ...ctx, jsonPath: `${ctx.jsonPath}[]` },
      issues,
    );
  }
}

export function diffOpenApiSpecs(
  baseSpec: OpenApiSpec,
  headSpec: OpenApiSpec,
): SpecDiffReport {
  const baseTargets = extractEndpointTargets(baseSpec);
  const headMap = new Map(
    extractEndpointTargets(headSpec).map((t) => [
      `${t.method} ${t.pathTemplate}`,
      t,
    ]),
  );

  const issues: DriftIssue[] = [];

  for (const base of baseTargets) {
    const key = `${base.method} ${base.pathTemplate}`;
    const head = headMap.get(key);
    if (!head) {
      issues.push({
        endpoint: base.pathTemplate,
        method: base.method,
        severity: "breaking",
        category: "endpoint_removed",
        jsonPath: "$path",
        expected: key,
        actual: "removed",
        message: `Endpoint ${key} present in baseline spec was removed`,
      });
      continue;
    }

    // Check newly required request fields
    const baseReqSchema = resolveSchema(
      baseSpec,
      base.operation.requestBody?.content?.["application/json"]?.schema,
    );
    const headReqSchema = resolveSchema(
      headSpec,
      head.operation.requestBody?.content?.["application/json"]?.schema,
    );
    if (headReqSchema) {
      const baseRequired = new Set(baseReqSchema?.required ?? []);
      for (const reqField of headReqSchema.required ?? []) {
        if (!baseRequired.has(reqField)) {
          issues.push({
            endpoint: base.pathTemplate,
            method: base.method,
            severity: "breaking",
            category: "new_required_input",
            jsonPath: `$request.${reqField}`,
            expected: "optional or absent",
            actual: "required",
            message: `Request field "${reqField}" became newly required on ${key}`,
          });
        }
      }
    }

    // Compare 200/201 response schemas
    const successCode =
      Object.keys(base.operation.responses).find((c) => c.startsWith("2")) ??
      "200";
    const baseResSchema =
      base.operation.responses[successCode]?.content?.["application/json"]?.schema;
    const headResSchema =
      head.operation.responses[successCode]?.content?.["application/json"]?.schema;

    if (baseResSchema && !headResSchema) {
      issues.push({
        endpoint: base.pathTemplate,
        method: base.method,
        severity: "warning",
        category: "status_mismatch",
        jsonPath: `$responses.${successCode}`,
        expected: `${successCode} JSON schema`,
        actual: "missing",
        message: `Success response schema (${successCode}) removed for ${key}`,
      });
    } else {
      diffSchemasBreaking(
        baseSpec,
        headSpec,
        baseResSchema,
        headResSchema,
        { endpoint: base.pathTemplate, method: base.method, jsonPath: "$" },
        issues,
      );
    }
  }

  return {
    baseTitle: baseSpec.info?.title ?? "Baseline",
    baseVersion: baseSpec.info?.version ?? "1.0.0",
    headTitle: headSpec.info?.title ?? "Candidate",
    headVersion: headSpec.info?.version ?? "2.0.0",
    breakingCount: issues.filter((i) => i.severity === "breaking").length,
    warningCount: issues.filter((i) => i.severity === "warning").length,
    issues,
  };
}
