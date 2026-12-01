import crypto from "node:crypto";
import type { IncomingMessage } from "node:http";
import { isProductionMode, readServerEnv } from "./config/env.server.js";

export type AdminAuthMode = "password" | "studio-preview" | "unconfigured";

export interface AdminSession {
  authenticated: boolean;
  email: string | null;
}

const SESSION_COOKIE_NAME = "asa_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

async function getSessionSecret(): Promise<string> {
  const envSecret = await readServerEnv("ASA_SESSION_SECRET");
  if (envSecret && envSecret.length >= 32) return envSecret;
  if (!globalThis.__asaSessionSecret) {
    globalThis.__asaSessionSecret = `${crypto.randomUUID()}-${crypto.randomUUID()}`;
  }
  return globalThis.__asaSessionSecret;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function signPayload(encodedPayload: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function readAdminSession(req: IncomingMessage): Promise<AdminSession> {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return { authenticated: false, email: null };

  const dotIdx = rawToken.indexOf(".");
  if (dotIdx <= 0) return { authenticated: false, email: null };

  const encodedPayload = rawToken.slice(0, dotIdx);
  const providedSig = rawToken.slice(dotIdx + 1);
  const secret = await getSessionSecret();
  const expectedSig = signPayload(encodedPayload, secret);
  if (!safeEqualText(providedSig, expectedSig)) {
    return { authenticated: false, email: null };
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as { authenticated?: boolean; email?: string; exp?: number };
    if (!decoded.authenticated || !decoded.exp || decoded.exp < Date.now()) {
      return { authenticated: false, email: null };
    }
    return { authenticated: true, email: decoded.email ?? null };
  } catch {
    return { authenticated: false, email: null };
  }
}

export async function createSessionCookieHeader(
  req: IncomingMessage,
  email: string
): Promise<string> {
  const secret = await getSessionSecret();
  const payload = {
    authenticated: true,
    email,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = signPayload(encodedPayload, secret);
  const token = `${encodedPayload}.${signature}`;

  const forwardedProto = String(req.headers["x-forwarded-proto"] ?? "");
  const isHttps = forwardedProto === "https";
  const origin = String(req.headers.origin ?? "");
  const host = String(req.headers.host ?? "");
  const isCrossOriginHttps =
    isHttps && origin.startsWith("https://") && !origin.endsWith(`://${host}`);

  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
    isCrossOriginHttps ? "SameSite=None" : "SameSite=Lax",
  ];
  if (isHttps || isCrossOriginHttps) {
    attrs.push("Secure");
  }
  return attrs.join("; ");
}

export function clearSessionCookieHeader(req: IncomingMessage): string {
  const isHttps = String(req.headers["x-forwarded-proto"] ?? "") === "https";
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "Max-Age=0",
    "SameSite=Lax",
  ];
  if (isHttps) attrs.push("Secure");
  return attrs.join("; ");
}

export async function getAdminAuthMeta(): Promise<{
  authMode: AdminAuthMode;
  defaultEmail: string;
  passwordConfigured: boolean;
}> {
  const [configuredPassword, isProd, defaultEmail] = await Promise.all([
    readServerEnv("ASA_ADMIN_PASSWORD"),
    isProductionMode(),
    readServerEnv("ADMIN_EMAIL"),
  ]);
  const authMode: AdminAuthMode = configuredPassword
    ? "password"
    : isProd
      ? "unconfigured"
      : "studio-preview";
  return {
    authMode,
    defaultEmail: defaultEmail || "contact@mjasil.vercel.app",
    passwordConfigured: Boolean(configuredPassword),
  };
}

export async function verifyAdminCredentials(password: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const [configuredPassword, isProd] = await Promise.all([
    readServerEnv("ASA_ADMIN_PASSWORD"),
    isProductionMode(),
  ]);
  if (configuredPassword) {
    if (!safeEqualText(password, configuredPassword)) {
      return { ok: false, error: "Invalid studio password." };
    }
    return { ok: true };
  }
  if (isProd) {
    return {
      ok: false,
      error: "ASA_ADMIN_PASSWORD secret is not configured for production.",
    };
  }
  return { ok: true };
}
