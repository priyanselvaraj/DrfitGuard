import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { startDriftGuardServer } from "../src/api/server.ts";
import {
  AuthError,
  AuthStore,
  EXAMPLE_DEMO_ACCOUNT,
} from "../src/auth/store.ts";
import { probeEndpoints } from "../src/drift/detector.ts";
import { loadOpenApiSpec } from "../src/spec/openapi.ts";

const EXAMPLES_DIR = path.resolve(import.meta.dirname, "../examples");

test("AuthStore registers users, rejects duplicates, and verifies login tokens", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "driftguard-auth-"));
  const persistPath = path.join(tmpDir, "users.json");

  try {
    const store = new AuthStore({ persistPath, secret: "unit-test-secret" });

    // Built-in example account works out of the box
    const demoSession = store.login({
      email: EXAMPLE_DEMO_ACCOUNT.email,
      password: EXAMPLE_DEMO_ACCOUNT.password,
    });
    assert.equal(demoSession.user.email, EXAMPLE_DEMO_ACCOUNT.email);
    assert.equal(store.verifyToken(demoSession.token)?.email, EXAMPLE_DEMO_ACCOUNT.email);

    // Register a new user
    const reg = store.register({
      name: "Alex Rivera",
      email: "alex@driftguard.dev",
      password: "StrongPass#2026",
    });
    assert.equal(reg.user.role, "member");
    assert.equal(store.verifyToken(reg.token)?.name, "Alex Rivera");

    // Duplicate email throws 409
    assert.throws(
      () =>
        store.register({
          name: "Alex Clone",
          email: "alex@driftguard.dev",
          password: "StrongPass#2026",
        }),
      (err: unknown) => err instanceof AuthError && err.status === 409,
    );

    // Wrong password throws 401
    assert.throws(
      () =>
        store.login({
          email: "alex@driftguard.dev",
          password: "WrongPassword",
        }),
      (err: unknown) => err instanceof AuthError && err.status === 401,
    );

    // Persistence reload preserves newly registered user
    const reloaded = new AuthStore({ persistPath, secret: "unit-test-secret" });
    const relogin = reloaded.login({
      email: "alex@driftguard.dev",
      password: "StrongPass#2026",
    });
    assert.equal(relogin.user.email, "alex@driftguard.dev");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("Auth HTTP API and auth-openapi.json example work end-to-end", async () => {
  const started = await startDriftGuardServer(0);
  try {
    // Unauthenticated /api/auth/me returns 401
    const unauthRes = await fetch(`${started.uiUrl}/api/auth/me`);
    assert.equal(unauthRes.status, 401);

    // Register via HTTP
    const regRes = await fetch(`${started.uiUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Samira Patel",
        email: "samira@example.com",
        password: "Password#2026",
      }),
    });
    assert.equal(regRes.status, 201);
    const regJson = (await regRes.json()) as {
      token: string;
      user: { email: string };
    };
    assert.equal(regJson.user.email, "samira@example.com");

    // Verify Bearer token against /api/auth/me
    const meRes = await fetch(`${started.uiUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${regJson.token}` },
    });
    assert.equal(meRes.status, 200);
    const meJson = (await meRes.json()) as { user: { email: string } };
    assert.equal(meJson.user.email, "samira@example.com");

    // Login with built-in example account
    const loginRes = await fetch(`${started.uiUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: EXAMPLE_DEMO_ACCOUNT.email,
        password: EXAMPLE_DEMO_ACCOUNT.password,
      }),
    });
    assert.equal(loginRes.status, 200);

    // Probe examples/auth-openapi.json against clean and drifted Demo API
    const authSpec = loadOpenApiSpec(path.join(EXAMPLES_DIR, "auth-openapi.json"));
    const cleanProbe = await probeEndpoints(authSpec, started.demoUrl);
    assert.equal(cleanProbe.summary.totalEndpoints, 2);
    assert.equal(cleanProbe.summary.breakingCount, 0);

    await fetch(`${started.uiUrl}/api/demo/mode`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "drifted" }),
    });
    const driftedProbe = await probeEndpoints(authSpec, started.demoUrl);
    assert.ok(driftedProbe.summary.breakingCount >= 2);
  } finally {
    await started.closeAll();
  }
});
