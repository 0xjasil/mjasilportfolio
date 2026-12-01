import { createFileRoute } from "@tanstack/react-router";
import {
  cmsQueryKeys,
  getPortfolioBootstrapFn,
} from "@frontend/lib/cms-api";
import { buildPageHead } from "@frontend/lib/seo";
import { ContactPage } from "@frontend/pages/ContactPage";

export const Route = createFileRoute("/contact")({
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData({
      queryKey: cmsQueryKeys.publicBootstrap,
      queryFn: () => getPortfolioBootstrapFn(),
    });
  },
  component: ContactPage,
  head: () =>
    buildPageHead({
      title: "Contact — Mohamed Jasil",
      description:
        "Have an idea or project in mind? Connect with Mohamed Jasil — Software Developer in Calicut, Kerala for Web Development, Full-Stack apps, REST APIs, E-commerce & AI content.",
      path: "/contact",
      type: "website",
    }),
});
