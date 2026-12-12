import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";
import {
  clearSessionCookieHeader,
  createSessionCookieHeader,
  getAdminAuthMeta,
  readAdminSession,
  verifyAdminCredentials,
} from "./auth.js";
import { isProductionMode, readServerEnv } from "./config/env.server.js";
import {
  cloudinaryUploadSchema,
  cmsLoreCardSchema,
  cmsProjectSchema,
  cmsSiteContentSchema,
  inquiryInputSchema,
} from "./schemas/cms-types.js";
import {
  createCloudinaryUploadSignature,
  deleteMediaAsset,
  deleteUnusedCloudinaryUrls,
  getCloudinaryStatus,
  uploadMediaAsset,
} from "./services/cloudinary.server.js";
import type { CmsProject } from "./schemas/cms-types.js";
import {
  createInquiry,
  deleteInquiry,
  deleteLoreCard,
  deleteProject,
  getAdminSnapshot,
  getProjectBySlug,
  getPublicSnapshot,
  getStorageStatus,
  reorderLoreCards,
  reorderProjects,
  resetCmsDatabase,
  toggleProjectFlag,
  updateInquiryStatus,
  updateSiteContent,
  upsertLoreCard,
  upsertProject,
} from "./store/cms-store.server.js";

const MAX_BODY_BYTES = 12 * 1024 * 1024;

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function collectProjectImageUrls(project: CmsProject | undefined): string[] {
  if (!project) return [];
  const urls: string[] = [];
  if (project.image) urls.push(project.image);
  if (project.thumb) urls.push(project.thumb);
  for (const still of project.details.stills ?? []) {
    if (still) urls.push(still);
  }
  for (const slide of project.details.slides ?? []) {
    for (const img of slide.images ?? []) {
      if (img.src) urls.push(img.src);
    }
  }
  return urls;
}

function collectActiveCmsUrls(
  snapshot: Awaited<ReturnType<typeof getAdminSnapshot>>
): Set<string> {
  const urls = new Set<string>();
  for (const p of snapshot.projects) {
    for (const u of collectProjectImageUrls(p)) {
      urls.add(u);
    }
  }
  for (const card of snapshot.loreCards) {
    if (card.src) urls.add(card.src);
  }
  if (snapshot.siteContent.home.logo) {
    urls.add(snapshot.siteContent.home.logo);
  }
  return urls;
}

async function applyCorsHeaders(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const origin = req.headers.origin;
  if (!origin) return;

  const configuredOrigins = (await readServerEnv("FRONTEND_URL"))
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  const siteUrl = (await readServerEnv("SITE_URL")).replace(/\/+$/, "");
  if (siteUrl) configuredOrigins.push(siteUrl);
  configuredOrigins.push("https://mjasilof.vercel.app");

  const normalizedOrigin = origin.replace(/\/+$/, "");
  const isLocalDev = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalizedOrigin);
  if (
    isLocalDev ||
    configuredOrigins.includes(normalizedOrigin) ||
    configuredOrigins.includes("*")
  ) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, PATCH, DELETE, OPTIONS"
    );
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > MAX_BODY_BYTES) {
      throw new HttpError(413, "Payload exceeds 12MB limit.");
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, "Invalid JSON request body.");
  }
}

function sendJson(res: ServerResponse, status: number, data: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.end(JSON.stringify(data));
}

async function requireAdmin(req: IncomingMessage) {
  const session = await readAdminSession(req);
  if (!session.authenticated) {
    throw new HttpError(401, "UNAUTHORIZED: Admin sign-in required.");
  }
  return session;
}

export async function handleRequest(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  await applyCorsHeaders(req, res);

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    const method = (req.method || "GET").toUpperCase();

    // Health check
    if (method === "GET" && (pathname === "/" || pathname === "/api/health")) {
      sendJson(res, 200, {
        ok: true,
        service: "mjasil-portfolio-backend",
        environment: (await isProductionMode()) ? "production" : "development",
      });
      return;
    }

    // Public API
    if (method === "GET" && pathname === "/api/public/bootstrap") {
      sendJson(res, 200, await getPublicSnapshot());
      return;
    }

    if (method === "GET" && pathname.startsWith("/api/public/projects/")) {
      const slug = decodeURIComponent(pathname.slice("/api/public/projects/".length));
      if (!slug) throw new HttpError(400, "Project slug required.");
      const previewParam = url.searchParams.get("preview");
      let allowDraft = false;
      if (previewParam === "true" || previewParam === "1") {
        const session = await readAdminSession(req);
        allowDraft = session.authenticated;
      }
      sendJson(res, 200, await getProjectBySlug(slug, allowDraft));
      return;
    }

    if (method === "POST" && pathname === "/api/public/inquiries") {
      const parsed = inquiryInputSchema.parse(await readJsonBody(req));
      const created = await createInquiry(parsed);
      sendJson(res, 201, { ok: true, id: created.id });
      return;
    }

    // Auth routes
    if (method === "GET" && pathname === "/api/admin/session") {
      const [session, authMeta] = await Promise.all([
        readAdminSession(req),
        getAdminAuthMeta(),
      ]);
      sendJson(res, 200, {
        authenticated: session.authenticated,
        email: session.email,
        defaultEmail: authMeta.defaultEmail,
        authMode: authMeta.authMode,
      });
      return;
    }

    if (method === "POST" && pathname === "/api/admin/login") {
      const loginSchema = z.object({
        email: z
          .string()
          .trim()
          .email("Valid studio email required")
          .default("contact@mjasil.vercel.app"),
        password: z.string().optional().default(""),
      });
      const input = loginSchema.parse(await readJsonBody(req));
      const check = await verifyAdminCredentials(input.password);
      if (!check.ok) {
        sendJson(res, 401, { ok: false, error: check.error });
        return;
      }
      const authMeta = await getAdminAuthMeta();
      const email = input.email || authMeta.defaultEmail;
      res.setHeader("Set-Cookie", await createSessionCookieHeader(req, email));
      sendJson(res, 200, { ok: true, email });
      return;
    }

    if (method === "POST" && pathname === "/api/admin/logout") {
      res.setHeader("Set-Cookie", clearSessionCookieHeader(req));
      sendJson(res, 200, { ok: true });
      return;
    }

    // Protected Admin CMS routes
    if (method === "GET" && pathname === "/api/admin/dashboard") {
      await requireAdmin(req);
      sendJson(res, 200, await getAdminSnapshot());
      return;
    }

    if (method === "POST" && pathname === "/api/admin/projects") {
      await requireAdmin(req);
      const data = cmsProjectSchema.parse(await readJsonBody(req));
      const before = await getAdminSnapshot();
      const prevProject = before.projects.find((p) => p.id === data.id);
      const saved = await upsertProject(data);
      const prevCloudUrls = collectProjectImageUrls(prevProject).filter((u) =>
        u.includes("res.cloudinary.com")
      );
      if (prevCloudUrls.length > 0) {
        const after = await getAdminSnapshot();
        await deleteUnusedCloudinaryUrls(
          prevCloudUrls,
          collectActiveCmsUrls(after)
        );
      }
      sendJson(res, 200, saved);
      return;
    }

    if (method === "POST" && pathname === "/api/admin/projects/reorder") {
      await requireAdmin(req);
      const { orderedIds } = z
        .object({ orderedIds: z.array(z.string().min(1)) })
        .parse(await readJsonBody(req));
      await reorderProjects(orderedIds);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (
      method === "POST" &&
      pathname.startsWith("/api/admin/projects/") &&
      pathname.endsWith("/toggle")
    ) {
      await requireAdmin(req);
      const id = decodeURIComponent(
        pathname.slice("/api/admin/projects/".length, -"/toggle".length)
      );
      const { field } = z
        .object({ field: z.enum(["published", "highlight"]) })
        .parse(await readJsonBody(req));
      sendJson(res, 200, await toggleProjectFlag(id, field));
      return;
    }

    if (method === "DELETE" && pathname.startsWith("/api/admin/projects/")) {
      await requireAdmin(req);
      const id = decodeURIComponent(pathname.slice("/api/admin/projects/".length));
      const before = await getAdminSnapshot();
      const target = before.projects.find((p) => p.id === id);
      await deleteProject(id);
      const cloudUrls = collectProjectImageUrls(target).filter((u) =>
        u.includes("res.cloudinary.com")
      );
      const deletedAssets =
        cloudUrls.length > 0
          ? await deleteUnusedCloudinaryUrls(
              cloudUrls,
              collectActiveCmsUrls(await getAdminSnapshot())
            )
          : [];
      sendJson(res, 200, { ok: true, deletedAssets });
      return;
    }

    if (method === "POST" && pathname === "/api/admin/lore") {
      await requireAdmin(req);
      const data = cmsLoreCardSchema.parse(await readJsonBody(req));
      const before = await getAdminSnapshot();
      const prevCard = before.loreCards.find((c) => c.id === data.id);
      const saved = await upsertLoreCard(data);
      if (prevCard && prevCard.src !== saved.src) {
        const after = await getAdminSnapshot();
        await deleteUnusedCloudinaryUrls([prevCard.src], collectActiveCmsUrls(after));
      }
      sendJson(res, 200, saved);
      return;
    }

    if (method === "POST" && pathname === "/api/admin/lore/reorder") {
      await requireAdmin(req);
      const { orderedIds } = z
        .object({ orderedIds: z.array(z.string().min(1)) })
        .parse(await readJsonBody(req));
      await reorderLoreCards(orderedIds);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === "DELETE" && pathname.startsWith("/api/admin/lore/")) {
      await requireAdmin(req);
      const id = decodeURIComponent(pathname.slice("/api/admin/lore/".length));
      const before = await getAdminSnapshot();
      const target = before.loreCards.find((c) => c.id === id);
      await deleteLoreCard(id);
      const after = await getAdminSnapshot();
      const deletedAssets = target
        ? await deleteUnusedCloudinaryUrls([target.src], collectActiveCmsUrls(after))
        : [];
      sendJson(res, 200, { ok: true, deletedAssets });
      return;
    }

    if (method === "PUT" && pathname === "/api/admin/site") {
      await requireAdmin(req);
      const data = cmsSiteContentSchema.parse(await readJsonBody(req));
      sendJson(res, 200, await updateSiteContent(data));
      return;
    }

    if (method === "PATCH" && pathname.startsWith("/api/admin/inquiries/")) {
      await requireAdmin(req);
      const id = decodeURIComponent(pathname.slice("/api/admin/inquiries/".length));
      const { status } = z
        .object({ status: z.enum(["new", "reviewed", "archived"]) })
        .parse(await readJsonBody(req));
      await updateInquiryStatus(id, status);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === "DELETE" && pathname.startsWith("/api/admin/inquiries/")) {
      await requireAdmin(req);
      const id = decodeURIComponent(pathname.slice("/api/admin/inquiries/".length));
      await deleteInquiry(id);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === "POST" && pathname === "/api/admin/reset") {
      await requireAdmin(req);
      sendJson(res, 200, await resetCmsDatabase());
      return;
    }

    if (method === "GET" && pathname === "/api/admin/media/config") {
      await requireAdmin(req);
      sendJson(res, 200, await getCloudinaryStatus());
      return;
    }

    if (method === "POST" && pathname === "/api/admin/media/sign") {
      await requireAdmin(req);
      const { folder } = z
        .object({ folder: z.string().trim().max(80).optional() })
        .parse(await readJsonBody(req));
      sendJson(res, 200, await createCloudinaryUploadSignature(folder));
      return;
    }

    if (method === "POST" && pathname === "/api/admin/media/upload") {
      await requireAdmin(req);
      const data = cloudinaryUploadSchema.parse(await readJsonBody(req));
      sendJson(res, 200, await uploadMediaAsset(data));
      return;
    }

    if (method === "POST" && pathname === "/api/admin/media/delete") {
      await requireAdmin(req);
      const { url } = z
        .object({ url: z.string().trim().min(1) })
        .parse(await readJsonBody(req));
      sendJson(res, 200, await deleteMediaAsset(url));
      return;
    }

    if (method === "GET" && pathname === "/api/admin/system") {
      await requireAdmin(req);
      const [isProd, adminPassword, sessionSecret, siteUrl, cloudinary, storage] =
        await Promise.all([
          isProductionMode(),
          readServerEnv("ASA_ADMIN_PASSWORD"),
          readServerEnv("ASA_SESSION_SECRET"),
          readServerEnv("SITE_URL"),
          getCloudinaryStatus(),
          getStorageStatus(),
        ]);
      sendJson(res, 200, {
        environment: isProd ? "production" : "development",
        adminPasswordConfigured: Boolean(adminPassword),
        sessionSecretConfigured: sessionSecret.length >= 32,
        siteUrl: siteUrl || "https://mjasilof.vercel.app",
        cloudinary,
        storage,
      });
      return;
    }

    sendJson(res, 404, { error: `Route not found: ${method} ${pathname}` });
  } catch (err) {
    if (err instanceof HttpError) {
      sendJson(res, err.status, { error: err.message });
      return;
    }
    if (err instanceof z.ZodError) {
      sendJson(res, 400, {
        error: err.issues.map((i) => i.message).join("; ") || "Validation error",
      });
      return;
    }
    const message = err instanceof Error ? err.message : "Internal server error";
    console.error("[backend]", err);
    sendJson(res, 500, { error: message });
  }
}
