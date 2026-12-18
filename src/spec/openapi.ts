import fs from "node:fs";
import type {
  EndpointTarget,
  HttpMethod,
  OpenApiSpec,
  OperationSpec,
  SchemaObject,
} from "../types.ts";

const SUPPORTED_METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];

/**
 * Lightweight YAML parser for standard indentation-based OpenAPI YAML files
 * (handles mappings, lists, quoted strings, numbers, booleans, inline arrays/objects).
 */
export function parseSimpleYaml(raw: string): unknown {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+#.*$/, ""))
    .filter((line) => line.trim().length > 0 && !line.trim().startsWith("#"));

  function parseScalar(val: string): unknown {
    const trimmed = val.trim();
    if (trimmed === "true") return true;
    if (trimmed === "false") return false;
    if (trimmed === "null" || trimmed === "~") return null;
    if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
    if (
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'"))
    ) {
      return trimmed.slice(1, -1);
    }
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      const inner = trimmed.slice(1, -1).trim();
      if (!inner) return [];
      return inner.split(",").map((item) => parseScalar(item));
    }
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      return JSON.parse(trimmed);
    }
    return trimmed;
  }

  function getIndent(line: string): number {
    return line.match(/^(\s*)/)?.[1].length ?? 0;
  }

  let idx = 0;

  function parseBlock(minIndent: number): unknown {
    if (idx >= lines.length) return {};
    const firstTrimmed = lines[idx].trim();
    if (firstTrimmed.startsWith("- ")) {
      return parseSequence(minIndent);
    }
    return parseMapping(minIndent);
  }

  function parseSequence(seqIndent: number): unknown[] {
    const arr: unknown[] = [];
    while (idx < lines.length) {
      const line = lines[idx];
      const indent = getIndent(line);
      if (indent < seqIndent) break;
      const trimmed = line.trim();
      if (!trimmed.startsWith("- ")) break;

      const afterDash = trimmed.slice(2).trim();
      idx++;

      if (!afterDash) {
        if (idx < lines.length && getIndent(lines[idx]) > indent) {
          arr.push(parseBlock(getIndent(lines[idx])));
        } else {
          arr.push(null);
        }
      } else if (afterDash.includes(":")) {
        const colonIdx = afterDash.indexOf(":");
        const key = afterDash.slice(0, colonIdx).trim().replace(/^["']|["']$/g, "");
        const rest = afterDash.slice(colonIdx + 1).trim();
        const itemObj: Record<string, unknown> = {};
        if (rest) {
          itemObj[key] = parseScalar(rest);
        } else if (idx < lines.length && getIndent(lines[idx]) > indent) {
          itemObj[key] = parseBlock(getIndent(lines[idx]));
        } else {
          itemObj[key] = {};
        }
        if (idx < lines.length && getIndent(lines[idx]) > indent) {
          const extra = parseMapping(getIndent(lines[idx]));
          Object.assign(itemObj, extra);
        }
        arr.push(itemObj);
      } else {
        arr.push(parseScalar(afterDash));
      }
    }
    return arr;
  }

  function parseMapping(mapIndent: number): Record<string, unknown> {
    const obj: Record<string, unknown> = {};
    while (idx < lines.length) {
      const line = lines[idx];
      const indent = getIndent(line);
      if (indent < mapIndent) break;
      const trimmed = line.trim();
      if (trimmed.startsWith("- ")) break;

      const colonIdx = trimmed.indexOf(":");
      if (colonIdx === -1) {
        idx++;
        continue;
      }
      const key = trimmed.slice(0, colonIdx).trim().replace(/^["']|["']$/g, "");
      const rest = trimmed.slice(colonIdx + 1).trim();
      idx++;

      if (rest) {
        obj[key] = parseScalar(rest);
      } else if (idx < lines.length && getIndent(lines[idx]) > indent) {
        obj[key] = parseBlock(getIndent(lines[idx]));
      } else {
        obj[key] = {};
      }
    }
    return obj;
  }

  return parseBlock(getIndent(lines[0] ?? ""));
}

export function parseOpenApiText(raw: string): OpenApiSpec {
  const trimmed = raw.trim();
  const parsed =
    trimmed.startsWith("{") || trimmed.startsWith("[")
      ? (JSON.parse(trimmed) as OpenApiSpec)
      : (parseSimpleYaml(trimmed) as OpenApiSpec);

  if (!parsed || typeof parsed !== "object" || !parsed.paths) {
    throw new Error("Invalid OpenAPI specification: missing 'paths' object");
  }
  return parsed;
}

export function loadOpenApiSpec(specPath: string): OpenApiSpec {
  const raw = fs.readFileSync(specPath, "utf8");
  return parseOpenApiText(raw);
}

export function resolveSchema(
  spec: OpenApiSpec,
  schema: SchemaObject | undefined,
  seenRefs = new Set<string>(),
): SchemaObject | undefined {
  if (!schema) return undefined;

  let current: SchemaObject = schema;
  if (schema.$ref) {
    const match = schema.$ref.match(/^#\/components\/schemas\/(.+)$/);
    if (!match) return schema;
    const refName = match[1];
    if (seenRefs.has(refName)) return schema;
    const target = spec.components?.schemas?.[refName];
    if (!target) return schema;
    const nextSeen = new Set(seenRefs);
    nextSeen.add(refName);
    current = resolveSchema(spec, target, nextSeen) ?? target;
  }

  if (current.allOf && current.allOf.length > 0) {
    const mergedProps: Record<string, SchemaObject> = {};
    const mergedRequired = new Set<string>(current.required ?? []);
    let resolvedType = current.type;

    for (const part of current.allOf) {
      const resolvedPart = resolveSchema(spec, part, seenRefs);
      if (!resolvedPart) continue;
      if (resolvedPart.type) resolvedType = resolvedPart.type;
      if (resolvedPart.properties) {
        Object.assign(mergedProps, resolvedPart.properties);
      }
      for (const req of resolvedPart.required ?? []) {
        mergedRequired.add(req);
      }
    }

    return {
      ...current,
      type: resolvedType ?? "object",
      properties: { ...mergedProps, ...(current.properties ?? {}) },
      required: [...mergedRequired],
    };
  }

  return current;
}

export function generateSampleValue(
  spec: OpenApiSpec,
  schema: SchemaObject | undefined,
  depth = 0,
): unknown {
  if (!schema || depth > 5) return "sample";
  const resolved = resolveSchema(spec, schema);
  if (!resolved) return "sample";

  if (resolved.example !== undefined) return resolved.example;
  if (resolved.default !== undefined) return resolved.default;
  if (resolved.enum && resolved.enum.length > 0) return resolved.enum[0];

  switch (resolved.type) {
    case "integer":
      return 1;
    case "number":
      return 19.99;
    case "boolean":
      return true;
    case "array":
      return [generateSampleValue(spec, resolved.items, depth + 1)];
    case "object": {
      const out: Record<string, unknown> = {};
      for (const [key, propSchema] of Object.entries(resolved.properties ?? {})) {
        out[key] = generateSampleValue(spec, propSchema, depth + 1);
      }
      return out;
    }
    case "string":
    default: {
      if (resolved.format === "email") return "user@example.com";
      if (resolved.format === "uuid") return "550e8400-e29b-41d4-a716-446655440000";
      if (resolved.format === "date-time") return "2026-01-01T00:00:00Z";
      if (resolved.format === "uri") return "https://example.com";
      return "sample";
    }
  }
}

export function extractEndpointTargets(spec: OpenApiSpec): EndpointTarget[] {
  const targets: EndpointTarget[] = [];

  for (const [pathTemplate, pathItem] of Object.entries(spec.paths)) {
    if (!pathItem) continue;
    for (const method of SUPPORTED_METHODS) {
      const op = pathItem[method.toLowerCase() as Lowercase<HttpMethod>];
      if (!op) continue;

      let resolvedPath = pathTemplate;
      const queryParams: string[] = [];

      for (const param of op.parameters ?? []) {
        const sample =
          param.example ?? generateSampleValue(spec, param.schema);
        if (param.in === "path") {
          resolvedPath = resolvedPath.replace(
            `{${param.name}}`,
            encodeURIComponent(String(sample)),
          );
        } else if (param.in === "query" && param.required) {
          queryParams.push(
            `${encodeURIComponent(param.name)}=${encodeURIComponent(String(sample))}`,
          );
        }
      }

      if (queryParams.length > 0) {
        resolvedPath += `?${queryParams.join("&")}`;
      }

      const jsonBodySchema = op.requestBody?.content?.["application/json"]?.schema;
      const requestBody = jsonBodySchema
        ? generateSampleValue(spec, jsonBodySchema)
        : undefined;

      const expectedStatuses = Object.keys(op.responses ?? {})
        .map((code) => Number(code))
        .filter((n) => Number.isInteger(n) && n >= 100 && n < 600);

      targets.push({
        method,
        pathTemplate,
        resolvedPath,
        operationId: op.operationId,
        summary: op.summary,
        requestBody,
        expectedStatuses: expectedStatuses.length > 0 ? expectedStatuses : [200],
        operation: op as OperationSpec,
      });
    }
  }

  return targets;
}
