import { createFileRoute } from "@tanstack/react-router";
import {
  cmsQueryKeys,
  getPortfolioBootstrapFn,
} from "@/backend/api/cms-server-fns";
import { buildPageHead } from "@/frontend/lib/seo";
import { AboutPage } from "@/frontend/pages/AboutPage";

export const Route = createFileRoute("/about")({
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData({
      queryKey: cmsQueryKeys.publicBootstrap,
      queryFn: () => getPortfolioBootstrapFn(),
    });
  },
  component: AboutPage,
  head: () =>
    buildPageHead({
      title: "About — Mohamed Jasil",
      description:
        "Mohamed Jasil — Software Developer at Willowy Infotech (Calicut, Kerala). React, Next.js, TypeScript, Node.js, Express, MongoDB, MySQL, PostgreSQL, and AI Tools.",
      path: "/about",
      type: "profile",
    }),
});
