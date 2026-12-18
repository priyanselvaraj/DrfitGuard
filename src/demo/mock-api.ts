import http from "node:http";

export type DemoMode = "clean" | "drifted";

function sendJson(
  res: http.ServerResponse,
  status: number,
  body: unknown,
): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

export function createDemoApiServer(initialMode: DemoMode = "clean"): {
  server: http.Server;
  getMode: () => DemoMode;
  setMode: (mode: DemoMode) => void;
} {
  let mode: DemoMode = initialMode;
  let requestCounter = 0;

  const server = http.createServer(async (req, res) => {
    const method = req.method ?? "GET";
    const reqUrl = new URL(req.url ?? "/", "http://localhost");
    const pathname = reqUrl.pathname;
    requestCounter++;

    if (pathname === "/health" && method === "GET") {
      sendJson(res, 200, {
        status: "healthy",
        service: "orders-api",
        uptimeSeconds: Math.floor(process.uptime()),
      });
      return;
    }

    if (pathname === "/auth/register" && method === "POST") {
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      let body: Record<string, unknown> = {};
      try {
        body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}") as Record<string, unknown>;
      } catch {
        // default empty
      }
      const email = typeof body.email === "string" ? body.email : "alex@example.com";

      if (mode === "drifted") {
        // Missing required 'userId' and invalid role enum
        sendJson(res, 201, {
          email,
          role: "superuser",
          createdAt: "not-a-timestamp",
        });
        return;
      }

      sendJson(res, 201, {
        userId: `usr_${requestCounter}`,
        email,
        role: "member",
        createdAt: new Date().toISOString(),
      });
      return;
    }

    if (pathname === "/auth/login" && method === "POST") {
      for await (const _chunk of req) {
        // drain body
      }
      if (mode === "drifted") {
        // Type drift: expiresIn as string + undocumented debug field
        sendJson(res, 200, {
          accessToken: "demo.jwt.token",
          tokenType: "Bearer",
          expiresIn: "3600",
          debugSecretLeak: "internal-signing-hint",
        });
        return;
      }

      sendJson(res, 200, {
        accessToken: "demo.jwt.token",
        tokenType: "Bearer",
        expiresIn: 3600,
      });
      return;
    }

    if (pathname === "/orders" && method === "GET") {
      if (mode === "drifted") {
        // Inject realistic schema drift: totalCents changed to string, undocumented debug field added
        sendJson(res, 200, {
          orders: [
            {
              id: "ord_101",
              customerEmail: "priya@example.com",
              totalCents: "2499",
              status: "paid",
              internalDebugNode: "worker-eu-04",
            },
          ],
          count: 1,
        });
        return;
      }

      sendJson(res, 200, {
        orders: [
          {
            id: "ord_101",
            customerEmail: "priya@example.com",
            totalCents: 2499,
            currency: "USD",
            status: "paid",
          },
        ],
        count: 1,
      });
      return;
    }

    if (pathname.startsWith("/orders/") && method === "GET") {
      const id = pathname.slice("/orders/".length);
      if (mode === "drifted") {
        // Inject missing required field ('currency') and enum violation ('archived')
        sendJson(res, 200, {
          id,
          customerEmail: "not-an-email",
          totalCents: 1999,
          status: "archived",
        });
        return;
      }

      sendJson(res, 200, {
        id,
        customerEmail: "priya@example.com",
        totalCents: 1999,
        currency: "USD",
        status: "paid",
      });
      return;
    }

    if (pathname === "/orders" && method === "POST") {
      // Drain request body cleanly
      for await (const _chunk of req) {
        // noop
      }
      if (mode === "drifted" && requestCounter % 4 === 0) {
        // Occasional undocumented 500 error under traffic
        sendJson(res, 500, { error: "Upstream inventory timeout" });
        return;
      }
      if (mode === "drifted") {
        sendJson(res, 201, {
          id: `ord_${requestCounter}`,
          customerEmail: "user@example.com",
          totalCents: "1999",
          currency: "USD",
          status: "pending",
        });
        return;
      }

      sendJson(res, 201, {
        id: `ord_${requestCounter}`,
        customerEmail: "user@example.com",
        totalCents: 1999,
        currency: "USD",
        status: "pending",
      });
      return;
    }

    sendJson(res, 404, { error: "Not found" });
  });

  return {
    server,
    getMode: () => mode,
    setMode: (next: DemoMode) => {
      mode = next;
    },
  };
}
