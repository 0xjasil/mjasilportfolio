import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { CloudinaryUploadField } from "@frontend/admin/components/CloudinaryUploadField";
import {
  cmsQueryKeys,
  deleteMediaFn,
  getAdminCmsFn,
  saveProjectFn,
} from "@frontend/lib/cms-api";
import { parseVimeoId, type CmsProject } from "@frontend/types/cms-types";
import {
  DEFAULT_PROJECT_CATEGORIES,
  projectCategories,
} from "@frontend/lib/case-labels";
import { LazyImage } from "@frontend/components/Motion";

function StillPreview({
  src,
  alt,
  widthHint,
}: {
  src: string;
  alt: string;
  widthHint: number;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div className="flex aspect-[16/10] w-full items-center justify-center border border-destructive/50 bg-[var(--asa-black)] p-3 text-center text-[10px] uppercase text-destructive">
        <span>
          Preview failed to load. Re-upload this still or open{" "}
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="underline text-[var(--asa-white)]"
          >
            the image
          </a>
        </span>
      </div>
    );
  }

  return (
    <LazyImage
      src={src}
      alt={alt}
      widthHint={widthHint}
      onError={() => setFailed(true)}
      className="aspect-[16/10] w-full object-cover object-top"
    />
  );
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const NEW_PROJECT_DRAFT_KEY = "mjasil_admin_new_project_draft";

function readNewProjectDraft(): CmsProject | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(NEW_PROJECT_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as CmsProject) : null;
  } catch {
    return null;
  }
}

function clearNewProjectDraft() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(NEW_PROJECT_DRAFT_KEY);
  } catch {
    // ignore storage failures
  }
}

export function AdminProjectEditorPage({ id }: { id: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data } = useSuspenseQuery({
    queryKey: cmsQueryKeys.adminDashboard,
    queryFn: () => getAdminCmsFn(),
  });

  const existing =
    id === "new" ? null : data.projects.find((p) => p.id === id) ?? null;

  const [form, setForm] = useState<CmsProject>(() => {
    if (existing) return existing;
    if (id === "new") {
      const draft = readNewProjectDraft();
      if (draft) return draft;
    }
    return {
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      slug: "",
      client: "",
      project: "",
      extra: "",
      image: "",
      thumb: "",
      cat: ["production"],
      highlight: true,
      published: true,
      sortOrder: data.projects.length,
      vimeo: null,
      details: {
        relevance: "",
        categories: [],
        services: [[]],
        credits: [[]],
        slides: [],
        stills: [],
        links: [],
      },
      updatedAt: new Date().toISOString(),
    };
  });

  const [vimeoInput, setVimeoInput] = useState(form.vimeo?.url ?? "");
  const [vimeoVertical, setVimeoVertical] = useState(
    !!form.vimeo?.vertical
  );
  const [servicesText, setServicesText] = useState(
    (form.details.services[0] ?? []).join("\n")
  );
  const [creditsText, setCreditsText] = useState(
    form.details.credits.map((group) => group.join("\n")).join("\n\n")
  );
  const [linksText, setLinksText] = useState(
    (form.details.links ?? [])
      .map((link) => `${link.label} | ${link.url}`)
      .join("\n")
  );
  const initialStills = form.details.stills?.length
    ? form.details.stills
    : form.details.slides
        .filter((s) => s.type === "stills")
        .flatMap((s) => (s.images ?? []).map((img) => img.src));

  const [newCategory, setNewCategory] = useState("");
  const [stillSlots, setStillSlots] = useState<string[]>(initialStills);
  const [showBulkStills, setShowBulkStills] = useState(false);
  const [deletingStillIdx, setDeletingStillIdx] = useState<number | null>(null);
  const [activeUploads, setActiveUploads] = useState(0);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Starting list plus every category already used by another project.
  const categoryChoices = useMemo(() => {
    const names = new Set<string>(DEFAULT_PROJECT_CATEGORIES);
    for (const p of data.projects) {
      for (const name of projectCategories(p)) names.add(name);
    }
    for (const name of form.details.categories ?? []) names.add(name);
    return [...names];
  }, [data.projects, form.details.categories]);

  const toggleDetailsCategory = (name: string) => {
    setForm((prev) => {
      const current = prev.details.categories ?? [];
      const next = current.includes(name)
        ? current.filter((c) => c !== name)
        : [...current, name];
      return { ...prev, details: { ...prev.details, categories: next } };
    });
  };

  const addDetailsCategory = () => {
    const name = newCategory.trim();
    if (!name) return;
    setForm((prev) => {
      const current = prev.details.categories ?? [];
      if (current.includes(name)) return prev;
      return {
        ...prev,
        details: { ...prev.details, categories: [...current, name] },
      };
    });
    setNewCategory("");
  };

  const formRef = useRef(form);
  formRef.current = form;
  const stillsRef = useRef(stillSlots);
  stillsRef.current = stillSlots;

  useEffect(() => {
    if (id !== "new" || typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(NEW_PROJECT_DRAFT_KEY, JSON.stringify(form));
    } catch {
      // ignore storage failures
    }
  }, [id, form]);

  const buildPayload = (base: CmsProject, nextStills = stillSlots): CmsProject => {
    const parsedVimeoId = parseVimeoId(vimeoInput);
    const servicesList = servicesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const creditsGroups = creditsText
      .split(/\n\s*\n/)
      .map((block) =>
        block
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
      )
      .filter((g) => g.length > 0);
    const linksList = linksText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label = "", ...rest] = line.split("|");
        const url = rest.join("|").trim();
        return { label: label.trim() || url, url };
      })
      .filter((link) => link.url.length > 0);
    const stillsList = nextStills
      .map((s) => s.trim())
      .filter(Boolean);

    const safeSlug = slugify(base.slug) || slugify(base.client) || base.id;
    const coverImage = base.image.trim();

    const nonStillsSlides = base.details.slides.filter(
      (sl) => sl.type !== "stills"
    );
    const nextSlides = stillsList.length
      ? [
          ...nonStillsSlides,
          {
            type: "stills" as const,
            images: stillsList.map((src, idx) => ({
              src,
              alt: `${base.client || "Project"} still ${idx + 1}`,
            })),
          },
        ]
      : nonStillsSlides;

    return {
      ...base,
      slug: safeSlug,
      image: coverImage,
      thumb: base.thumb.trim() || coverImage,
      vimeo: parsedVimeoId
        ? {
            id: parsedVimeoId,
            url: vimeoInput.trim().startsWith("http")
              ? vimeoInput.trim()
              : `https://vimeo.com/${parsedVimeoId}`,
            thumb: base.vimeo?.thumb || base.thumb || coverImage,
            vertical: vimeoVertical,
            start: base.vimeo?.start ?? 0,
          }
        : null,
      details: {
        ...base.details,
        categories: (base.details.categories ?? [])
          .map((name) => name.trim())
          .filter(Boolean),
        slides: nextSlides,
        services: servicesList.length ? [servicesList] : [],
        credits: creditsGroups,
        links: linksList,
        stills: stillsList.length ? stillsList : undefined,
      },
      updatedAt: new Date().toISOString(),
    };
  };

  // A batch upload calls this once per file. Run the saves one after another so a
  // slow early save cannot overwrite the longer stills list saved after it.
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());

  const persistUploadedMedia = (updatedForm: CmsProject, nextStills?: string[]) => {
    if (id === "new" || !updatedForm.image.trim()) return saveChainRef.current;
    const run = saveChainRef.current.then(async () => {
      try {
        const saved = await saveProjectFn({
          data: buildPayload(updatedForm, nextStills ?? stillsRef.current),
        });
        setForm((prev) => ({ ...prev, updatedAt: saved.updatedAt }));
        setSaveMsg("Media changes synced to database.");
        await queryClient.invalidateQueries({ queryKey: ["cms"] });
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Media updated, but auto-save failed."
        );
      }
    });
    saveChainRef.current = run;
    return run;
  };

  const removeStillAt = async (idx: number) => {
    const targetUrl = stillsRef.current[idx]?.trim() ?? "";
    const nextSlots = stillsRef.current.filter((_, i) => i !== idx);
    stillsRef.current = nextSlots;
    setStillSlots(nextSlots);
    setDeletingStillIdx(idx);
    setErrorMsg(null);
    try {
      if (id !== "new" && formRef.current.image.trim()) {
        await persistUploadedMedia(formRef.current, nextSlots);
      }
      if (targetUrl.includes("res.cloudinary.com")) {
        const res = await deleteMediaFn({ url: targetUrl });
        if (res.deleted) {
          setSaveMsg("Still removed and deleted from Cloudinary CDN ✓");
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Still removed, but cloud delete failed."
      );
    } finally {
      setDeletingStillIdx(null);
    }
  };

  const moveStill = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= stillSlots.length) return;
    const next = [...stillSlots];
    const [moved] = next.splice(idx, 1);
    if (moved === undefined) return;
    next.splice(target, 0, moved);
    stillsRef.current = next;
    setStillSlots(next);
  };

  const saveMutation = useMutation({
    mutationFn: (payload: CmsProject) => saveProjectFn({ data: payload }),
    onSuccess: async () => {
      setErrorMsg(null);
      setSaveMsg("Saved and synced to portfolio.");
      if (id === "new") clearNewProjectDraft();
      await queryClient.invalidateQueries({ queryKey: ["cms"] });
      await navigate({ to: "/admin" });
    },
    onError: (err) => {
      setSaveMsg(null);
      setErrorMsg(err instanceof Error ? err.message : "Could not save project.");
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeUploads > 0) {
      setErrorMsg("Wait for image upload to finish before saving.");
      return;
    }
    if (!form.image.trim()) {
      setSaveMsg(null);
      setErrorMsg("Please upload or enter a Cover Image URL before saving.");
      return;
    }

    saveMutation.mutate(buildPayload(form));
  };

  const toggleCat = (cat: "production" | "creative") => {
    setForm((prev) => {
      const exists = prev.cat.includes(cat);
      const next = exists
        ? prev.cat.filter((c) => c !== cat)
        : [...prev.cat, cat];
      return { ...prev, cat: next.length ? next : ["production"] };
    });
  };

  const detectedVimeoId = parseVimeoId(vimeoInput);

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--asa-dim)] pb-4">
        <div>
          <Link
            to="/admin/projects"
            className="text-xs uppercase text-[var(--asa-gray)] hover:text-[var(--asa-white)]"
          >
            ← Back to Projects
          </Link>
          <h1 className="mt-2 text-base font-bold uppercase">
            {id === "new" ? "New Case Study" : `Edit: ${form.client}`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {form.slug && (
            <Link
              to="/work/$slug"
              params={{ slug: form.slug }}
              search={{ preview: true }}
              className="btn-bracket"
            >
              <span>Preview case study ↗</span>
            </Link>
          )}
          <button
            type="submit"
            disabled={saveMutation.isPending || activeUploads > 0}
            className="btn-bracket is-active"
          >
            <span>
              {activeUploads > 0
                ? "Uploading image..."
                : saveMutation.isPending
                  ? "Saving..."
                  : "Save project"}
            </span>
          </button>
        </div>
      </div>

      {saveMsg && (
        <p className="border border-[var(--asa-white)] bg-[var(--asa-faint)] p-3 text-xs">
          {saveMsg}
        </p>
      )}
      {errorMsg && (
        <p className="border border-destructive p-3 text-xs text-destructive">
          {errorMsg}
        </p>
      )}

      {/* Identity & Visibility */}
      <section className="space-y-4 border border-[var(--asa-dim)] p-5">
        <h2 className="text-xs font-bold uppercase text-[var(--asa-gray)]">
          1. Identity &amp; Placement
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Client Name *
            </span>
            <input
              required
              value={form.client}
              onChange={(e) => {
                const client = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  client,
                  slug:
                    id === "new" && !prev.slug ? slugify(client) : prev.slug,
                }));
              }}
              placeholder="e.g. MOODEST"
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Project Title *
            </span>
            <input
              required
              value={form.project}
              onChange={(e) => setForm({ ...form, project: e.target.value })}
              placeholder="e.g. E-commerce Platform"
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              URL Slug * (/work/slug)
            </span>
            <input
              required
              value={form.slug}
              onChange={(e) =>
                setForm({ ...form, slug: e.target.value.replace(/\s+/g, "-") })
              }
              placeholder="moodest"
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 font-mono text-xs focus:border-[var(--asa-white)] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Extra Suffix (optional)
            </span>
            <input
              value={form.extra ?? ""}
              onChange={(e) => setForm({ ...form, extra: e.target.value })}
              placeholder="e.g. [1] [2] [3]"
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2 text-xs uppercase">
          <div className="flex items-center gap-3">
            <span className="text-[var(--asa-gray)]">Categories:</span>
            <button
              type="button"
              className={`btn-bracket ${form.cat.includes("production") ? "is-active" : ""}`}
              onClick={() => toggleCat("production")}
            >
              <span>Production</span>
            </button>
            <button
              type="button"
              className={`btn-bracket ${form.cat.includes("creative") ? "is-active" : ""}`}
              onClick={() => toggleCat("creative")}
            >
              <span>Creative Direction</span>
            </button>
          </div>

          <button
            type="button"
            className={`btn-bracket ${form.highlight ? "is-active" : ""}`}
            onClick={() => setForm({ ...form, highlight: !form.highlight })}
          >
            <span>
              {form.highlight ? "Featured on Home ✓" : "Standard (Work only)"}
            </span>
          </button>

          <button
            type="button"
            className={`btn-bracket ${form.published ? "is-active" : ""}`}
            onClick={() => setForm({ ...form, published: !form.published })}
          >
            <span>{form.published ? "Published ✓" : "Draft"}</span>
          </button>
        </div>
      </section>

      {/* Public categories (shown instead of the names) */}
      <section className="space-y-3 border border-[var(--asa-dim)] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xs font-bold uppercase text-[var(--asa-gray)]">
            1B. Project Categories
          </h2>
          <span className="text-[10px] uppercase text-[var(--asa-gray)]">
            The site shows these in place of the client and project names
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {categoryChoices.map((name) => {
            const active = (form.details.categories ?? []).includes(name);
            return (
              <button
                key={name}
                type="button"
                className={`btn-bracket ${active ? "is-active" : ""}`}
                onClick={() => toggleDetailsCategory(name)}
              >
                <span>{active ? `${name} ✓` : name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="block min-w-[220px] flex-1">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Create a new category
            </span>
            <input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addDetailsCategory();
                }
              }}
              placeholder="e.g. Booking & Reservation Systems"
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
            />
          </label>
          <button
            type="button"
            className="btn-bracket"
            onClick={addDetailsCategory}
          >
            <span>+ Add category</span>
          </button>
        </div>

        <p className="text-[10px] text-[var(--asa-gray)]">
          {(form.details.categories ?? []).length
            ? `Order on site: ${(form.details.categories ?? []).join(" → ")}`
            : "No category picked yet. The row shows \"Selected Work\"."}
        </p>
      </section>

      {/* Media & Vimeo */}
      <section className="space-y-4 border border-[var(--asa-dim)] p-5">
        <h2 className="text-xs font-bold uppercase text-[var(--asa-gray)]">
          2. Cover Imagery &amp; Motion Video
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_220px]">
          <div className="space-y-5">
            <CloudinaryUploadField
              label="Cover Image URL *"
              required
              folder="portfolio/projects"
              ratio="16:10 / 16:9"
              value={form.image}
              showPreview={false}
              placeholder="https://res.cloudinary.com/..."
              onUploadingChange={(u) => setActiveUploads((n) => Math.max(0, n + (u ? 1 : -1)))}
              onChange={(url) =>
                setForm((prev) => ({
                  ...prev,
                  image: url,
                }))
              }
              onDeleted={() => {
                const nextForm: CmsProject = {
                  ...formRef.current,
                  image: "",
                };
                formRef.current = nextForm;
                setForm(nextForm);
              }}
              onUploaded={(res) => {
                const latest = formRef.current;
                const shouldSyncThumb =
                  !latest.thumb ||
                  latest.thumb === latest.image ||
                  latest.thumb.startsWith("/projects/");
                const nextForm: CmsProject = {
                  ...latest,
                  image: res.url,
                  thumb: shouldSyncThumb ? res.thumbUrl : latest.thumb,
                };
                formRef.current = nextForm;
                setForm(nextForm);
                void persistUploadedMedia(nextForm);
              }}
            />

            <CloudinaryUploadField
              label="Carousel Thumbnail URL (optional — auto-resized via Cloudinary)"
              folder="portfolio/thumbs"
              ratio="3:2 (1.49:1)"
              value={form.thumb}
              showPreview={false}
              placeholder="https://res.cloudinary.com/..."
              onUploadingChange={(u) => setActiveUploads((n) => Math.max(0, n + (u ? 1 : -1)))}
              onChange={(url) => setForm((prev) => ({ ...prev, thumb: url }))}
              onDeleted={() => {
                const nextForm: CmsProject = { ...formRef.current, thumb: "" };
                formRef.current = nextForm;
                setForm(nextForm);
                void persistUploadedMedia(nextForm);
              }}
              onUploaded={(res) => {
                const nextForm: CmsProject = { ...formRef.current, thumb: res.url };
                formRef.current = nextForm;
                setForm(nextForm);
                void persistUploadedMedia(nextForm);
              }}
            />
          </div>

          <div className="border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-2">
            {form.image ? (
              <LazyImage
                src={form.image}
                alt="Preview"
                widthHint={440}
                className="aspect-[1.49] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[1.49] items-center justify-center text-[10px] uppercase text-[var(--asa-gray)]">
                No cover
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-[1fr_auto]">
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Vimeo URL or ID{" "}
              {detectedVimeoId && (
                <span className="ml-2 text-[var(--asa-white)]">
                  [Detected ID: {detectedVimeoId}]
                </span>
              )}
            </span>
            <input
              value={vimeoInput}
              onChange={(e) => setVimeoInput(e.target.value)}
              placeholder="https://vimeo.com/1235916641"
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
            />
          </label>

          <div className="flex items-end">
            <button
              type="button"
              className={`btn-bracket ${vimeoVertical ? "is-active" : ""}`}
              onClick={() => setVimeoVertical((v) => !v)}
            >
              <span>{vimeoVertical ? "9:16 Vertical" : "16:9 Landscape"}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Editorial Copy & Credits */}
      <section className="space-y-4 border border-[var(--asa-dim)] p-5">
        <h2 className="text-xs font-bold uppercase text-[var(--asa-gray)]">
          3. Case Study Editorial Copy
        </h2>

        <label className="block">
          <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
            Relevance Narrative
          </span>
          <textarea
            rows={4}
            value={form.details.relevance}
            onChange={(e) =>
              setForm({
                ...form,
                details: { ...form.details, relevance: e.target.value },
              })
            }
            placeholder="Describe the cultural context and production approach..."
            className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs leading-relaxed focus:border-[var(--asa-white)] focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Services (one per line)
            </span>
            <textarea
              rows={6}
              value={servicesText}
              onChange={(e) => setServicesText(e.target.value)}
              placeholder={"Campaign Production\nVisual Direction\nVFX Production"}
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Credits (separate groups with blank line)
            </span>
            <textarea
              rows={6}
              value={creditsText}
              onChange={(e) => setCreditsText(e.target.value)}
              placeholder={
                "Developer Mohamed Jasil\nFrontend React · Next.js · TypeScript\n\nBackend Node.js · Express.js"
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
            Live Links (Label | URL — one per line)
          </span>
          <textarea
            rows={3}
            value={linksText}
            onChange={(e) => setLinksText(e.target.value)}
            placeholder={
              "Live Site | https://example.com\nAdmin Panel | https://admin.example.com"
            }
            className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 font-mono text-xs focus:border-[var(--asa-white)] focus:outline-none"
          />
        </label>

        <div className="space-y-4 border-t border-[var(--asa-dim)] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold uppercase text-[var(--asa-white)]">
                Case Study Stills &amp; Carousel Slides (
                {stillSlots.filter((s) => s.trim()).length})
              </h3>
              <p className="mt-0.5 text-[10px] text-[var(--asa-gray)]">
                Upload 1 or multiple screenshots via batch dropzone or add
                individual upload slots. Deleting a still also removes its asset
                from Cloudinary CDN.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-bracket"
                onClick={() => setStillSlots((prev) => [...prev, ""])}
              >
                <span>+ Add Still Slot</span>
              </button>
              <button
                type="button"
                className="btn-bracket"
                onClick={() => setShowBulkStills((v) => !v)}
              >
                <span>{showBulkStills ? "Hide Bulk URLs" : "Bulk URLs"}</span>
              </button>
            </div>
          </div>

          {/* Option A: Multi-file batch uploader */}
          <CloudinaryUploadField
            label="Batch Upload Stills"
            folder="portfolio/stills"
            ratio="16:10 / 16:9"
            value=""
            multiple
            showPreview={false}
            onUploadingChange={(u) =>
              setActiveUploads((n) => Math.max(0, n + (u ? 1 : -1)))
            }
            onChange={() => {}}
            onUploadedBatch={(items) => {
              const cleaned = stillsRef.current.filter((u) => u.trim().length > 0);
              const nextSlots = [...cleaned, ...items.map((item) => item.url)];
              stillsRef.current = nextSlots;
              setStillSlots(nextSlots);
              void persistUploadedMedia(formRef.current, nextSlots);
            }}
          />

          {/* Option B: Individual still slots with preview, reorder, upload/paste & cloud delete */}
          {stillSlots.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {stillSlots.map((stillUrl, idx) => (
                <div
                  key={idx}
                  className="space-y-3 border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase text-[var(--asa-gray)]">
                      Still {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveStill(idx, -1)}
                        className="border border-[var(--asa-dim)] px-1.5 py-0.5 text-[10px] hover:border-[var(--asa-white)] disabled:opacity-30"
                        title="Move up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={idx === stillSlots.length - 1}
                        onClick={() => moveStill(idx, 1)}
                        className="border border-[var(--asa-dim)] px-1.5 py-0.5 text-[10px] hover:border-[var(--asa-white)] disabled:opacity-30"
                        title="Move down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        disabled={deletingStillIdx === idx}
                        onClick={() => void removeStillAt(idx)}
                        className="border border-destructive/70 px-2 py-0.5 text-[10px] font-bold uppercase text-destructive hover:bg-destructive hover:text-[var(--asa-white)] disabled:opacity-50"
                      >
                        {deletingStillIdx === idx ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>

                  {stillUrl.trim() && (
                    <div className="overflow-hidden border border-[var(--asa-dim)] bg-[var(--asa-black)]">
                      <StillPreview
                        src={stillUrl}
                        alt={`Still ${idx + 1}`}
                        widthHint={480}
                      />
                    </div>
                  )}

                  <CloudinaryUploadField
                    label={`Still ${idx + 1} URL`}
                    folder="portfolio/stills"
                    ratio="16:10 / 16:9"
                    value={stillUrl}
                    showPreview={false}
                    placeholder="https://res.cloudinary.com/..."
                    onUploadingChange={(u) =>
                      setActiveUploads((n) => Math.max(0, n + (u ? 1 : -1)))
                    }
                    onChange={(nextUrl) => {
                      const nextSlots = stillsRef.current.map((item, i) =>
                        i === idx ? nextUrl : item
                      );
                      stillsRef.current = nextSlots;
                      setStillSlots(nextSlots);
                    }}
                    onUploaded={(res) => {
                      const nextSlots = stillsRef.current.map((item, i) =>
                        i === idx ? res.url : item
                      );
                      stillsRef.current = nextSlots;
                      setStillSlots(nextSlots);
                      void persistUploadedMedia(formRef.current, nextSlots);
                    }}
                    onDeleted={() => {
                      const nextSlots = stillsRef.current.filter((_, i) => i !== idx);
                      stillsRef.current = nextSlots;
                      setStillSlots(nextSlots);
                      void persistUploadedMedia(formRef.current, nextSlots);
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {showBulkStills && (
            <label className="block">
              <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
                Bulk Stills URLs (one URL per line)
              </span>
              <textarea
                rows={4}
                value={stillSlots.join("\n")}
                onChange={(e) => {
                  const lines = e.target.value.split("\n");
                  stillsRef.current = lines;
                  setStillSlots(lines);
                }}
                placeholder="https://res.cloudinary.com/..."
                className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 font-mono text-xs focus:border-[var(--asa-white)] focus:outline-none"
              />
            </label>
          )}
        </div>
      </section>

      <div className="flex justify-end gap-4 pb-8">
        <Link
          to="/admin/projects"
          className="btn-bracket"
          onClick={() => {
            if (id === "new") clearNewProjectDraft();
          }}
        >
          <span>Cancel</span>
        </Link>
        <button
          type="submit"
          disabled={saveMutation.isPending || activeUploads > 0}
          className="btn-bracket is-active"
        >
          <span>
            {activeUploads > 0
              ? "Uploading image..."
              : saveMutation.isPending
                ? "Saving..."
                : "Save project"}
          </span>
        </button>
      </div>
    </form>
  );
}
