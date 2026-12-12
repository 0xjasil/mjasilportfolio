import {
  Link,
  Outlet,
  useLocation,
  useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminLogoutFn,
  cmsQueryKeys,
  getSystemStatusFn,
  type AdminAuthMode,
} from "@frontend/lib/cms-api";

interface AdminShellProps {
  adminSession: {
    authenticated: boolean;
    email?: string | null;
    authMode: AdminAuthMode;
  };
}

export function AdminShell({ adminSession }: AdminShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: systemStatus } = useQuery({
    queryKey: cmsQueryKeys.systemStatus,
    queryFn: () => getSystemStatusFn(),
    enabled: adminSession.authenticated && location.pathname !== "/admin/login",
    staleTime: 60_000,
  });

  const nonPersistentProd =
    systemStatus?.environment === "production" &&
    systemStatus.storage.mode !== "postgres";
  const cdnMissingProd =
    systemStatus?.environment === "production" &&
    !systemStatus.cloudinary.configured;
  

  const logoutMutation = useMutation({
    mutationFn: () => adminLogoutFn(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: cmsQueryKeys.adminSession });
      navigate({ to: "/admin/login" });
    },
  });

  if (location.pathname === "/admin/login") {
    return <Outlet />;
  }

  return (
    <div className="min-h-screen bg-[var(--asa-black)] text-[var(--asa-white)]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--asa-dim)] bg-[var(--asa-black)] px-6 py-4">
        <div className="flex items-center gap-4">
          <Link to="/admin" className="flex items-center gap-3">
            <img src="/jasil-portrait.png" alt="Mohamed Jasil" className="h-6 w-auto" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Portfolio CMS
            </span>
          </Link>
          <span className="hidden border border-[var(--asa-dim)] px-2 py-0.5 text-[10px] uppercase text-[var(--asa-gray)] sm:inline-block">
            {adminSession.authMode === "password"
              ? "Password Protected"
              : adminSession.authMode === "unconfigured"
                ? "Production Setup Required"
                : "Local Studio Mode"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs uppercase">
          {adminSession.email && (
            <span className="hidden text-[var(--asa-gray)] md:inline">
              {adminSession.email}
            </span>
          )}
          <Link to="/" className="btn-bracket">
            <span>View site ↗</span>
          </Link>
          <button
            type="button"
            className="btn-bracket"
            disabled={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
          >
            <span>{logoutMutation.isPending ? "Exiting..." : "Sign out"}</span>
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)]">
        {/* Sidebar Navigation */}
        <aside className="border-b border-[var(--asa-dim)] p-6 md:min-h-[calc(100vh-61px)] md:border-r md:border-b-0">
          <nav
            aria-label="Admin CMS sections"
            className="flex flex-wrap gap-3 md:flex-col md:gap-4"
          >
            <Link
              to="/admin"
              activeOptions={{ exact: true }}
              className="btn-sweep text-xs uppercase tracking-tight"
              activeProps={{
                className:
                  "btn-sweep text-xs uppercase tracking-tight bg-[var(--asa-white)] text-[var(--asa-black)] px-1",
              }}
            >
              Overview
            </Link>
            <Link
              to="/admin/projects"
              className="btn-sweep text-xs uppercase tracking-tight"
              activeProps={{
                className:
                  "btn-sweep text-xs uppercase tracking-tight bg-[var(--asa-white)] text-[var(--asa-black)] px-1",
              }}
            >
              Projects
            </Link>
            <Link
              to="/admin/lore"
              className="btn-sweep text-xs uppercase tracking-tight"
              activeProps={{
                className:
                  "btn-sweep text-xs uppercase tracking-tight bg-[var(--asa-white)] text-[var(--asa-black)] px-1",
              }}
            >
              Gallery
            </Link>
            <Link
              to="/admin/pages"
              className="btn-sweep text-xs uppercase tracking-tight"
              activeProps={{
                className:
                  "btn-sweep text-xs uppercase tracking-tight bg-[var(--asa-white)] text-[var(--asa-black)] px-1",
              }}
            >
              Pages &amp; Copy
            </Link>
            <Link
              to="/admin/inquiries"
              className="btn-sweep text-xs uppercase tracking-tight"
              activeProps={{
                className:
                  "btn-sweep text-xs uppercase tracking-tight bg-[var(--asa-white)] text-[var(--asa-black)] px-1",
              }}
            >
              Inquiries
            </Link>
          </nav>
        </aside>

        {/* Admin Workspace */}
        <main className="p-6 md:p-8">
          {(nonPersistentProd || cdnMissingProd) && (
            <div
              role="alert"
              className="mb-6 border border-destructive bg-destructive/10 p-4 text-xs text-[var(--asa-white)]"
            >
              <p className="font-bold uppercase text-destructive">
                Backend Environment Warning ({systemStatus?.storage.mode})
              </p>
              {nonPersistentProd && (
                <p className="mt-1 text-[var(--asa-gray)]">
                  The backend server is running without PostgreSQL (`DATABASE_URL` missing on backend host). Deleted projects and new uploads will reset between serverless requests until `DATABASE_URL` is configured on the backend deployment.
                </p>
              )}
              {cdnMissingProd && (
                <p className="mt-1 text-[var(--asa-gray)]">
                  Cloudinary CDN credentials (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) are missing on the backend host; uploads fall back to inline mode.
                </p>
              )}
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
