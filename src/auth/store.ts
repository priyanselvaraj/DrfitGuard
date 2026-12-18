import crypto from "node:crypto";
import fs from "node:fs";
import type http from "node:http";
import path from "node:path";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "member";
  createdAt: string;
}

interface StoredUser extends PublicUser {
  passwordHash: string;
  salt: string;
}

export interface AuthSession {
  user: PublicUser;
  token: string;
  expiresAt: string;
}

export const EXAMPLE_DEMO_ACCOUNT = {
  name: "Priya (Demo)",
  email: "demo@driftguard.dev",
  password: "DriftGuard#2026",
} as const;

export const SESSION_COOKIE_NAME = "driftguard_session";

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): Buffer {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const normalized = mod === 0 ? padded : padded + "=".repeat(4 - mod);
  return Buffer.from(normalized, "base64");
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString("hex");
}

function toPublicUser(u: StoredUser): PublicUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
  };
}

export class AuthStore {
  private usersByEmail = new Map<string, StoredUser>();
  private signingSecret: Buffer;
  private persistPath?: string;

  constructor(options: { persistPath?: string; secret?: string } = {}) {
    this.persistPath = options.persistPath;
    this.signingSecret = options.secret
      ? Buffer.from(options.secret, "utf8")
      : crypto.randomBytes(32);

    if (this.persistPath && fs.existsSync(this.persistPath)) {
      try {
        const raw = JSON.parse(
          fs.readFileSync(this.persistPath, "utf8"),
        ) as StoredUser[];
        for (const u of raw) {
          this.usersByEmail.set(u.email.toLowerCase(), u);
        }
      } catch {
        // Ignore corrupt local file and re-seed cleanly
      }
    }

    // Seed built-in example user so login works out of the box
    if (!this.usersByEmail.has(EXAMPLE_DEMO_ACCOUNT.email)) {
      const salt = crypto.randomBytes(16).toString("hex");
      this.usersByEmail.set(EXAMPLE_DEMO_ACCOUNT.email, {
        id: "usr_demo_01",
        name: EXAMPLE_DEMO_ACCOUNT.name,
        email: EXAMPLE_DEMO_ACCOUNT.email,
        role: "admin",
        createdAt: new Date().toISOString(),
        salt,
        passwordHash: hashPassword(EXAMPLE_DEMO_ACCOUNT.password, salt),
      });
      this.saveToDisk();
    }
  }

  private saveToDisk(): void {
    if (!this.persistPath) return;
    fs.mkdirSync(path.dirname(this.persistPath), { recursive: true });
    fs.writeFileSync(
      this.persistPath,
      JSON.stringify([...this.usersByEmail.values()], null, 2),
      "utf8",
    );
  }

  private issueToken(user: PublicUser, ttlSeconds = 86400): AuthSession {
    const expMs = Date.now() + ttlSeconds * 1000;
    const payload = base64UrlEncode(
      JSON.stringify({
        sub: user.id,
        email: user.email,
        role: user.role,
        exp: expMs,
      }),
    );
    const sig = base64UrlEncode(
      crypto
        .createHmac("sha256", this.signingSecret)
        .update(payload)
        .digest(),
    );
    return {
      user,
      token: `${payload}.${sig}`,
      expiresAt: new Date(expMs).toISOString(),
    };
  }

  register(input: {
    name: string;
    email: string;
    password: string;
  }): AuthSession {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const password = input.password;

    if (name.length < 2) {
      throw new AuthError("Name must be at least 2 characters", 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new AuthError("Please enter a valid email address", 400);
    }
    if (password.length < 8) {
      throw new AuthError("Password must be at least 8 characters", 400);
    }
    if (this.usersByEmail.has(email)) {
      throw new AuthError("An account with this email already exists", 409);
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const stored: StoredUser = {
      id: `usr_${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      role: "member",
      createdAt: new Date().toISOString(),
      salt,
      passwordHash: hashPassword(password, salt),
    };

    this.usersByEmail.set(email, stored);
    this.saveToDisk();
    return this.issueToken(toPublicUser(stored));
  }

  login(input: { email: string; password: string }): AuthSession {
    const email = input.email.trim().toLowerCase();
    const password = input.password;
    const stored = this.usersByEmail.get(email);

    if (!stored) {
      throw new AuthError("Invalid email or password", 401);
    }

    const candidateHash = Buffer.from(
      hashPassword(password, stored.salt),
      "hex",
    );
    const expectedHash = Buffer.from(stored.passwordHash, "hex");

    if (
      candidateHash.length !== expectedHash.length ||
      !crypto.timingSafeEqual(candidateHash, expectedHash)
    ) {
      throw new AuthError("Invalid email or password", 401);
    }

    return this.issueToken(toPublicUser(stored));
  }

  verifyToken(token: string | undefined): PublicUser | null {
    if (!token) return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;

    const expectedSig = base64UrlEncode(
      crypto
        .createHmac("sha256", this.signingSecret)
        .update(payload)
        .digest(),
    );

    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    try {
      const parsed = JSON.parse(base64UrlDecode(payload).toString("utf8")) as {
        email?: string;
        exp?: number;
      };
      if (!parsed.email || !parsed.exp || Date.now() > parsed.exp) {
        return null;
      }
      const user = this.usersByEmail.get(parsed.email.toLowerCase());
      return user ? toPublicUser(user) : null;
    } catch {
      return null;
    }
  }

  authenticateRequest(req: http.IncomingMessage): PublicUser | null {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const bearer = authHeader.slice("Bearer ".length).trim();
      const user = this.verifyToken(bearer);
      if (user) return user;
    }

    const cookieHeader = req.headers.cookie ?? "";
    for (const part of cookieHeader.split(";")) {
      const [k, ...rest] = part.trim().split("=");
      if (k === SESSION_COOKIE_NAME) {
        return this.verifyToken(decodeURIComponent(rest.join("=")));
      }
    }
    return null;
  }
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
