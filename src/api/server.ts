import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import {
  AuthError,
  AuthStore,
  EXAMPLE_DEMO_ACCOUNT,
  SESSION_COOKIE_NAME,
} from "../auth/store.ts";
import { createDemoApiServer, type DemoMode } from "../demo/mock-api.ts";
import { diffOpenApiSpecs, probeEndpoints } from "../drift/detector.ts";
import { runLoadTest } from "../load/runner.ts";
import { parseOpenApiText } from "../spec/openapi.ts";
import { getDashboardHtml } from "../ui/dashboard.ts";

function sendJson(
  res: http.ServerResponse,
  status: number,
  payload: unknown,
): void {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(JSON.stringify(payload));
}

async function readJsonBody(
  req: http.IncomingMessage,
): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 2 * 1024 * 1024) {
      throw new Error("Request body exceeds 2 MB limit");
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function loadExampleSpec(filename: string): unknown {
  const specPath = path.resolve(import.meta.dirname, "../../examples", filename);
  return JSON.parse(fs.readFileSync(specPath, "utf8"));
}

function setSessionCookie(res: http.ServerResponse, token: string): void {
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=86400`,
  );
}

function clearSessionCookie(res: http.ServerResponse): void {
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`,
  );
}

export interface DriftGuardServerOptions {
  demoPort?: number;
  initialDemoMode?: DemoMode;
  usersFilePath?: string;
}

export async function startDriftGuardServer(
  port = 4242,
  options: DriftGuardServerOptions = {},
): Promise<{
  server: http.Server;
  demoServer: http.Server;
  uiUrl: string;
  demoUrl: string;
  closeAll: () => Promise<void>;
}> {
  const auth = new AuthStore({ persistPath: options.usersFilePath });
  const demo = createDemoApiServer(options.initialDemoMode ?? "clean");
  const demoPort = options.demoPort ?? 0;

  await new Promise<void>((resolve) => {
    demo.server.listen(demoPort, "127.0.0.1", () => resolve());
  });
  const demoAddr = demo.server.address();
  const actualDemoPort =
    demoAddr && typeof demoAddr === "object" ? demoAddr.port : 4200;
  const demoUrl = `http://127.0.0.1:${actualDemoPort}`;

  const server = http.createServer(async (req, res) => {
    const method = req.method ?? "GET";
    if (method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      });
      res.end();
      return;
    }

    const reqUrl = new URL(req.url ?? "/", "http://localhost");
    const pathname = reqUrl.pathname;

    try {
      if ((pathname === "/" || pathname === "/index.html") && method === "GET") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(getDashboardHtml(demoUrl));
        return;
      }

      if (pathname === "/api/health" && method === "GET") {
        sendJson(res, 200, {
          status: "ok",
          demoUrl,
          demoMode: demo.getMode(),
        });
        return;
      }

      if (pathname === "/api/auth/me" && method === "GET") {
        const user = auth.authenticateRequest(req);
        if (!user) {
          sendJson(res, 401, { error: "Not authenticated" });
          return;
        }
        sendJson(res, 200, { user });
        return;
      }

      if (pathname === "/api/auth/register" && method === "POST") {
        const body = await readJsonBody(req);
        const session = auth.register({
          name: typeof body.name === "string" ? body.name : "",
          email: typeof body.email === "string" ? body.email : "",
          password: typeof body.password === "string" ? body.password : "",
        });
        setSessionCookie(res, session.token);
        sendJson(res, 201, session);
        return;
      }

      if (pathname === "/api/auth/login" && method === "POST") {
        const body = await readJsonBody(req);
        const session = auth.login({
          email: typeof body.email === "string" ? body.email : "",
          password: typeof body.password === "string" ? body.password : "",
        });
        setSessionCookie(res, session.token);
        sendJson(res, 200, session);
        return;
      }

      if (pathname === "/api/auth/logout" && method === "POST") {
        clearSessionCookie(res);
        sendJson(res, 200, { ok: true });
        return;
      }

      if (pathname === "/api/spec/demo" && method === "GET") {
        sendJson(res, 200, {
          v1: loadExampleSpec("orders-openapi.json"),
          v2: loadExampleSpec("orders-openapi-v2.json"),
          authExample: loadExampleSpec("auth-openapi.json"),
          exampleAccount: EXAMPLE_DEMO_ACCOUNT,
          demoUrl,
          demoMode: demo.getMode(),
        });
        return;
      }

      if (pathname === "/api/demo/mode" && method === "POST") {
        const body = await readJsonBody(req);
        const mode = body.mode === "drifted" ? "drifted" : "clean";
        demo.setMode(mode);
        sendJson(res, 200, { mode: demo.getMode() });
        return;
      }

      if (pathname === "/api/drift/probe" && method === "POST") {
        const body = await readJsonBody(req);
        const baseUrl =
          typeof body.baseUrl === "string" && body.baseUrl.trim()
            ? body.baseUrl.trim()
            : demoUrl;
        const specText =
          typeof body.specText === "string" ? body.specText : "";
        if (!specText.trim()) {
          sendJson(res, 400, { error: "Missing 'specText' in request body" });
          return;
        }
        const spec = parseOpenApiText(specText);
        const report = await probeEndpoints(spec, baseUrl);
        sendJson(res, 200, report);
        return;
      }

      if (pathname === "/api/drift/diff" && method === "POST") {
        const body = await readJsonBody(req);
        const baseText =
          typeof body.baseText === "string" ? body.baseText : "";
        const headText =
          typeof body.headText === "string" ? body.headText : "";
        if (!baseText.trim() || !headText.trim()) {
          sendJson(res, 400, { error: "Both 'baseText' and 'headText' are required" });
          return;
        }
        const baseSpec = parseOpenApiText(baseText);
        const headSpec = parseOpenApiText(headText);
        sendJson(res, 200, diffOpenApiSpecs(baseSpec, headSpec));
        return;
      }

      if (pathname === "/api/load/run" && method === "POST") {
        const body = await readJsonBody(req);
        const baseUrl =
          typeof body.baseUrl === "string" && body.baseUrl.trim()
            ? body.baseUrl.trim()
            : demoUrl;
        const specText =
          typeof body.specText === "string" ? body.specText : "";
        if (!specText.trim()) {
          sendJson(res, 400, { error: "Missing 'specText' in request body" });
          return;
        }
        const spec = parseOpenApiText(specText);
        const concurrency =
          typeof body.concurrency === "number" ? body.concurrency : 10;
        const totalRequests =
          typeof body.totalRequests === "number" ? body.totalRequests : 100;
        const validateContract =
          typeof body.validateContract === "boolean"
            ? body.validateContract
            : true;

        const result = await runLoadTest(spec, {
          baseUrl,
          concurrency,
          totalRequests,
          validateContract,
        });
        sendJson(res, 200, result);
        return;
      }

      sendJson(res, 404, { error: "Not found" });
    } catch (error) {
      if (error instanceof AuthError) {
        sendJson(res, error.status, { error: error.message });
        return;
      }
      const message = error instanceof Error ? error.message : "Internal error";
      sendJson(res, 400, { error: message });
    }
  });

  await new Promise<void>((resolve) => {
    server.listen(port, "127.0.0.1", () => resolve());
  });
  const addr = server.address();
  const actualPort = addr && typeof addr === "object" ? addr.port : port;
  const uiUrl = `http://127.0.0.1:${actualPort}`;

  return {
    server,
    demoServer: demo.server,
    uiUrl,
    demoUrl,
    closeAll: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await new Promise<void>((resolve) => demo.server.close(() => resolve()));
    },
  };
}
