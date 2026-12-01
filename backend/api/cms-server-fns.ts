import { createServerFn } from "@tanstack/react-start";
import { getRequestProtocol, useSession } from "@tanstack/react-start/server";
import { z } from "zod";
import { isProductionMode, readServerEnv } from "../config/env.server";
import {
  cloudinaryUploadSchema,
  cmsLoreCardSchema,
  cmsProjectSchema,
  cmsSiteContentSchema,
  inquiryInputSchema,
} from "../schemas/cms-types";
import {
  getCloudinaryStatus,
  uploadMediaAsset,
} from "../services/cloudinary.server";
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
} from "../store/cms-store.server";

interface AdminSessionData {
  authenticated?: boolean;
  email?: string;
}

export type AdminAuthMode = "password" | "studio-preview" | "unconfigured";

async function getSessionSecret(): Promise<string> {
  const envSecret = await readServerEnv("ASA_SESSION_SECRET");
  if (envSecret && envSecret.length >= 32) return envSecret;
  if (!globalThis.__asaSessionSecret) {
    globalThis.__asaSessionSecret = `${crypto.randomUUID()}-${crypto.randomUUID()}`;
  }
  return globalThis.__asaSessionSecret;
}

function isHttpsRequest(isProd: boolean): boolean {
  try {
    return getRequestProtocol() === "https";
  } catch {
    return isProd;
  }
}

async function getAdminSession() {
  const [password, isProd] = await Promise.all([
    getSessionSecret(),
    isProductionMode(),
  ]);
  // TanStack Start server helper happens to share the `use*` naming prefix.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useSession<AdminSessionData>({
    name: "asa_admin_session",
    password,
    maxAge: 60 * 60 * 24 * 7,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: isHttpsRequest(isProd),
    },
  });
}

async function requireAdminAuth() {
  const session = await getAdminSession();
  if (!session.data.authenticated) {
    throw new Error("UNAUTHORIZED: Admin sign-in required.");
  }
  return session;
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

// ---------------------------------------------------------------------------
// PUBLIC READ & INQUIRY SERVER FUNCTIONS
// ---------------------------------------------------------------------------

export const getPortfolioBootstrapFn = createServerFn({ method: "GET" }).handler(
  async () => {
    return getPublicSnapshot();
  }
);

export const getProjectBySlugFn = createServerFn({ method: "GET" })
  .validator(
    z.object({
      slug: z.string().min(1),
      preview: z.boolean().optional(),
    })
  )
  .handler(async ({ data }) => {
    let allowDraft = false;
    if (data.preview) {
      const session = await getAdminSession();
      allowDraft = !!session.data.authenticated;
    }
    return getProjectBySlug(data.slug, allowDraft);
  });

export const submitInquiryFn = createServerFn({ method: "POST" })
  .validator(inquiryInputSchema)
  .handler(async ({ data }) => {
    const created = await createInquiry(data);
    return { ok: true, id: created.id };
  });

// ---------------------------------------------------------------------------
// ADMIN AUTH SERVER FUNCTIONS
// ---------------------------------------------------------------------------

export const getAdminSessionFn = createServerFn({ method: "GET" }).handler(
  async () => {
    const [session, configuredPassword, isProd, defaultEmail] = await Promise.all([
      getAdminSession(),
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
      authenticated: !!session.data.authenticated,
      email: session.data.email ?? null,
      defaultEmail: defaultEmail || "contact@mjasil.vercel.app",
      authMode,
    };
  }
);

export const adminLoginFn = createServerFn({ method: "POST" })
  .validator(
    z.object({
      email: z.string().trim().email("Valid studio email required").default("contact@mjasil.vercel.app"),
      password: z.string().optional().default(""),
    })
  )
  .handler(async ({ data }) => {
    const [configuredPassword, isProd, defaultEmail] = await Promise.all([
      readServerEnv("ASA_ADMIN_PASSWORD"),
      isProductionMode(),
      readServerEnv("ADMIN_EMAIL"),
    ]);
    if (configuredPassword) {
      if (data.password !== configuredPassword) {
        return { ok: false, error: "Invalid studio password." };
      }
    } else if (isProd) {
      return {
        ok: false,
        error: "ASA_ADMIN_PASSWORD secret is not configured for production.",
      };
    }

    const session = await getAdminSession();
    const resolvedEmail = data.email || defaultEmail || "contact@mjasil.vercel.app";
    await session.update({
      authenticated: true,
      email: resolvedEmail,
    });

    return { ok: true, email: resolvedEmail };
  });

export const adminLogoutFn = createServerFn({ method: "POST" }).handler(
  async () => {
    const session = await getAdminSession();
    await session.clear();
    return { ok: true };
  }
);

// ---------------------------------------------------------------------------
// PROTECTED ADMIN CMS MUTATIONS & QUERIES
// ---------------------------------------------------------------------------

export const getAdminCmsFn = createServerFn({ method: "GET" }).handler(
  async () => {
    await requireAdminAuth();
    return getAdminSnapshot();
  }
);

export const saveProjectFn = createServerFn({ method: "POST" })
  .validator(cmsProjectSchema)
  .handler(async ({ data }) => {
    await requireAdminAuth();
    return upsertProject(data);
  });

export const deleteProjectFn = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdminAuth();
    await deleteProject(data.id);
    return { ok: true };
  });

export const reorderProjectsFn = createServerFn({ method: "POST" })
  .validator(z.object({ orderedIds: z.array(z.string().min(1)) }))
  .handler(async ({ data }) => {
    await requireAdminAuth();
    await reorderProjects(data.orderedIds);
    return { ok: true };
  });

export const toggleProjectFieldFn = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1),
      field: z.enum(["published", "highlight"]),
    })
  )
  .handler(async ({ data }) => {
    await requireAdminAuth();
    return toggleProjectFlag(data.id, data.field);
  });

export const saveLoreCardFn = createServerFn({ method: "POST" })
  .validator(cmsLoreCardSchema)
  .handler(async ({ data }) => {
    await requireAdminAuth();
    return upsertLoreCard(data);
  });

export const deleteLoreCardFn = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdminAuth();
    await deleteLoreCard(data.id);
    return { ok: true };
  });

export const reorderLoreCardsFn = createServerFn({ method: "POST" })
  .validator(z.object({ orderedIds: z.array(z.string().min(1)) }))
  .handler(async ({ data }) => {
    await requireAdminAuth();
    await reorderLoreCards(data.orderedIds);
    return { ok: true };
  });

export const saveSiteContentFn = createServerFn({ method: "POST" })
  .validator(cmsSiteContentSchema)
  .handler(async ({ data }) => {
    await requireAdminAuth();
    return updateSiteContent(data);
  });

export const updateInquiryStatusFn = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().min(1),
      status: z.enum(["new", "reviewed", "archived"]),
    })
  )
  .handler(async ({ data }) => {
    await requireAdminAuth();
    await updateInquiryStatus(data.id, data.status);
    return { ok: true };
  });

export const deleteInquiryFn = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdminAuth();
    await deleteInquiry(data.id);
    return { ok: true };
  });

export const resetCmsSeedFn = createServerFn({ method: "POST" }).handler(
  async () => {
    await requireAdminAuth();
    return resetCmsDatabase();
  }
);

// ---------------------------------------------------------------------------
// CLOUDINARY MEDIA UPLOAD SERVER FUNCTIONS
// ---------------------------------------------------------------------------

export const getMediaConfigFn = createServerFn({ method: "GET" }).handler(
  async () => {
    await requireAdminAuth();
    return getCloudinaryStatus();
  }
);

export const getSystemStatusFn = createServerFn({ method: "GET" }).handler(
  async () => {
    await requireAdminAuth();
    const [
      isProd,
      adminPassword,
      sessionSecret,
      siteUrl,
      cloudinary,
      storage,
    ] = await Promise.all([
      isProductionMode(),
      readServerEnv("ASA_ADMIN_PASSWORD"),
      readServerEnv("ASA_SESSION_SECRET"),
      readServerEnv("SITE_URL"),
      getCloudinaryStatus(),
      getStorageStatus(),
    ]);
    return {
      environment: isProd ? ("production" as const) : ("development" as const),
      adminPasswordConfigured: Boolean(adminPassword),
      sessionSecretConfigured: sessionSecret.length >= 32,
      siteUrl: siteUrl || "https://mjasil.vercel.app",
      cloudinary,
      storage,
    };
  }
);

export const uploadMediaFn = createServerFn({ method: "POST" })
  .validator(cloudinaryUploadSchema)
  .handler(async ({ data }) => {
    await requireAdminAuth();
    return uploadMediaAsset(data);
  });
