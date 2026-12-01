import { createFileRoute } from "@tanstack/react-router";
import { AdminLoginPage } from "@/admin/pages/AdminLoginPage";
import { buildPageHead } from "@/frontend/lib/seo";

export const Route = createFileRoute("/admin/login")({
  component: AdminLoginPage,
  head: () =>
    buildPageHead({
      title: "Sign in — Mohamed Jasil Portfolio CMS",
      path: "/admin/login",
      noindex: true,
    }),
});
