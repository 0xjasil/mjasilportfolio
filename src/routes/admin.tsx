import { createFileRoute, redirect } from "@tanstack/react-router";
import { AdminShell } from "@frontend/admin/components/AdminShell";
import { getAdminSessionFn } from "@backend/api/cms-server-fns";
import { buildPageHead } from "@frontend/lib/seo";

export const Route = createFileRoute("/admin")({
  beforeLoad: async ({ location }) => {
    const session = await getAdminSessionFn();
    const isLogin = location.pathname === "/admin/login";
    if (!session.authenticated && !isLogin) {
      throw redirect({ to: "/admin/login" });
    }
    if (session.authenticated && isLogin) {
      throw redirect({ to: "/admin" });
    }
    return { adminSession: session };
  },
  component: AdminRouteShell,
  head: () =>
    buildPageHead({
      title: "CMS Admin — Mohamed Jasil",
      path: "/admin",
      noindex: true,
    }),
});

function AdminRouteShell() {
  const { adminSession } = Route.useRouteContext();
  return <AdminShell adminSession={adminSession} />;
}
