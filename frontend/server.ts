import "@frontend/lib/error-capture";

import { consumeLastCapturedError } from "@frontend/lib/error-capture";
import { renderErrorPage } from "@frontend/lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

const DEV_BACKEND_ORIGIN = "http://127.0.0.1:3001";
const PROD_BACKEND_ORIGIN = "https://backend-psi-azure-lbawggq0ke.vercel.app";

function resolveBackendOrigin(): string {
  const configured = (
    process.env["BACKEND_API_URL"] ??
    process.env["VITE_API_BASE_URL"] ??
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  if (configured) return configured;
  return process.env["NODE_ENV"] === "production" ||
    process.env["VERCEL"] === "1" ||
    Boolean(import.meta.env?.PROD)
    ? PROD_BACKEND_ORIGIN
    : DEV_BACKEND_ORIGIN;
}

async function proxyApiRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const targetUrl = `${resolveBackendOrigin()}${url.pathname}${url.search}`;
  const headers = new Headers();

  for (const name of ["accept", "content-type", "cookie", "authorization"]) {
    const val = request.headers.get(name);
    if (val) headers.set(name, val);
  }
  headers.set("x-forwarded-proto", url.protocol.replace(/:$/, "") || "https");
  headers.set("x-forwarded-host", url.host);

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  const upstream = await fetch(targetUrl, {
    method,
    headers,
    ...(body ? { body } : {}),
  });

  const responseHeaders = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) responseHeaders.set("content-type", contentType);
  const cacheControl = upstream.headers.get("cache-control");
  if (cacheControl) responseHeaders.set("cache-control", cacheControl);

  const getSetCookie = (upstream.headers as unknown as { getSetCookie?: () => string[] })
    .getSetCookie;
  if (typeof getSetCookie === "function") {
    for (const cookie of getSetCookie.call(upstream.headers)) {
      responseHeaders.append("set-cookie", cookie);
    }
  } else {
    const singleCookie = upstream.headers.get("set-cookie");
    if (singleCookie) responseHeaders.set("set-cookie", singleCookie);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      if (url.pathname.startsWith("/api/")) {
        return await proxyApiRequest(request);
      }
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
