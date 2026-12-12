import { Prisma, type PrismaClient } from "@prisma/client";
import { readServerEnv } from "../config/env.server.js";
import {
  ASA_ABOUT_SECTIONS,
  ASA_CONTACT_DATA,
  ASA_HOME_CONTENT,
  ASA_LORE_CARDS,
  ASA_SKILLS,
  ASA_WORK,
} from "../data/seed-data.js";
import { getPrismaClient } from "../db/prisma.server.js";
import {
  cmsDatabaseSchema,
  cmsSiteContentSchema,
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
        categories: p.details.categories ?? [],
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
        links: p.details.links ?? [],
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
      skills: ASA_SKILLS.map((sk) => ({ ...sk })),
      contact: {
        headline: ASA_CONTACT_DATA.headline,
        subline: ASA_CONTACT_DATA.subline,
        experienceSummary: ASA_CONTACT_DATA.experienceSummary,
        location: ASA_CONTACT_DATA.location,
        githubUrl: ASA_CONTACT_DATA.githubUrl,
        linkedinUrl: ASA_CONTACT_DATA.linkedinUrl,
        portfolioUrl: ASA_CONTACT_DATA.portfolioUrl,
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

function toProjectJsonFields(p: CmsProject) {
  return {
    slug: p.slug,
    client: p.client,
    project: p.project,
    extra: p.extra ?? null,
    image: p.image,
    thumb: p.thumb || p.image,
    cat: p.cat,
    highlight: p.highlight,
    published: p.published,
    sortOrder: p.sortOrder,
    vimeo:
      p.vimeo === null
        ? Prisma.JsonNull
        : (p.vimeo as unknown as Prisma.InputJsonValue),
    details: p.details as unknown as Prisma.InputJsonValue,
    updatedAt: p.updatedAt ? new Date(p.updatedAt) : new Date(),
  };
}

async function ensurePrismaSeeded(
  prisma: PrismaClient,
  forceReset = false
): Promise<void> {
  if (!forceReset) {
    const siteRow = await prisma.siteContent.findUnique({ where: { id: "primary" } });
    // Once initialized (`siteRow` exists), respect intentional deletions even if all projects/cards are deleted.
    if (siteRow) {
      return;
    }
  }

  const seed = createSeedDatabase();
  await prisma.$transaction(async (tx) => {
    if (forceReset) {
      await tx.project.deleteMany();
      await tx.loreCard.deleteMany();
      await tx.inquiry.deleteMany();
      await tx.siteContent.deleteMany();
    }

    const existingProjects = await tx.project.count();
    if (existingProjects === 0) {
      await tx.project.createMany({
        data: seed.projects.map((p) => ({
          id: p.id,
          ...toProjectJsonFields(p),
        })),
      });
    }

    const existingLore = await tx.loreCard.count();
    if (existingLore === 0) {
      await tx.loreCard.createMany({
        data: seed.loreCards.map((c) => ({
          id: c.id,
          n: c.n,
          title: c.title,
          src: c.src,
          w: c.w,
          h: c.h,
          published: c.published,
          sortOrder: c.sortOrder,
        })),
      });
    }

    await tx.siteContent.upsert({
      where: { id: "primary" },
      create: {
        id: "primary",
        home: seed.siteContent.home as unknown as Prisma.InputJsonValue,
        seo: seed.siteContent.seo as unknown as Prisma.InputJsonValue,
        aboutSections: seed.siteContent
          .aboutSections as unknown as Prisma.InputJsonValue,
        contact: {
          ...seed.siteContent.contact,
          skills: seed.siteContent.skills,
        } as unknown as Prisma.InputJsonValue,
      },
      update: forceReset
        ? {
            home: seed.siteContent.home as unknown as Prisma.InputJsonValue,
            seo: seed.siteContent.seo as unknown as Prisma.InputJsonValue,
            aboutSections: seed.siteContent
              .aboutSections as unknown as Prisma.InputJsonValue,
            contact: {
              ...seed.siteContent.contact,
              skills: seed.siteContent.skills,
            } as unknown as Prisma.InputJsonValue,
          }
        : {},
    });
  });
}

async function readPrismaDb(prisma: PrismaClient): Promise<CmsDatabase> {
  await ensurePrismaSeeded(prisma, false);

  const [projectRows, loreRows, siteRow, inquiryRows] = await Promise.all([
    prisma.project.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.loreCard.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.siteContent.findUnique({ where: { id: "primary" } }),
    prisma.inquiry.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  const fallbackSite = createSeedDatabase().siteContent;

  const db: CmsDatabase = {
    projects: projectRows.map((r) => ({
      id: r.id,
      slug: r.slug,
      client: r.client,
      project: r.project,
      extra: r.extra ?? undefined,
      image: r.image,
      thumb: r.thumb || r.image,
      cat: (r.cat.length ? r.cat : ["production"]) as CmsProject["cat"],
      highlight: r.highlight,
      published: r.published,
      sortOrder: r.sortOrder,
      vimeo: (r.vimeo as CmsProject["vimeo"]) ?? null,
      details: r.details as CmsProject["details"],
      updatedAt: r.updatedAt.toISOString(),
    })),
    loreCards: loreRows.map((c) => ({
      id: c.id,
      n: c.n,
      title: c.title,
      src: c.src,
      w: c.w,
      h: c.h,
      published: c.published,
      sortOrder: c.sortOrder,
    })),
    siteContent: siteRow
      ? cmsSiteContentSchema.parse({
          home: siteRow.home,
          seo: siteRow.seo,
          aboutSections: siteRow.aboutSections,
          skills:
            (siteRow.contact as { skills?: unknown } | null)?.skills ??
            ASA_SKILLS,
          contact: siteRow.contact,
        })
      : fallbackSite,
    inquiries: inquiryRows.map((inq) => ({
      id: inq.id,
      name: inq.name,
      email: inq.email,
      brand: inq.brand,
      scope: inq.scope,
      budget: inq.budget,
      message: inq.message,
      status: inq.status as CmsInquiry["status"],
      createdAt: inq.createdAt.toISOString(),
    })),
  };

  globalThis.__asaStorageMode = "postgres";
  return db;
}

export async function seedDatabaseWithPrisma(): Promise<{
  projects: number;
  loreCards: number;
}> {
  const prisma = await getPrismaClient();
  if (!prisma) {
    throw new Error("DATABASE_URL is not configured.");
  }
  await ensurePrismaSeeded(prisma, false);
  const [projects, loreCards] = await Promise.all([
    prisma.project.count(),
    prisma.loreCard.count(),
  ]);
  return { projects, loreCards };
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
  const prisma = await getPrismaClient();
  if (prisma) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      globalThis.__asaStorageMode = "postgres";
      return { mode: "postgres", dirLabel: "Prisma + PostgreSQL" };
    } catch {
      // Fall through if DB unreachable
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
  const prisma = await getPrismaClient();
  if (prisma) {
    return readPrismaDb(prisma);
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

async function saveDiskOrMemoryDb(next: CmsDatabase): Promise<CmsDatabase> {
  globalThis.__asaCmsDb = next;
  await writeDiskDb(next);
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
  const prisma = await getPrismaClient();
  if (prisma) {
    await ensurePrismaSeeded(prisma, false);
    const existing = await prisma.project.findUnique({ where: { id: input.id } });
    const count = await prisma.project.count();
    const record: CmsProject = {
      ...input,
      thumb: input.thumb || input.image,
      sortOrder: existing ? input.sortOrder : count,
      updatedAt: new Date().toISOString(),
    };
    await prisma.project.upsert({
      where: { id: record.id },
      create: {
        id: record.id,
        ...toProjectJsonFields(record),
      },
      update: toProjectJsonFields(record),
    });
    return record;
  }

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

  await saveDiskOrMemoryDb({ ...db, projects });
  return record;
}

export async function deleteProject(id: string): Promise<void> {
  const prisma = await getPrismaClient();
  if (prisma) {
    await prisma.project.deleteMany({ where: { id } });
    const remaining = await prisma.project.findMany({
      orderBy: { sortOrder: "asc" },
    });
    await prisma.$transaction(
      remaining.map((p, idx) =>
        prisma.project.update({
          where: { id: p.id },
          data: { sortOrder: idx },
        })
      )
    );
    return;
  }

  const db = await getDb();
  const projects = db.projects
    .filter((p) => p.id !== id)
    .map((p, idx) => ({ ...p, sortOrder: idx }));
  await saveDiskOrMemoryDb({ ...db, projects });
}

export async function reorderProjects(orderedIds: string[]): Promise<void> {
  const prisma = await getPrismaClient();
  if (prisma) {
    const all = await prisma.project.findMany({ orderBy: { sortOrder: "asc" } });
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
    const sorted = [...all].sort(
      (a, b) =>
        (orderMap.get(a.id) ?? a.sortOrder) -
        (orderMap.get(b.id) ?? b.sortOrder)
    );
    await prisma.$transaction(
      sorted.map((p, idx) =>
        prisma.project.update({
          where: { id: p.id },
          data: { sortOrder: idx },
        })
      )
    );
    return;
  }

  const db = await getDb();
  const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
  const projects = [...db.projects]
    .sort(
      (a, b) =>
        (orderMap.get(a.id) ?? a.sortOrder) -
        (orderMap.get(b.id) ?? b.sortOrder)
    )
    .map((p, idx) => ({ ...p, sortOrder: idx }));
  await saveDiskOrMemoryDb({ ...db, projects });
}

export async function toggleProjectFlag(
  id: string,
  field: "published" | "highlight"
): Promise<CmsProject | null> {
  const prisma = await getPrismaClient();
  if (prisma) {
    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) return null;
    const nextVal = !existing[field];
    const updated = await prisma.project.update({
      where: { id },
      data: {
        [field]: nextVal,
        updatedAt: new Date(),
      },
    });
    return {
      id: updated.id,
      slug: updated.slug,
      client: updated.client,
      project: updated.project,
      extra: updated.extra ?? undefined,
      image: updated.image,
      thumb: updated.thumb || updated.image,
      cat: (updated.cat.length ? updated.cat : ["production"]) as CmsProject["cat"],
      highlight: updated.highlight,
      published: updated.published,
      sortOrder: updated.sortOrder,
      vimeo: (updated.vimeo as CmsProject["vimeo"]) ?? null,
      details: updated.details as CmsProject["details"],
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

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
  await saveDiskOrMemoryDb({ ...db, projects });
  return updated;
}

export async function upsertLoreCard(input: CmsLoreCard): Promise<CmsLoreCard> {
  const prisma = await getPrismaClient();
  if (prisma) {
    await ensurePrismaSeeded(prisma, false);
    const count = await prisma.loreCard.count();
    const existing = await prisma.loreCard.findUnique({ where: { id: input.id } });
    const sortOrder = existing ? input.sortOrder : count;
    await prisma.loreCard.upsert({
      where: { id: input.id },
      create: {
        id: input.id,
        n: existing ? input.n : count + 1,
        title: input.title,
        src: input.src,
        w: input.w,
        h: input.h,
        published: input.published,
        sortOrder,
      },
      update: {
        n: input.n,
        title: input.title,
        src: input.src,
        w: input.w,
        h: input.h,
        published: input.published,
        sortOrder,
      },
    });

    const all = await prisma.loreCard.findMany({ orderBy: { sortOrder: "asc" } });
    await prisma.$transaction(
      all.map((c, idx) =>
        prisma.loreCard.update({
          where: { id: c.id },
          data: { sortOrder: idx, n: idx + 1 },
        })
      )
    );
    const saved = await prisma.loreCard.findUnique({ where: { id: input.id } });
    return saved ?? input;
  }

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

  await saveDiskOrMemoryDb({ ...db, loreCards: normalized });
  return normalized.find((c) => c.id === input.id) ?? input;
}

export async function deleteLoreCard(id: string): Promise<void> {
  const prisma = await getPrismaClient();
  if (prisma) {
    await prisma.loreCard.deleteMany({ where: { id } });
    const remaining = await prisma.loreCard.findMany({
      orderBy: { sortOrder: "asc" },
    });
    await prisma.$transaction(
      remaining.map((c, idx) =>
        prisma.loreCard.update({
          where: { id: c.id },
          data: { sortOrder: idx, n: idx + 1 },
        })
      )
    );
    return;
  }

  const db = await getDb();
  const loreCards = db.loreCards
    .filter((c) => c.id !== id)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c, idx) => ({ ...c, sortOrder: idx, n: idx + 1 }));
  await saveDiskOrMemoryDb({ ...db, loreCards });
}

export async function reorderLoreCards(orderedIds: string[]): Promise<void> {
  const prisma = await getPrismaClient();
  if (prisma) {
    const all = await prisma.loreCard.findMany({ orderBy: { sortOrder: "asc" } });
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
    const sorted = [...all].sort(
      (a, b) =>
        (orderMap.get(a.id) ?? a.sortOrder) -
        (orderMap.get(b.id) ?? b.sortOrder)
    );
    await prisma.$transaction(
      sorted.map((c, idx) =>
        prisma.loreCard.update({
          where: { id: c.id },
          data: { sortOrder: idx, n: idx + 1 },
        })
      )
    );
    return;
  }

  const db = await getDb();
  const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
  const loreCards = [...db.loreCards]
    .sort(
      (a, b) =>
        (orderMap.get(a.id) ?? a.sortOrder) -
        (orderMap.get(b.id) ?? b.sortOrder)
    )
    .map((c, idx) => ({ ...c, sortOrder: idx, n: idx + 1 }));
  await saveDiskOrMemoryDb({ ...db, loreCards });
}

export async function updateSiteContent(
  siteContent: CmsSiteContent
): Promise<CmsSiteContent> {
  const prisma = await getPrismaClient();
  if (prisma) {
    await prisma.siteContent.upsert({
      where: { id: "primary" },
      create: {
        id: "primary",
        home: siteContent.home as unknown as Prisma.InputJsonValue,
        seo: siteContent.seo as unknown as Prisma.InputJsonValue,
        aboutSections:
          siteContent.aboutSections as unknown as Prisma.InputJsonValue,
        contact: {
          ...siteContent.contact,
          skills: siteContent.skills,
        } as unknown as Prisma.InputJsonValue,
      },
      update: {
        home: siteContent.home as unknown as Prisma.InputJsonValue,
        seo: siteContent.seo as unknown as Prisma.InputJsonValue,
        aboutSections:
          siteContent.aboutSections as unknown as Prisma.InputJsonValue,
        contact: {
          ...siteContent.contact,
          skills: siteContent.skills,
        } as unknown as Prisma.InputJsonValue,
      },
    });
    return siteContent;
  }

  const db = await getDb();
  await saveDiskOrMemoryDb({ ...db, siteContent });
  return siteContent;
}

export async function createInquiry(input: InquiryInput): Promise<CmsInquiry> {
  const inquiry: CmsInquiry = {
    ...input,
    id: `inq-${crypto.randomUUID()}`,
    status: "new",
    createdAt: new Date().toISOString(),
  };

  const prisma = await getPrismaClient();
  if (prisma) {
    await prisma.inquiry.create({
      data: {
        id: inquiry.id,
        name: inquiry.name,
        email: inquiry.email,
        brand: inquiry.brand,
        scope: inquiry.scope,
        budget: inquiry.budget,
        message: inquiry.message,
        status: inquiry.status,
        createdAt: new Date(inquiry.createdAt),
      },
    });
    return inquiry;
  }

  const db = await getDb();
  await saveDiskOrMemoryDb({ ...db, inquiries: [inquiry, ...db.inquiries] });
  return inquiry;
}

export async function updateInquiryStatus(
  id: string,
  status: "new" | "reviewed" | "archived"
): Promise<void> {
  const prisma = await getPrismaClient();
  if (prisma) {
    await prisma.inquiry.updateMany({
      where: { id },
      data: { status },
    });
    return;
  }

  const db = await getDb();
  const inquiries = db.inquiries.map((inq) =>
    inq.id === id ? { ...inq, status } : inq
  );
  await saveDiskOrMemoryDb({ ...db, inquiries });
}

export async function deleteInquiry(id: string): Promise<void> {
  const prisma = await getPrismaClient();
  if (prisma) {
    await prisma.inquiry.deleteMany({ where: { id } });
    return;
  }

  const db = await getDb();
  const inquiries = db.inquiries.filter((inq) => inq.id !== id);
  await saveDiskOrMemoryDb({ ...db, inquiries });
}

export async function resetCmsDatabase(): Promise<CmsDatabase> {
  const prisma = await getPrismaClient();
  if (prisma) {
    await ensurePrismaSeeded(prisma, true);
    return readPrismaDb(prisma);
  }

  const fresh = createSeedDatabase();
  return saveDiskOrMemoryDb(fresh);
}
