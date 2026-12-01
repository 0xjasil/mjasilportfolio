import type { Pool } from "pg";
import { readServerEnv } from "../config/env.server.js";
import {
  ASA_ABOUT_SECTIONS,
  ASA_CONTACT_DATA,
  ASA_HOME_CONTENT,
  ASA_LORE_CARDS,
  ASA_WORK,
} from "../data/seed-data.js";
import {
  cmsDatabaseSchema,
  type CmsDatabase,
  type CmsInquiry,
  type CmsLoreCard,
  type CmsProject,
  type CmsSiteContent,
  type InquiryInput,
} from "../schemas/cms-types.js";

const CMS_SEED_VERSION = "jasil-v2";

declare global {
  var __asaCmsDb: CmsDatabase | undefined;
  var __asaCmsSeedVersion: string | undefined;
  var __asaSessionSecret: string | undefined;
  var __asaStorageMode: "postgres" | "filesystem" | "memory" | undefined;
  var __asaPgPool: Pool | undefined;
  var __asaPgUrl: string | undefined;
}

export function createSeedDatabase(): CmsDatabase {
  const now = new Date().toISOString();
  return {
    projects: ASA_WORK.map((p, idx) => ({
      id: `proj-${p.slug}`,
      slug: p.slug,
      client: p.client,
      project: p.project,
      extra: p.extra,
      image: p.image,
      thumb: p.thumb || p.image,
      cat: p.cat,
      highlight: p.highlight,
      published: true,
      sortOrder: idx,
      vimeo: p.vimeo
        ? {
            id: p.vimeo.id,
            url: p.vimeo.url,
            thumb: p.vimeo.thumb || "",
            vertical: p.vimeo.vertical,
            start: p.vimeo.start,
            title: p.vimeo.title,
          }
        : null,
      details: {
        relevance: p.details.relevance,
        services: p.details.services,
        credits: p.details.credits,
        slides: p.details.slides.map((sl) => ({
          type: sl.type,
          videos: sl.videos?.map((v) => ({
            id: v.id,
            url: v.url,
            thumb: v.thumb || "",
            vertical: v.vertical,
            start: v.start,
            title: v.title,
          })),
          images: sl.images,
        })),
        stills: p.details.stills,
      },
      updatedAt: now,
    })),
    loreCards: ASA_LORE_CARDS.map((c, idx) => ({
      id: `lore-${c.n}`,
      n: c.n,
      title: c.title,
      src: c.src,
      w: c.w,
      h: c.h,
      published: true,
      sortOrder: idx,
    })),
    siteContent: {
      home: { ...ASA_HOME_CONTENT },
      seo: {
        title: "Mohamed Jasil — Software Developer",
        description:
          "I'm Jasil, a software developer passionate about building modern websites, scalable applications, and meaningful digital experiences.",
      },
      aboutSections: ASA_ABOUT_SECTIONS.map((s) => ({
        label: s.label,
        parts: s.parts.map((part) => ({ ...part })),
        items: s.items ? s.items.map((it) => ({ ...it })) : null,
      })),
      contact: {
        email: ASA_CONTACT_DATA.email,
        phone: ASA_CONTACT_DATA.phone,
        phoneHref: ASA_CONTACT_DATA.phoneHref,
        addressLine1: ASA_CONTACT_DATA.addressLine1,
        addressLine2: ASA_CONTACT_DATA.addressLine2,
        instagram: ASA_CONTACT_DATA.instagram,
        services: [...ASA_CONTACT_DATA.services],
        team: ASA_CONTACT_DATA.team.map((t) => ({ ...t })),
      },
    },
    inquiries: [],
  };
}

async function getPgPool(): Promise<Pool | null> {
  const databaseUrl = await readServerEnv("DATABASE_URL");
  if (!databaseUrl) return null;

  if (globalThis.__asaPgPool && globalThis.__asaPgUrl === databaseUrl) {
    return globalThis.__asaPgPool;
  }

  const { Pool: PgPool } = await import("pg");
  const isLocal =
    databaseUrl.includes("localhost") ||
    databaseUrl.includes("127.0.0.1") ||
    databaseUrl.includes("sslmode=disable");

  const pool = new PgPool({
    connectionString: databaseUrl,
    max: 5,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS cms_state (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  globalThis.__asaPgPool = pool;
  globalThis.__asaPgUrl = databaseUrl;
  globalThis.__asaStorageMode = "postgres";
  return pool;
}

async function readPgDb(): Promise<CmsDatabase | null> {
  const pool = await getPgPool();
  if (!pool) return null;
  const res = await pool.query<{ data: unknown }>(
    "SELECT data FROM cms_state WHERE id = $1 LIMIT 1",
    ["primary"]
  );
  if (!res.rows[0]) return null;
  const parsed = cmsDatabaseSchema.safeParse(res.rows[0].data);
  return parsed.success ? parsed.data : null;
}

async function writePgDb(db: CmsDatabase): Promise<boolean> {
  const pool = await getPgPool();
  if (!pool) return false;
  await pool.query(
    `INSERT INTO cms_state (id, data, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
    ["primary", JSON.stringify(db)]
  );
  globalThis.__asaStorageMode = "postgres";
  return true;
}

async function resolveDataDirConfig(): Promise<{
  dirPath: string;
  dirLabel: string;
}> {
  const configured = (await readServerEnv("CMS_DATA_DIR")) || ".data";
  const path = await import("node:path");
  const dirPath = path.isAbsolute(configured)
    ? configured
    : path.join(process.cwd(), configured);
  return { dirPath, dirLabel: configured };
}

export async function getStorageStatus(): Promise<{
  mode: "postgres" | "filesystem" | "memory";
  dirLabel: string;
}> {
  const databaseUrl = await readServerEnv("DATABASE_URL");
  if (databaseUrl) {
    try {
      await getPgPool();
      return { mode: "postgres", dirLabel: "DATABASE_URL (PostgreSQL)" };
    } catch {
      // Fall through to disk/memory check if DB connection fails
    }
  }

  const configured = (await readServerEnv("CMS_DATA_DIR")) || ".data";
  if (globalThis.__asaStorageMode && globalThis.__asaStorageMode !== "postgres") {
    return { mode: globalThis.__asaStorageMode, dirLabel: configured };
  }
  try {
    const fs = await import("node:fs/promises");
    const { dirPath, dirLabel } = await resolveDataDirConfig();
    await fs.mkdir(dirPath, { recursive: true });
    globalThis.__asaStorageMode = "filesystem";
    return { mode: "filesystem", dirLabel };
  } catch {
    globalThis.__asaStorageMode = "memory";
    return { mode: "memory", dirLabel: configured };
  }
}

async function readDiskDb(): Promise<CmsDatabase | null> {
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const { dirPath } = await resolveDataDirConfig();
    const dbPath = path.join(dirPath, "asa-cms.json");
    const raw = await fs.readFile(dbPath, "utf8");
    const parsed = cmsDatabaseSchema.safeParse(JSON.parse(raw));
    globalThis.__asaStorageMode = "filesystem";
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

async function writeDiskDb(db: CmsDatabase): Promise<void> {
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const { dirPath } = await resolveDataDirConfig();
    await fs.mkdir(dirPath, { recursive: true });
    await fs.writeFile(
      path.join(dirPath, "asa-cms.json"),
      JSON.stringify(db, null, 2),
      "utf8"
    );
    globalThis.__asaStorageMode = "filesystem";
  } catch {
    globalThis.__asaStorageMode = "memory";
  }
}

export async function getDb(): Promise<CmsDatabase> {
  const databaseUrl = await readServerEnv("DATABASE_URL");
  if (databaseUrl) {
    if (
      globalThis.__asaCmsDb &&
      globalThis.__asaCmsSeedVersion === CMS_SEED_VERSION &&
      globalThis.__asaPgUrl === databaseUrl
    ) {
      return globalThis.__asaCmsDb;
    }
    const fromPg = await readPgDb();
    const db = fromPg ?? createSeedDatabase();
    globalThis.__asaCmsDb = db;
    globalThis.__asaCmsSeedVersion = CMS_SEED_VERSION;
    if (!fromPg) {
      await writePgDb(db);
    }
    return db;
  }

  if (
    globalThis.__asaCmsDb &&
    globalThis.__asaCmsSeedVersion === CMS_SEED_VERSION
  ) {
    return globalThis.__asaCmsDb;
  }
  const fromDisk = await readDiskDb();
  const isLegacyAsaSeed =
    fromDisk?.siteContent.home.logo === "/asa-logo.svg" ||
    fromDisk?.siteContent.home.taglineLine1 ===
      "I BUILD DIGITAL EXPERIENCES THAT MATTER.";
  const db = fromDisk && !isLegacyAsaSeed ? fromDisk : createSeedDatabase();
  globalThis.__asaCmsDb = db;
  globalThis.__asaCmsSeedVersion = CMS_SEED_VERSION;
  if (!fromDisk || isLegacyAsaSeed) {
    await writeDiskDb(db);
  }
  return db;
}

async function saveDb(next: CmsDatabase): Promise<CmsDatabase> {
  globalThis.__asaCmsDb = next;
  const wrotePg = await writePgDb(next);
  if (!wrotePg) {
    await writeDiskDb(next);
  }
  return next;
}

export async function getPublicSnapshot() {
  const db = await getDb();
  const publishedProjects = [...db.projects]
    .filter((p) => p.published)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const highlightProjects = publishedProjects.filter((p) => p.highlight);

  const publishedLore = [...db.loreCards]
    .filter((c) => c.published)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c, idx) => ({ ...c, n: idx + 1 }));

  return {
    siteContent: db.siteContent,
    projects: publishedProjects,
    highlightProjects: highlightProjects.length ? highlightProjects : publishedProjects,
    loreCards: publishedLore,
  };
}

export async function getProjectBySlug(slug: string, includeDrafts = false) {
  const db = await getDb();
  const ordered = [...db.projects]
    .filter((p) => includeDrafts || p.published)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const idx = ordered.findIndex(
    (p) => p.slug.toLowerCase() === slug.toLowerCase()
  );
  if (idx < 0) {
    return { project: null, nextProject: null };
  }
  const project = ordered[idx] ?? null;
  const nextProject =
    ordered.length > 0 ? ordered[(idx + 1) % ordered.length] ?? null : null;
  return { project, nextProject };
}

export async function getAdminSnapshot(): Promise<CmsDatabase> {
  const db = await getDb();
  return {
    ...db,
    projects: [...db.projects].sort((a, b) => a.sortOrder - b.sortOrder),
    loreCards: [...db.loreCards].sort((a, b) => a.sortOrder - b.sortOrder),
    inquiries: [...db.inquiries].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    ),
  };
}

export async function upsertProject(input: CmsProject): Promise<CmsProject> {
  const db = await getDb();
  const idx = db.projects.findIndex((p) => p.id === input.id);
  const record: CmsProject = {
    ...input,
    thumb: input.thumb || input.image,
    updatedAt: new Date().toISOString(),
  };

  const projects =
    idx >= 0
      ? db.projects.map((p, i) => (i === idx ? record : p))
      : [...db.projects, { ...record, sortOrder: db.projects.length }];

  await saveDb({ ...db, projects });
  return record;
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDb();
  const projects = db.projects
    .filter((p) => p.id !== id)
    .map((p, idx) => ({ ...p, sortOrder: idx }));
  await saveDb({ ...db, projects });
}

export async function reorderProjects(orderedIds: string[]): Promise<void> {
  const db = await getDb();
  const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
  const projects = [...db.projects]
    .sort(
      (a, b) =>
        (orderMap.get(a.id) ?? a.sortOrder) -
        (orderMap.get(b.id) ?? b.sortOrder)
    )
    .map((p, idx) => ({ ...p, sortOrder: idx }));
  await saveDb({ ...db, projects });
}

export async function toggleProjectFlag(
  id: string,
  field: "published" | "highlight"
): Promise<CmsProject | null> {
  const db = await getDb();
  let updated: CmsProject | null = null;
  const projects = db.projects.map((p) => {
    if (p.id !== id) return p;
    updated = {
      ...p,
      [field]: !p[field],
      updatedAt: new Date().toISOString(),
    };
    return updated;
  });
  await saveDb({ ...db, projects });
  return updated;
}

export async function upsertLoreCard(input: CmsLoreCard): Promise<CmsLoreCard> {
  const db = await getDb();
  const idx = db.loreCards.findIndex((c) => c.id === input.id);
  const loreCards =
    idx >= 0
      ? db.loreCards.map((c, i) => (i === idx ? input : c))
      : [
          ...db.loreCards,
          {
            ...input,
            sortOrder: db.loreCards.length,
            n: db.loreCards.length + 1,
          },
        ];

  const normalized = loreCards
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c, i) => ({ ...c, sortOrder: i, n: i + 1 }));

  await saveDb({ ...db, loreCards: normalized });
  return normalized.find((c) => c.id === input.id) ?? input;
}

export async function deleteLoreCard(id: string): Promise<void> {
  const db = await getDb();
  const loreCards = db.loreCards
    .filter((c) => c.id !== id)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c, idx) => ({ ...c, sortOrder: idx, n: idx + 1 }));
  await saveDb({ ...db, loreCards });
}

export async function reorderLoreCards(orderedIds: string[]): Promise<void> {
  const db = await getDb();
  const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
  const loreCards = [...db.loreCards]
    .sort(
      (a, b) =>
        (orderMap.get(a.id) ?? a.sortOrder) -
        (orderMap.get(b.id) ?? b.sortOrder)
    )
    .map((c, idx) => ({ ...c, sortOrder: idx, n: idx + 1 }));
  await saveDb({ ...db, loreCards });
}

export async function updateSiteContent(
  siteContent: CmsSiteContent
): Promise<CmsSiteContent> {
  const db = await getDb();
  await saveDb({ ...db, siteContent });
  return siteContent;
}

export async function createInquiry(input: InquiryInput): Promise<CmsInquiry> {
  const db = await getDb();
  const inquiry: CmsInquiry = {
    ...input,
    id: `inq-${crypto.randomUUID()}`,
    status: "new",
    createdAt: new Date().toISOString(),
  };
  await saveDb({ ...db, inquiries: [inquiry, ...db.inquiries] });
  return inquiry;
}

export async function updateInquiryStatus(
  id: string,
  status: "new" | "reviewed" | "archived"
): Promise<void> {
  const db = await getDb();
  const inquiries = db.inquiries.map((inq) =>
    inq.id === id ? { ...inq, status } : inq
  );
  await saveDb({ ...db, inquiries });
}

export async function deleteInquiry(id: string): Promise<void> {
  const db = await getDb();
  const inquiries = db.inquiries.filter((inq) => inq.id !== id);
  await saveDb({ ...db, inquiries });
}

export async function resetCmsDatabase(): Promise<CmsDatabase> {
  const fresh = createSeedDatabase();
  return saveDb(fresh);
}
