import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createInquiry,
  deleteProject,
  getAdminSnapshot,
  getProjectBySlug,
  getPublicSnapshot,
  resetCmsDatabase,
  toggleProjectFlag,
  updateInquiryStatus,
  upsertProject,
} from "@backend/src/store/cms-store.server";
import {
  cloudinaryUploadSchema,
  inquiryInputSchema,
  parseVimeoId,
} from "@backend/src/schemas/cms-types";
import {
  createCloudinaryUploadSignature,
  deleteMediaAsset,
  deleteUnusedCloudinaryUrls,
  extractCloudinaryPublicId,
  getCloudinaryStatus,
  resolveCloudinaryFolder,
  toCloudinaryTransformedUrl,
  uploadMediaAsset,
} from "@backend/src/services/cloudinary.server";
import {
  isProductionMode,
  readServerEnv,
  runWithRuntimeEnv,
} from "@backend/src/config/env.server";
import { optimizeCdnImage } from "@frontend/lib/cdn";
import { buildPageHead, buildPortfolioJsonLd } from "@frontend/lib/seo";

describe("CMS types & helpers", () => {
  it("extracts numeric Vimeo IDs from IDs or URLs", () => {
    expect(parseVimeoId("1115773154")).toBe("1115773154");
    expect(parseVimeoId("https://vimeo.com/1115773154")).toBe("1115773154");
    expect(parseVimeoId("https://player.vimeo.com/video/1080168183?h=abc")).toBe(
      "1080168183"
    );
    expect(parseVimeoId("")).toBeNull();
    expect(parseVimeoId("not-a-vimeo-url")).toBeNull();
  });

  it("validates brief submissions via inquiryInputSchema", () => {
    const valid = inquiryInputSchema.safeParse({
      name: "Alex Rivera",
      email: "alex@studio.com",
      brand: "Studio Test",
      scope: "Production + Creative Direction",
      budget: "$50k – $100k",
      message: "Looking to produce a global launch film in Q3.",
    });
    expect(valid.success).toBe(true);

    const invalid = inquiryInputSchema.safeParse({
      name: "A",
      email: "bad-email",
      scope: "Production",
      budget: "TBD",
      message: "short",
    });
    expect(invalid.success).toBe(false);
  });

  it("injects Cloudinary f_auto,q_auto transforms and leaves local/other URLs intact", () => {
    const raw =
      "https://res.cloudinary.com/demo/image/upload/v1700000000/portfolio/cover.jpg";
    expect(toCloudinaryTransformedUrl(raw, 600)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_600,c_limit/v1700000000/portfolio/cover.jpg"
    );
    expect(optimizeCdnImage(raw, 960)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_960,c_limit/v1700000000/portfolio/cover.jpg"
    );
    expect(optimizeCdnImage("/projects/moodest.svg", 480)).toBe(
      "/projects/moodest.svg"
    );
  });

  it("validates upload payloads and supports inline fallback when Cloudinary env is unset", async () => {
    const tinyPng =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    expect(
      cloudinaryUploadSchema.safeParse({ dataUrl: tinyPng, folder: "portfolio" })
        .success
    ).toBe(true);
    expect(
      cloudinaryUploadSchema.safeParse({ dataUrl: "https://example.com/a.png" })
        .success
    ).toBe(false);

    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "");
    vi.stubEnv("CLOUDINARY_API_KEY", "");
    vi.stubEnv("CLOUDINARY_API_SECRET", "");
    vi.stubEnv("CLOUDINARY_UPLOAD_PRESET", "");
    try {
      const status = await getCloudinaryStatus();
      expect(status.configured).toBe(false);
      const uploaded = await uploadMediaAsset({
        dataUrl: tinyPng,
        fileName: "tiny.png",
        folder: "portfolio/test",
        width: 1,
        height: 1,
      });
      expect(uploaded.storage).toBe("inline");
      expect(uploaded.url).toBe(tinyPng);
      expect(uploaded.width).toBe(1);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("builds canonical SEO meta tags and Person JSON-LD structured data", () => {
    const head = buildPageHead({
      title: "Work — Mohamed Jasil",
      description: "Featured projects by Mohamed Jasil.",
      path: "/work",
      image: "/projects/moodest.svg",
    });
    expect(head.meta.some((m) => "title" in m && m.title === "Work — Mohamed Jasil")).toBe(
      true
    );
    expect(
      head.meta.some(
        (m) =>
          "property" in m &&
          m.property === "og:image" &&
          m.content === "https://mjasilof.vercel.app/projects/moodest.svg"
      )
    ).toBe(true);
    expect(head.links[0]?.href).toBe("https://mjasilof.vercel.app/work");

    const schema = JSON.parse(buildPortfolioJsonLd()) as { "@graph": Array<{ name: string }> };
    expect(schema["@graph"].some((node) => node.name === "Mohamed Jasil")).toBe(true);
  });

  it("resolves Cloudinary base folders and runtime env bindings", async () => {
    vi.stubEnv("CLOUDINARY_FOLDER", "mjasil-portfolio");
    try {
      expect(await resolveCloudinaryFolder("portfolio/projects")).toBe(
        "mjasil-portfolio/projects"
      );
      expect(await resolveCloudinaryFolder("portfolio")).toBe(
        "mjasil-portfolio"
      );
      expect(await resolveCloudinaryFolder("gallery")).toBe(
        "mjasil-portfolio/gallery"
      );
    } finally {
      vi.unstubAllEnvs();
    }

    const fromBindings = await runWithRuntimeEnv(
      { RUNTIME_ONLY_FLAG: "enabled" },
      () => readServerEnv("RUNTIME_ONLY_FLAG")
    );
    expect(fromBindings).toBe("enabled");

    vi.stubEnv("NODE_ENV", "production");
    try {
      expect(await isProductionMode()).toBe(true);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("creates signed Cloudinary upload signatures without leaking apiSecret", async () => {
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo-cloud");
    vi.stubEnv("CLOUDINARY_API_KEY", "123456");
    vi.stubEnv("CLOUDINARY_API_SECRET", "super-secret-value");
    vi.stubEnv("CLOUDINARY_FOLDER", "mjasil-portfolio");
    try {
      const sig = await createCloudinaryUploadSignature("portfolio/projects");
      expect(sig.mode).toBe("signed");
      expect(sig.cloudName).toBe("demo-cloud");
      expect(sig.folder).toBe("mjasil-portfolio/projects");
      expect(sig.apiKey).toBe("123456");
      expect(sig.signature).toMatch(/^[a-f0-9]{40}$/);
      expect(JSON.stringify(sig)).not.toContain("super-secret-value");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

const TEST_CMS_DIR = path.join(os.tmpdir(), "mjasil-cms-vitest");

describe("CMS store CRUD", () => {
  beforeEach(async () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("CMS_DATA_DIR", TEST_CMS_DIR);
    await resetCmsDatabase();
  });

  afterEach(async () => {
    try {
      await resetCmsDatabase();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("seeds public snapshot with published projects and lore cards", async () => {
    const snap = await getPublicSnapshot();
    expect(snap.projects.length).toBeGreaterThanOrEqual(4);
    expect(snap.projects.some((p) => p.slug === "moodest")).toBe(true);
    expect(snap.loreCards.length).toBeGreaterThanOrEqual(5);
    expect(snap.siteContent.home.logo).toBe("/jasil-portrait.png");
  });

  it("creates, drafts/publishes, and deletes a project with preview gating", async () => {
    const saved = await upsertProject({
      id: "proj-test-campaign",
      slug: "test-campaign",
      client: "Test Client",
      project: "Launch Film",
      image: "https://example.com/cover.jpg",
      thumb: "https://example.com/thumb.jpg",
      cat: ["production", "creative"],
      highlight: true,
      published: false,
      sortOrder: 0,
      vimeo: null,
      details: {
        relevance: "Editorial relevance statement.",
        categories: [],
        services: [["Direction", "Production"]],
        credits: [["Director", "ASA Studio"]],
        slides: [],
        links: [{ label: "Live Site", url: "https://example.com" }],
      },
      updatedAt: new Date().toISOString(),
    });

    expect(saved.slug).toBe("test-campaign");

    // Draft hidden from public lookup, visible with includeDrafts
    expect((await getProjectBySlug("test-campaign", false)).project).toBeNull();
    const preview = await getProjectBySlug("test-campaign", true);
    expect(preview.project?.client).toBe("Test Client");

    // Publish toggle exposes it publicly
    await toggleProjectFlag(saved.id, "published");
    const published = await getProjectBySlug("test-campaign", false);
    expect(published.project?.published).toBe(true);

    // Delete removes it cleanly
    await deleteProject(saved.id);
    expect((await getProjectBySlug("test-campaign", true)).project).toBeNull();
  });

  it("creates and updates inquiry statuses", async () => {
    const created = await createInquiry({
      name: "Jordan Lee",
      email: "jordan@brand.io",
      brand: "Brand Co",
      scope: "Creative Direction",
      budget: "$100k – $250k",
      message: "Need a multi-market campaign film and visual identity rollout.",
    });

    expect(created.status).toBe("new");

    await updateInquiryStatus(created.id, "reviewed");
    const adminSnap = await getAdminSnapshot();
    const found = adminSnap.inquiries.find((i) => i.id === created.id);
    expect(found?.status).toBe("reviewed");
  });

  it("extracts Cloudinary public IDs across transform variants and destroys unused assets", async () => {
    expect(
      extractCloudinaryPublicId(
        "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1796137033/mjasil-portfolio/projects/rhna4vbwtfxwdlsxcbkl.jpg"
      )
    ).toBe("mjasil-portfolio/projects/rhna4vbwtfxwdlsxcbkl");

    expect(
      extractCloudinaryPublicId(
        "https://res.cloudinary.com/smyenhjq/image/upload/w_600,c_limit/mjasil-portfolio/stills/screen-1.webp",
        "smyenhjq"
      )
    ).toBe("mjasil-portfolio/stills/screen-1");

    expect(
      extractCloudinaryPublicId(
        "https://res.cloudinary.com/othercloud/image/upload/v1/a.png",
        "smyenhjq"
      )
    ).toBeNull();
    expect(extractCloudinaryPublicId("/projects/lms.svg")).toBeNull();

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ result: "ok" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    const prevFetch = globalThis.fetch;
    globalThis.fetch = fetchMock as typeof fetch;

    try {
      await runWithRuntimeEnv(
        {
          CLOUDINARY_CLOUD_NAME: "smyenhjq",
          CLOUDINARY_API_KEY: "test-key",
          CLOUDINARY_API_SECRET: "test-secret",
        },
        async () => {
          const single = await deleteMediaAsset(
            "https://res.cloudinary.com/smyenhjq/image/upload/v1796137033/mjasil-portfolio/stills/old.png"
          );
          expect(single.deleted).toBe(true);
          expect(single.publicId).toBe("mjasil-portfolio/stills/old");

          // Only deletes URLs whose public_id is no longer active anywhere else in CMS
          const cleaned = await deleteUnusedCloudinaryUrls(
            [
              "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v1/mjasil-portfolio/stills/keep.png",
              "https://res.cloudinary.com/smyenhjq/image/upload/f_auto,q_auto/v2/mjasil-portfolio/stills/remove.png",
            ],
            new Set([
              "https://res.cloudinary.com/smyenhjq/image/upload/v1/mjasil-portfolio/stills/keep.png",
            ])
          );
          expect(cleaned).toHaveLength(1);
          expect(cleaned[0]?.publicId).toBe("mjasil-portfolio/stills/remove");
        }
      );
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      globalThis.fetch = prevFetch;
    }
  });
});
