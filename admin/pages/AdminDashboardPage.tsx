import { Link } from "@tanstack/react-router";
import {
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import {
  cmsQueryKeys,
  getAdminCmsFn,
  getMediaConfigFn,
  getSystemStatusFn,
  resetCmsSeedFn,
} from "@backend/api/cms-server-fns";

export function AdminDashboardPage() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery({
    queryKey: cmsQueryKeys.adminDashboard,
    queryFn: () => getAdminCmsFn(),
  });
  const { data: mediaConfig } = useQuery({
    queryKey: cmsQueryKeys.mediaStatus,
    queryFn: () => getMediaConfigFn(),
    staleTime: 60_000,
  });
  const { data: systemStatus } = useQuery({
    queryKey: cmsQueryKeys.systemStatus,
    queryFn: () => getSystemStatusFn(),
    staleTime: 60_000,
  });

  const resetMutation = useMutation({
    mutationFn: () => resetCmsSeedFn(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["cms"] });
    },
  });

  const publishedProjects = data.projects.filter((p) => p.published).length;
  const featuredProjects = data.projects.filter(
    (p) => p.published && p.highlight
  ).length;
  const publishedLore = data.loreCards.filter((c) => c.published).length;
  const newInquiries = data.inquiries.filter((i) => i.status === "new").length;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--asa-dim)] pb-4">
        <div>
          <span className="tag in">
            <span>Overview</span>
          </span>
          <h1 className="mt-3 text-base font-bold uppercase tracking-tight">
            Portfolio &amp; Editorial Dashboard
          </h1>
          <p className="mt-1 font-mono text-[10px] uppercase text-[var(--asa-gray)]">
            Media CDN:{" "}
            {mediaConfig?.configured
              ? `Cloudinary (${mediaConfig.cloudName} · ${mediaConfig.mode} · folder: ${mediaConfig.baseFolder}/)`
              : "Inline Fallback (set CLOUDINARY_* in .env for CDN)"}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/admin/projects/$id" params={{ id: "new" }} className="btn-bracket">
            <span>+ New project</span>
          </Link>
          <button
            type="button"
            className="btn-bracket"
            disabled={resetMutation.isPending}
            onClick={() => {
              if (
                window.confirm(
                  "Restore all projects, gallery cards, and portfolio copy to default seed values?"
                )
              ) {
                resetMutation.mutate();
              }
            }}
          >
            <span>
              {resetMutation.isPending ? "Resetting..." : "Reset seed data"}
            </span>
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/admin/projects"
          className="border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-5 transition-colors hover:border-[var(--asa-white)]"
        >
          <p className="text-[10px] uppercase text-[var(--asa-gray)]">
            Projects (Published / Total)
          </p>
          <p className="mt-3 text-2xl font-bold">
            {publishedProjects}{" "}
            <span className="text-sm font-normal text-[var(--asa-gray)]">
              / {data.projects.length}
            </span>
          </p>
        </Link>

        <Link
          to="/admin/projects"
          className="border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-5 transition-colors hover:border-[var(--asa-white)]"
        >
          <p className="text-[10px] uppercase text-[var(--asa-gray)]">
            Homepage Featured Carousel
          </p>
          <p className="mt-3 text-2xl font-bold">{featuredProjects}</p>
        </Link>

        <Link
          to="/admin/lore"
          className="border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-5 transition-colors hover:border-[var(--asa-white)]"
        >
          <p className="text-[10px] uppercase text-[var(--asa-gray)]">
            Gallery Cards
          </p>
          <p className="mt-3 text-2xl font-bold">
            {publishedLore}{" "}
            <span className="text-sm font-normal text-[var(--asa-gray)]">
              / {data.loreCards.length}
            </span>
          </p>
        </Link>

        <Link
          to="/admin/inquiries"
          className="border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-5 transition-colors hover:border-[var(--asa-white)]"
        >
          <p className="text-[10px] uppercase text-[var(--asa-gray)]">
            Project Inquiries
          </p>
          <p className="mt-3 text-2xl font-bold">
            {newInquiries}{" "}
            <span className="text-sm font-normal text-[var(--asa-gray)]">
              / {data.inquiries.length}
            </span>
          </p>
        </Link>
      </section>

      {/* Two-Column Quick Lists */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="border border-[var(--asa-dim)] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase">Featured Portfolio</h2>
            <Link to="/admin/projects" className="btn-bracket">
              <span>Manage all</span>
            </Link>
          </div>
          <div className="divide-y divide-[var(--asa-dim)]">
            {data.projects.slice(0, 6).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={p.thumb || p.image}
                    alt={p.client}
                    className="h-9 w-14 flex-none object-cover border border-[var(--asa-dim)]"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-bold uppercase">{p.client}</p>
                    <p className="truncate text-[var(--asa-gray)]">
                      {p.project}
                    </p>
                  </div>
                </div>
                <div className="flex flex-none items-center gap-3">
                  {p.highlight && (
                    <span className="border border-[var(--asa-dim)] px-1.5 py-0.5 text-[10px] uppercase text-[var(--asa-gray)]">
                      Home
                    </span>
                  )}
                  <Link
                    to="/admin/projects/$id"
                    params={{ id: p.id }}
                    className="btn-bracket"
                  >
                    <span>Edit</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-[var(--asa-dim)] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase">Recent Inquiries</h2>
            <Link to="/admin/inquiries" className="btn-bracket">
              <span>Open inbox</span>
            </Link>
          </div>
          {data.inquiries.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--asa-gray)]">
              No inquiries submitted yet. Test submitting a brief from{" "}
              <Link to="/contact" className="underline text-[var(--asa-white)]">
                /contact
              </Link>
              .
            </p>
          ) : (
            <div className="divide-y divide-[var(--asa-dim)]">
              {data.inquiries.slice(0, 5).map((inq) => (
                <div key={inq.id} className="py-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase">
                      {inq.name} {inq.brand ? `— ${inq.brand}` : ""}
                    </span>
                    <span className="border border-[var(--asa-dim)] px-1.5 py-0.5 text-[10px] uppercase text-[var(--asa-gray)]">
                      {inq.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[var(--asa-gray)]">
                    {inq.scope} · {inq.budget}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Production Environment & Storage Status */}
      {systemStatus && (
        <section className="border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-5">
          <h2 className="mb-4 text-xs font-bold uppercase">
            Environment &amp; Folder Readiness
          </h2>
          <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="border border-[var(--asa-dim)] bg-[var(--asa-black)] p-3">
              <p className="text-[10px] uppercase text-[var(--asa-gray)]">
                Runtime Mode
              </p>
              <p className="mt-1 font-mono uppercase">{systemStatus.environment}</p>
            </div>
            <div className="border border-[var(--asa-dim)] bg-[var(--asa-black)] p-3">
              <p className="text-[10px] uppercase text-[var(--asa-gray)]">
                Admin Auth &amp; Session
              </p>
              <p className="mt-1 font-mono">
                {systemStatus.adminPasswordConfigured &&
                systemStatus.sessionSecretConfigured
                  ? "Password + 32+ Secret ✓"
                  : systemStatus.adminPasswordConfigured
                    ? "Password OK · Ephemeral Secret"
                    : "Unconfigured"}
              </p>
            </div>
            <div className="border border-[var(--asa-dim)] bg-[var(--asa-black)] p-3">
              <p className="text-[10px] uppercase text-[var(--asa-gray)]">
                Cloudinary Folder
              </p>
              <p className="mt-1 font-mono">
                {systemStatus.cloudinary.baseFolder}/*
              </p>
            </div>
            <div className="border border-[var(--asa-dim)] bg-[var(--asa-black)] p-3">
              <p className="text-[10px] uppercase text-[var(--asa-gray)]">
                CMS Data Store
              </p>
              <p className="mt-1 font-mono">
                {systemStatus.storage.mode} ({systemStatus.storage.dirLabel})
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
