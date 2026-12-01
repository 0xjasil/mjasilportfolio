import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { CloudinaryUploadField } from "@frontend/admin/components/CloudinaryUploadField";
import {
  cmsQueryKeys,
  getAdminCmsFn,
  saveProjectFn,
} from "@frontend/lib/cms-api";
import { parseVimeoId, type CmsProject } from "@frontend/types/cms-types";
import { LazyImage } from "@frontend/components/Motion";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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
        services: [[]],
        credits: [[]],
        slides: [],
        stills: [],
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
  const [stillsText, setStillsText] = useState(
    (form.details.stills ?? []).join("\n")
  );
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: (payload: CmsProject) => saveProjectFn({ data: payload }),
    onSuccess: async (saved) => {
      setErrorMsg(null);
      setSaveMsg("Saved and synced to portfolio.");
      await queryClient.invalidateQueries({ queryKey: ["cms"] });
      if (id === "new") {
        navigate({ to: "/admin/projects/$id", params: { id: saved.id } });
      }
    },
    onError: (err) => {
      setSaveMsg(null);
      setErrorMsg(err instanceof Error ? err.message : "Could not save project.");
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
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
    const stillsList = stillsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const safeSlug = slugify(form.slug) || slugify(form.client) || form.id;
    const coverImage = form.image.trim();
    if (!coverImage) {
      setSaveMsg(null);
      setErrorMsg("Please upload or enter a Cover Image URL before saving.");
      return;
    }

    const nextPayload: CmsProject = {
      ...form,
      slug: safeSlug,
      image: coverImage,
      thumb: form.thumb.trim() || coverImage,
      vimeo: parsedVimeoId
        ? {
            id: parsedVimeoId,
            url: vimeoInput.trim().startsWith("http")
              ? vimeoInput.trim()
              : `https://vimeo.com/${parsedVimeoId}`,
            thumb: form.vimeo?.thumb || form.thumb || form.image,
            vertical: vimeoVertical,
            start: form.vimeo?.start ?? 0,
          }
        : null,
      details: {
        ...form.details,
        services: servicesList.length ? [servicesList] : [],
        credits: creditsGroups,
        stills: stillsList.length ? stillsList : undefined,
      },
      updatedAt: new Date().toISOString(),
    };

    saveMutation.mutate(nextPayload);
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
            disabled={saveMutation.isPending}
            className="btn-bracket is-active"
          >
            <span>{saveMutation.isPending ? "Saving..." : "Save project"}</span>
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
              value={form.image}
              showPreview={false}
              placeholder="https://res.cloudinary.com/..."
              onChange={(url) =>
                setForm((prev) => ({
                  ...prev,
                  image: url,
                }))
              }
              onUploaded={(res) => {
                setForm((prev) => ({
                  ...prev,
                  image: res.url,
                  thumb: prev.thumb ? prev.thumb : res.thumbUrl,
                }));
              }}
            />

            <CloudinaryUploadField
              label="Carousel Thumbnail URL (optional — auto-resized via Cloudinary)"
              folder="portfolio/thumbs"
              value={form.thumb}
              showPreview={false}
              placeholder="https://res.cloudinary.com/..."
              onChange={(url) => setForm({ ...form, thumb: url })}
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

        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Stills Gallery URLs (one URL per line — enables [STILLS] drawer)
            </span>
            <textarea
              rows={3}
              value={stillsText}
              onChange={(e) => setStillsText(e.target.value)}
              placeholder="https://res.cloudinary.com/..."
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 font-mono text-xs focus:border-[var(--asa-white)] focus:outline-none"
            />
          </label>
          <CloudinaryUploadField
            label="Upload Stills"
            folder="portfolio/stills"
            value=""
            multiple
            showPreview={false}
            onChange={() => {}}
            onUploaded={(res) =>
              setStillsText((prev) =>
                prev.trim() ? `${prev.trim()}\n${res.url}` : res.url
              )
            }
          />
        </div>
      </section>

      <div className="flex justify-end gap-4 pb-8">
        <Link to="/admin/projects" className="btn-bracket">
          <span>Cancel</span>
        </Link>
        <button
          type="submit"
          disabled={saveMutation.isPending}
          className="btn-bracket is-active"
        >
          <span>{saveMutation.isPending ? "Saving..." : "Save project"}</span>
        </button>
      </div>
    </form>
  );
}
