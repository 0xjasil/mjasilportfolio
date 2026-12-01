import { createFileRoute } from "@tanstack/react-router";
import { AdminLoginPage } from "@frontend/admin/pages/AdminLoginPage";
import { buildPageHead } from "@frontend/lib/seo";

export const Route = createFileRoute("/admin/login")({
  component: AdminLoginRoute,
  head: () =>
    buildPageHead({
      title: "Sign in — Mohamed Jasil Portfolio CMS",
      path: "/admin/login",
      noindex: true,
    }),
});

function AdminLoginRoute() {
  const { adminSession } = Route.useRouteContext();
  return <AdminLoginPage initialSession={adminSession} />;
}
