import { useState } from "react";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { CloudinaryUploadField } from "@frontend/admin/components/CloudinaryUploadField";
import {
  cmsQueryKeys,
  deleteLoreCardFn,
  getAdminCmsFn,
  reorderLoreCardsFn,
  saveLoreCardFn,
} from "@frontend/lib/cms-api";
import type { CmsLoreCard } from "@frontend/types/cms-types";
import { LazyImage } from "@frontend/components/Motion";

export function AdminGalleryPage() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery({
    queryKey: cmsQueryKeys.adminDashboard,
    queryFn: () => getAdminCmsFn(),
  });

  const [newTitle, setNewTitle] = useState("");
  const [newSrc, setNewSrc] = useState("");
  const [newDims, setNewDims] = useState({ w: 1050, h: 1400 });
  const [editing, setEditing] = useState<CmsLoreCard | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const invalidateAll = () =>
    queryClient.invalidateQueries({ queryKey: ["cms"] });

  const saveMutation = useMutation({
    mutationFn: (card: CmsLoreCard) => saveLoreCardFn({ data: card }),
    onSuccess: async () => {
      setErr(null);
      setNewTitle("");
      setNewSrc("");
      setEditing(null);
      await invalidateAll();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : "Save failed."),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteLoreCardFn({ data: { id } }),
    onSuccess: invalidateAll,
  });

  const reorderMutation = useMutation({
    mutationFn: (orderedIds: string[]) =>
      reorderLoreCardsFn({ data: { orderedIds } }),
    onSuccess: invalidateAll,
  });

  const moveCard = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= data.loreCards.length) return;
    const next = [...data.loreCards];
    const [moved] = next.splice(idx, 1);
    if (!moved) return;
    next.splice(target, 0, moved);
    reorderMutation.mutate(next.map((c) => c.id));
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--asa-dim)] pb-4">
        <div>
          <span className="tag in">
            <span>Parallax Archive</span>
          </span>
          <h1 className="mt-3 text-base font-bold uppercase">
            Gallery ({data.loreCards.length})
          </h1>
        </div>
      </div>

      {/* Add Card Form */}
      <form
        className="space-y-4 border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-5"
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate({
            id: `lore-${crypto.randomUUID().slice(0, 8)}`,
            n: data.loreCards.length + 1,
            title: newTitle,
            src: newSrc,
            w: newDims.w,
            h: newDims.h,
            published: true,
            sortOrder: data.loreCards.length,
          });
        }}
      >
        <h2 className="text-xs font-bold uppercase">Add Gallery Card</h2>
        {err && (
          <p className="border border-destructive p-2 text-xs text-destructive">
            {err}
          </p>
        )}

        <label className="block">
          <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
            Caption *
          </span>
          <input
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g. MOODEST Checkout System [2026]"
            className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
          />
        </label>

        <CloudinaryUploadField
          label="Image URL *"
          required
          folder="portfolio/gallery"
          ratio="3:4 / 16:10"
          value={newSrc}
          placeholder="https://res.cloudinary.com/..."
          onChange={setNewSrc}
          onUploaded={(res) => {
            setNewDims({ w: res.width, h: res.height });
            setNewSrc(res.url);
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="font-mono text-[10px] text-[var(--asa-gray)]">
            Detected aspect: {newDims.w}×{newDims.h}
          </span>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="btn-bracket is-active"
          >
            <span>{saveMutation.isPending ? "Adding..." : "+ Add to Gallery"}</span>
          </button>
        </div>
      </form>

      {/* Edit Modal Inline */}
      {editing && (
        <form
          className="space-y-4 border border-[var(--asa-white)] bg-[var(--asa-black)] p-5"
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate(editing);
          }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase">
              Edit Card [{String(editing.n).padStart(2, "0")}]
            </h2>
            <button
              type="button"
              className="btn-bracket"
              onClick={() => setEditing(null)}
            >
              <span>Cancel</span>
            </button>
          </div>
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
                Caption *
              </span>
              <input
                required
                value={editing.title}
                onChange={(e) =>
                  setEditing({ ...editing, title: e.target.value })
                }
                className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
              />
            </label>
            <CloudinaryUploadField
              label="Image URL *"
              required
              folder="portfolio/gallery"
              ratio="3:4 / 16:10"
              value={editing.src}
              onChange={(url) => setEditing({ ...editing, src: url })}
              onUploaded={(res) =>
                setEditing({
                  ...editing,
                  src: res.url,
                  w: res.width,
                  h: res.height,
                })
              }
            />
          </div>
          <button type="submit" className="btn-bracket is-active">
            <span>Save changes</span>
          </button>
        </form>
      )}

      {/* Lore Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {data.loreCards.map((c, idx) => (
          <article
            key={c.id}
            className="flex flex-col justify-between border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-3"
          >
            <div>
              <div className="mb-2 flex items-center justify-between text-[10px] font-mono text-[var(--asa-gray)]">
                <span>[{String(c.n).padStart(2, "0")}]</span>
                <span>
                  {c.w}×{c.h}
                </span>
              </div>
              <LazyImage
                src={c.src}
                alt={c.title}
                widthHint={480}
                className="aspect-[4/3] w-full border border-[var(--asa-dim)] object-cover"
              />
              <p className="mt-2 text-xs uppercase">{c.title}</p>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--asa-dim)] pt-3">
              <div className="flex gap-1">
                <button
                  type="button"
                  disabled={idx === 0 || reorderMutation.isPending}
                  onClick={() => moveCard(idx, -1)}
                  className="border border-[var(--asa-dim)] px-1.5 py-0.5 text-[10px] disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={
                    idx === data.loreCards.length - 1 ||
                    reorderMutation.isPending
                  }
                  onClick={() => moveCard(idx, 1)}
                  className="border border-[var(--asa-dim)] px-1.5 py-0.5 text-[10px] disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() =>
                    saveMutation.mutate({ ...c, published: !c.published })
                  }
                  className="border border-[var(--asa-dim)] px-1.5 py-0.5 text-[10px] uppercase"
                >
                  {c.published ? "Live" : "Hidden"}
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(c)}
                  className="text-[10px] uppercase underline"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete Lore card #${c.n}?`)) {
                      deleteMutation.mutate(c.id);
                    }
                  }}
                  className="text-[10px] uppercase text-[var(--asa-gray)] hover:text-destructive"
                >
                  Del
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
