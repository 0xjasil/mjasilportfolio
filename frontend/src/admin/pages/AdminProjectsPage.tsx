import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import {
  cmsQueryKeys,
  deleteProjectFn,
  getAdminCmsFn,
  reorderProjectsFn,
  toggleProjectFieldFn,
} from "@frontend/lib/cms-api";
import { LazyImage } from "@frontend/components/Motion";

export function AdminProjectsPage() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery({
    queryKey: cmsQueryKeys.adminDashboard,
    queryFn: () => getAdminCmsFn(),
  });

  const [filter, setFilter] = useState<"all" | "published" | "draft" | "home">(
    "all"
  );
  const [search, setSearch] = useState("");

  const invalidateAll = () =>
    queryClient.invalidateQueries({ queryKey: ["cms"] });

  const toggleMutation = useMutation({
    mutationFn: (payload: { id: string; field: "published" | "highlight" }) =>
      toggleProjectFieldFn({ data: payload }),
    onSuccess: invalidateAll,
  });

  const reorderMutation = useMutation({
    mutationFn: (orderedIds: string[]) =>
      reorderProjectsFn({ data: { orderedIds } }),
    onSuccess: invalidateAll,
  });

  const [deleteError, setDeleteError] = useState<string | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProjectFn({ data: { id } }),
    onSuccess: async (_res, deletedId) => {
      setDeleteError(null);
      // Immediately prune the deleted project from cached admin and public lists
      // so deleted items disappear instantly everywhere without waiting for cold refetches.
      queryClient.setQueryData(
        cmsQueryKeys.adminDashboard,
        (old: { projects: Array<{ id: string }>; [k: string]: unknown } | undefined) =>
          old
            ? {
                ...old,
                projects: old.projects.filter((p) => p.id !== deletedId),
              }
            : old
      );
      queryClient.setQueryData(
        cmsQueryKeys.publicBootstrap,
        (
          old:
            | {
                projects: Array<{ id: string }>;
                highlightProjects: Array<{ id: string }>;
                [k: string]: unknown;
              }
            | undefined
        ) =>
          old
            ? {
                ...old,
                projects: old.projects.filter((p) => p.id !== deletedId),
                highlightProjects: old.highlightProjects.filter(
                  (p) => p.id !== deletedId
                ),
              }
            : old
      );
      await invalidateAll();
    },
    onError: async (error: unknown) => {
      setDeleteError(
        error instanceof Error ? error.message : "Delete failed."
      );
      // The row may already be gone in the database even when the request reports
      // an error, so always reload the list.
      await invalidateAll();
    },
  });

  const deletingId = deleteMutation.isPending ? deleteMutation.variables : null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.projects.filter((p) => {
      if (filter === "published" && !p.published) return false;
      if (filter === "draft" && p.published) return false;
      if (filter === "home" && !p.highlight) return false;
      if (q) {
        return (
          p.client.toLowerCase().includes(q) ||
          p.project.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data.projects, filter, search]);

  const moveProject = (indexInAll: number, delta: number) => {
    const targetIdx = indexInAll + delta;
    if (targetIdx < 0 || targetIdx >= data.projects.length) return;
    const next = [...data.projects];
    const [moved] = next.splice(indexInAll, 1);
    if (!moved) return;
    next.splice(targetIdx, 0, moved);
    reorderMutation.mutate(next.map((p) => p.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--asa-dim)] pb-4">
        <div>
          <span className="tag in">
            <span>Portfolio CMS</span>
          </span>
          <h1 className="mt-3 text-base font-bold uppercase">
            Projects ({data.projects.length})
          </h1>
        </div>
        <Link
          to="/admin/projects/$id"
          params={{ id: "new" }}
          className="btn-bracket"
        >
          <span>+ New project</span>
        </Link>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-3">
          {(["all", "published", "draft", "home"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className={`btn-bracket ${filter === tab ? "is-active" : ""}`}
              onClick={() => setFilter(tab)}
            >
              <span>
                {tab === "all"
                  ? "All"
                  : tab === "home"
                    ? "Featured on Home"
                    : tab}
              </span>
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search client, project, slug..."
          className="w-full max-w-xs border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs text-[var(--asa-white)] focus:border-[var(--asa-white)] focus:outline-none"
        />
      </div>

      {deleteError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 border border-[var(--asa-white)] bg-[var(--asa-faint)] p-3 text-xs"
        >
          <span>
            <strong className="uppercase">Delete failed:</strong> {deleteError}
          </span>
          <button
            type="button"
            className="btn-bracket"
            onClick={() => setDeleteError(null)}
          >
            <span>Dismiss</span>
          </button>
        </div>
      )}

      {/* Projects Table */}
      <div className="overflow-x-auto border border-[var(--asa-dim)]">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--asa-dim)] bg-[var(--asa-faint)] text-[10px] uppercase text-[var(--asa-gray)]">
              <th className="p-3">Order</th>
              <th className="p-3">Project</th>
              <th className="p-3">Category</th>
              <th className="p-3">Video</th>
              <th className="p-3">Homepage</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--asa-dim)]">
            {filtered.map((p) => {
              const idxInAll = data.projects.findIndex((x) => x.id === p.id);
              return (
                <tr
                  key={p.id}
                  className="hover:bg-[var(--asa-faint)] transition-colors"
                >
                  <td className="p-3 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <span className="w-6 font-mono text-[var(--asa-gray)]">
                        {String(idxInAll + 1).padStart(2, "0")}
                      </span>
                      <button
                        type="button"
                        aria-label={`Move ${p.client} up`}
                        disabled={idxInAll <= 0 || reorderMutation.isPending}
                        onClick={() => moveProject(idxInAll, -1)}
                        className="border border-[var(--asa-dim)] px-1.5 py-0.5 text-[10px] hover:border-[var(--asa-white)] disabled:opacity-30"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${p.client} down`}
                        disabled={
                          idxInAll >= data.projects.length - 1 ||
                          reorderMutation.isPending
                        }
                        onClick={() => moveProject(idxInAll, 1)}
                        className="border border-[var(--asa-dim)] px-1.5 py-0.5 text-[10px] hover:border-[var(--asa-white)] disabled:opacity-30"
                      >
                        ↓
                      </button>
                    </div>
                  </td>

                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <LazyImage
                        src={p.thumb || p.image}
                        alt={p.client}
                        widthHint={200}
                        className="h-10 w-16 flex-none border border-[var(--asa-dim)] object-cover"
                      />
                      <div>
                        <p className="font-bold uppercase">{p.client}</p>
                        <p className="text-[var(--asa-gray)]">{p.project}</p>
                        <p className="font-mono text-[10px] text-[var(--asa-gray)]">
                          /work/{p.slug}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="p-3 uppercase text-[var(--asa-gray)]">
                    {p.cat.join(", ")}
                  </td>

                  <td className="p-3 font-mono text-[10px] text-[var(--asa-gray)]">
                    {p.vimeo ? `Vimeo #${p.vimeo.id}` : "Still only"}
                  </td>

                  <td className="p-3">
                    <button
                      type="button"
                      className={`btn-bracket ${p.highlight ? "is-active" : ""}`}
                      onClick={() =>
                        toggleMutation.mutate({ id: p.id, field: "highlight" })
                      }
                    >
                      <span>{p.highlight ? "Featured" : "Standard"}</span>
                    </button>
                  </td>

                  <td className="p-3">
                    <button
                      type="button"
                      className={`btn-bracket ${p.published ? "is-active" : ""}`}
                      onClick={() =>
                        toggleMutation.mutate({ id: p.id, field: "published" })
                      }
                    >
                      <span>{p.published ? "Published" : "Draft"}</span>
                    </button>
                  </td>

                  <td className="p-3 text-right whitespace-nowrap">
                    <div className="flex justify-end gap-2">
                      <Link
                        to="/work/$slug"
                        params={{ slug: p.slug }}
                        search={{ preview: true }}
                        className="btn-bracket"
                      >
                        <span>Preview</span>
                      </Link>
                      <Link
                        to="/admin/projects/$id"
                        params={{ id: p.id }}
                        className="btn-bracket"
                      >
                        <span>Edit</span>
                      </Link>
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        className="btn-bracket disabled:opacity-40"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Delete "${p.client} — ${p.project}" permanently?\n\nThis removes the project and its images from the database and Cloudinary.`
                            )
                          ) {
                            deleteMutation.mutate(p.id);
                          }
                        }}
                      >
                        <span>{deletingId === p.id ? "Deleting…" : "Delete"}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="p-8 text-center text-xs text-[var(--asa-gray)]"
                >
                  No projects match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
