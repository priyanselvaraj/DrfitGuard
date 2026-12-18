import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { createDemoApiServer } from "../src/demo/mock-api.ts";
import {
  diffOpenApiSpecs,
  probeEndpoints,
  validateValueAgainstSchema,
} from "../src/drift/detector.ts";
import { loadOpenApiSpec, parseOpenApiText } from "../src/spec/openapi.ts";

const EXAMPLES_DIR = path.resolve(import.meta.dirname, "../examples");

test("parseOpenApiText parses YAML OpenAPI specs and resolves $ref", () => {
  const yaml = `
openapi: 3.0.3
info:
  title: Sample YAML API
  version: 1.0.0
paths:
  /items:
    get:
      summary: List items
      responses:
        "200":
          description: OK
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Item"
components:
  schemas:
    Item:
      type: object
      required: [id, price]
      properties:
        id:
          type: string
        price:
          type: integer
`;
  const spec = parseOpenApiText(yaml);
  const issues = validateValueAgainstSchema(
    spec,
    { id: "it_1", price: "free" },
    { $ref: "#/components/schemas/Item" },
    { endpoint: "/items", method: "GET", jsonPath: "$" },
  );
  assert.equal(issues.length, 1);
  assert.equal(issues[0].severity, "breaking");
  assert.equal(issues[0].category, "type_mismatch");
  assert.equal(issues[0].jsonPath, "$.price");
});

test("probeEndpoints passes on clean demo server and catches drift on drifted server", async () => {
  const spec = loadOpenApiSpec(path.join(EXAMPLES_DIR, "orders-openapi.json"));
  const demo = createDemoApiServer("clean");

  await new Promise<void>((resolve) => {
    demo.server.listen(0, "127.0.0.1", () => resolve());
  });

  try {
    const addr = demo.server.address();
    assert.ok(addr && typeof addr === "object");
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const cleanReport = await probeEndpoints(spec, baseUrl);
    assert.equal(cleanReport.summary.totalEndpoints, 4);
    assert.equal(cleanReport.summary.passedEndpoints, 4);
    assert.equal(cleanReport.summary.breakingCount, 0);

    demo.setMode("drifted");
    const driftedReport = await probeEndpoints(spec, baseUrl);
    assert.ok(driftedReport.summary.breakingCount >= 3);
    assert.ok(driftedReport.summary.warningCount >= 1);

    const allIssues = driftedReport.results.flatMap((r) => r.issues);
    assert.ok(
      allIssues.some((i) => i.category === "type_mismatch" && i.jsonPath.includes("totalCents")),
    );
    assert.ok(
      allIssues.some((i) => i.category === "missing_required_field" && i.jsonPath.includes("currency")),
    );
    assert.ok(
      allIssues.some((i) => i.category === "unexpected_field" && i.jsonPath.includes("internalDebugNode")),
    );
  } finally {
    await new Promise<void>((resolve) => demo.server.close(() => resolve()));
  }
});

test("diffOpenApiSpecs flags removed endpoints, new required fields, and type changes", () => {
  const v1 = loadOpenApiSpec(path.join(EXAMPLES_DIR, "orders-openapi.json"));
  const v2 = loadOpenApiSpec(path.join(EXAMPLES_DIR, "orders-openapi-v2.json"));
  const diff = diffOpenApiSpecs(v1, v2);

  assert.ok(diff.breakingCount >= 3);
  assert.ok(
    diff.issues.some(
      (i) => i.category === "endpoint_removed" && i.endpoint === "/orders/{id}",
    ),
  );
  assert.ok(
    diff.issues.some(
      (i) => i.category === "new_required_input" && i.jsonPath === "$request.idempotencyKey",
    ),
  );
  assert.ok(
    diff.issues.some(
      (i) => i.category === "type_mismatch" && i.jsonPath.includes("totalCents"),
    ),
  );
});
