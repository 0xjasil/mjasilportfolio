/**
 * HTTP client for the standalone backend service in `backend/`.
 *
 * The frontend never imports backend server code (store, Cloudinary, env, auth).
 * Every CMS read and write goes over the REST API defined in
 * (`backend/`) build, run, and deploy separately.
 *
 * Base URL resolution:
 * - `VITE_API_BASE_URL` (build-time, both server and browser)
 * - `BACKEND_API_URL` (server/SSR runtime)
 * - browser fallback: same-origin `/api` (Vite dev proxy / hosting rewrite)
 * - server fallback: `http://127.0.0.1:3001`
 */
import { createIsomorphicFn } from "@tanstack/react-start";
import type {
  CmsLoreCard,
  CmsProject,
  CmsSiteContent,
  InquiryInput,
} from "@frontend/types/cms-types";

export type AdminAuthMode = "password" | "studio-preview" | "unconfigured";

export interface PublicSnapshot {
  siteContent: CmsSiteContent;
  projects: CmsProject[];
  highlightProjects: CmsProject[];
  loreCards: CmsLoreCard[];
}

export interface ProjectLookup {
  project: CmsProject | null;
  nextProject: CmsProject | null;
}

export interface AdminSessionInfo {
  authenticated: boolean;
  email: string | null;
  defaultEmail?: string;
  authMode: AdminAuthMode;
}

export interface LoginResult {
  ok: boolean;
  email?: string;
  error?: string;
}

export interface MediaStatus {
  configured: boolean;
  mode: "signed" | "unsigned" | "inline";
  cloudName: string | null;
  baseFolder: string;
}

export interface MediaUploadInput {
  dataUrl: string;
  fileName?: string;
  folder?: string;
  width?: number;
  height?: number;
}

export interface MediaUploadSignature {
  mode: MediaStatus["mode"];
  cloudName: string | null;
  folder: string;
  apiKey?: string;
  timestamp?: string;
  signature?: string;
  uploadPreset?: string;
}

export interface MediaUploadResult {
  url: string;
  thumbUrl: string;
  publicId: string | null;
  width: number;
  height: number;
  bytes: number;
  storage: "cloudinary" | "inline";
  mode: MediaStatus["mode"];
}

export interface SystemStatus {
  environment: "production" | "development";
  adminPasswordConfigured: boolean;
  sessionSecretConfigured: boolean;
  siteUrl: string;
  cloudinary: MediaStatus;
  storage: {
    mode: "postgres" | "filesystem" | "memory";
    dirLabel: string;
  };
}

export const cmsQueryKeys = {
  publicBootstrap: ["cms", "public"] as const,
  projectBySlug: (slug: string, preview?: boolean) =>
    ["cms", "project", slug, !!preview] as const,
  adminSession: ["cms", "admin-session"] as const,
  adminDashboard: ["cms", "admin-all"] as const,
  mediaStatus: ["cms", "media-status"] as const,
  systemStatus: ["cms", "system-status"] as const,
};

const API_PATH = "/api";
const DEV_SERVER_ORIGIN = "http://127.0.0.1:3001";
const PROD_SERVER_ORIGIN = "https://backend-psi-azure-lbawggq0ke.vercel.app";

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function readBuildEnv(): string {
  const value =
    import.meta.env["VITE_API_BASE_URL"] ?? import.meta.env["VITE_API_URL"];
  return typeof value === "string" ? value.trim() : "";
}

function readRuntimeEnv(): string {
  if (typeof process === "undefined") return "";
  return (process.env["BACKEND_API_URL"] ?? "").trim();
}

/**
 * Browser uses same-origin `/api` (proxied by Vite in dev and `frontend/server.ts` in prod)
 * so auth session cookies are strictly first-party and never trigger cross-site 406/CORS issues.
 * SSR loaders call the backend directly.
 */
function apiUrl(path: string): string {
  const configured = stripTrailingSlash(readBuildEnv() || readRuntimeEnv());
  if (import.meta.env.SSR) {
    if (configured) return `${configured}${API_PATH}${path}`;
    return `${import.meta.env.PROD ? PROD_SERVER_ORIGIN : DEV_SERVER_ORIGIN}${API_PATH}${path}`;
  }
  const browserOverride = stripTrailingSlash(readBuildEnv());
  if (browserOverride) return `${browserOverride}${API_PATH}${path}`;
  return `${API_PATH}${path}`;
}

/** Forwards the visitor's cookie so SSR loaders see the same admin session. */
const readRequestCookie = createIsomorphicFn()
  .client((): string | undefined => undefined)
  .server(async (): Promise<string | undefined> => {
    // Loaded lazily so the server-only request module stays out of the browser bundle.
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    try {
      return getRequestHeader("cookie");
    } catch {
      return undefined;
    }
  });

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
}

function isErrorPayload(value: unknown): value is { error: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof (value as { error: unknown }).error === "string"
  );
}

async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  const cookie = await readRequestCookie();
  if (cookie) headers["Cookie"] = cookie;

  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      method: options.method ?? "GET",
      headers,
      cache: "no-store",
      credentials: "include",
      ...(options.body === undefined
        ? {}
        : { body: JSON.stringify(options.body) }),
    });
  } catch {
    // A dead backend made every admin save look like a silent failure.
    throw new Error(
      `Cannot reach the backend API at ${apiUrl(path)}. Start the backend server and try again.`
    );
  }

  const raw = await response.text();
  let payload: unknown = null;
  if (raw) {
    try {
      payload = JSON.parse(raw);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const message = isErrorPayload(payload)
      ? payload.error
      : `Backend request failed (${response.status})`;
    throw new Error(message);
  }

  return payload as T;
}

// ---------------------------------------------------------------------------
// PUBLIC READ & INQUIRY REQUESTS
// ---------------------------------------------------------------------------

export const getPortfolioBootstrapFn = () =>
  apiRequest<PublicSnapshot>("/public/bootstrap");

export const getProjectBySlugFn = ({
  data,
}: {
  data: { slug: string; preview?: boolean };
}) => {
  const query = data.preview ? "?preview=true" : "";
  return apiRequest<ProjectLookup>(
    `/public/projects/${encodeURIComponent(data.slug)}${query}`
  );
};

export const submitInquiryFn = ({ data }: { data: InquiryInput }) =>
  apiRequest<{ ok: boolean; id: string }>("/public/inquiries", {
    method: "POST",
    body: data,
  });

// ---------------------------------------------------------------------------
// ADMIN AUTH REQUESTS
// ---------------------------------------------------------------------------

export const getAdminSessionFn = () =>
  apiRequest<AdminSessionInfo>("/admin/session");

export const adminLoginFn = ({
  data,
}: {
  data: { email: string; password?: string };
}) =>
  apiRequest<LoginResult>("/admin/login", {
    method: "POST",
    body: { email: data.email, password: data.password ?? "" },
  });

export const adminLogoutFn = () =>
  apiRequest<{ ok: boolean }>("/admin/logout", { method: "POST" });

// ---------------------------------------------------------------------------
// PROTECTED ADMIN CMS REQUESTS
// ---------------------------------------------------------------------------

export const getAdminCmsFn = () =>
  apiRequest<{
    projects: CmsProject[];
    loreCards: CmsLoreCard[];
    siteContent: CmsSiteContent;
    inquiries: Array<{
      id: string;
      name: string;
      email: string;
      brand: string;
      scope: string;
      budget: string;
      message: string;
      status: "new" | "reviewed" | "archived";
      createdAt: string;
    }>;
  }>("/admin/dashboard");

export const saveProjectFn = ({ data }: { data: CmsProject }) =>
  apiRequest<CmsProject>("/admin/projects", { method: "POST", body: data });

export const deleteProjectFn = ({ data }: { data: { id: string } }) =>
  apiRequest<{ ok: boolean }>(
    `/admin/projects/${encodeURIComponent(data.id)}`,
    { method: "DELETE" }
  );

export const reorderProjectsFn = ({
  data,
}: {
  data: { orderedIds: string[] };
}) =>
  apiRequest<{ ok: boolean }>("/admin/projects/reorder", {
    method: "POST",
    body: data,
  });

export const toggleProjectFieldFn = ({
  data,
}: {
  data: { id: string; field: "published" | "highlight" };
}) =>
  apiRequest<CmsProject | null>(
    `/admin/projects/${encodeURIComponent(data.id)}/toggle`,
    { method: "POST", body: { field: data.field } }
  );

export const saveLoreCardFn = ({ data }: { data: CmsLoreCard }) =>
  apiRequest<CmsLoreCard>("/admin/lore", { method: "POST", body: data });

export const deleteLoreCardFn = ({ data }: { data: { id: string } }) =>
  apiRequest<{ ok: boolean }>(`/admin/lore/${encodeURIComponent(data.id)}`, {
    method: "DELETE",
  });

export const reorderLoreCardsFn = ({
  data,
}: {
  data: { orderedIds: string[] };
}) =>
  apiRequest<{ ok: boolean }>("/admin/lore/reorder", {
    method: "POST",
    body: data,
  });

export const saveSiteContentFn = ({ data }: { data: CmsSiteContent }) =>
  apiRequest<CmsSiteContent>("/admin/site", { method: "PUT", body: data });

export const updateInquiryStatusFn = ({
  data,
}: {
  data: { id: string; status: "new" | "reviewed" | "archived" };
}) =>
  apiRequest<{ ok: boolean }>(
    `/admin/inquiries/${encodeURIComponent(data.id)}`,
    { method: "PATCH", body: { status: data.status } }
  );

export const deleteInquiryFn = ({ data }: { data: { id: string } }) =>
  apiRequest<{ ok: boolean }>(
    `/admin/inquiries/${encodeURIComponent(data.id)}`,
    { method: "DELETE" }
  );

export const resetCmsSeedFn = () =>
  apiRequest<unknown>("/admin/reset", { method: "POST" });

// ---------------------------------------------------------------------------
// CLOUDINARY MEDIA REQUESTS
// ---------------------------------------------------------------------------

export interface MediaDeleteResult {
  deleted: boolean;
  publicId: string | null;
  result?: string;
  reason?: string;
}

export const getMediaConfigFn = () =>
  apiRequest<MediaStatus>("/admin/media/config");

export const signMediaUploadFn = ({ folder }: { folder?: string }) =>
  apiRequest<MediaUploadSignature>("/admin/media/sign", {
    method: "POST",
    body: { folder },
  });

export const deleteMediaFn = ({ url }: { url: string }) =>
  apiRequest<MediaDeleteResult>("/admin/media/delete", {
    method: "POST",
    body: { url },
  });

export const getSystemStatusFn = () =>
  apiRequest<SystemStatus>("/admin/system");

export const uploadMediaFn = ({ data }: { data: MediaUploadInput }) =>
  apiRequest<MediaUploadResult>("/admin/media/upload", {
    method: "POST",
    body: data,
  });
